import { createClient } from "jsr:@supabase/supabase-js@2";
// 24-dic-2026 · Facturas hechas desde el taller (auditoría, dueño: «Pásalas todas»). SOLO LECTURA (GET) de Info Plus.
// · lista: últimos 15 días, con la foto del ticket para reimprimir. Cada empleado, las de su tienda; administradores, todas.
// · 24-dic-2026 · resolver (dueño: «eso de la duda lo puede resolver el sistema solo»): busca sola las que quedaron abiertas por la
//   hora y el comentario enviados. Solo puede pasarlas a «enviada», con una única coincidencia. NUNCA libera ni rechaza: con el
//   tiempo, «no la encontré» ya no prueba que no exista. Las que no se resuelven las ve solo el administrador.
// · buscar: una factura «dudosa» o que se quedó en «enviando» se busca en Info Plus. No cambia nada.
// · confirmar: pasa a «enviada» solo con un número que la búsqueda encontró, y que ninguna otra del taller usa.
// · 24-dic-2026: al confirmar se guarda también el NCF. Si Info Plus contestó «creada», nunca se puede liberar.
// · liberar: pasa a «rechazada» para poder facturarla de nuevo. Solo administrador, con motivo, y solo si Info Plus contestó
//   y no aparece. Si no se pudo comprobar, no se libera: se duplicaría la factura y gastaría otro NCF.
import { API, cors, hoyRD, json, loginInfoPlus, SB_ANON, SB_URL } from "../_shared/factura-armar.ts";
import { quienCobra } from "../_shared/factura-cajero.ts";
import { candidatas } from "../_shared/factura-buscar.ts";
import { buscarNumero, creadaSinNumero, lectorFactura } from "../_shared/factura-respuesta.ts";
import { estadoPorCantidad, lectorConsulta, sumarDias } from "../_shared/prefactura-estado.ts";
const DIAS = 15, ESPERA_MS = 120000, ABIERTAS = ["dudosa", "enviando"];

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ ok: false, error: "Inicie sesión." }, 401);
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm } = await caller.rpc("app_is_admin"), admin = adm === true;
  const { data: per } = admin ? { data: true } : await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar" });
  if (per !== true) return json({ ok: false, error: "No tiene permiso para facturar." }, 403);
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), yo = await quienCobra(caller, sb);
  if (!admin && !yo.loc) return json({ ok: false, error: "Su usuario no tiene sucursal." }, 403);
  const body = await req.json().catch(() => ({})), accion = String(body.accion || "lista"), hoy = hoyRD().fecha;

  if (accion === "lista") {
    let q = sb.from("caja_facturas").select("id, codprefactura, codlocalidad, fecha, estado, total, codfactura, ncf, cajera_nombre, creado_en, enviado_en, ticket").in("estado", ["enviada", "anulada", ...ABIERTAS]).gte("fecha", sumarDias(hoy, -DIAS));
    if (!admin) q = q.eq("codlocalidad", Number(yo.loc));
    const { data, error } = await q.order("creado_en", { ascending: false }).limit(100);
    if (error) return json({ ok: false, error: "No se pudieron leer las facturas." }, 500);
    // Una abierta no es trabajo de la cajera: solo se cuenta, para que la pantalla mande a resolverla.
    const abiertas = (data || []).filter((x: any) => ABIERTAS.includes(x.estado));
    return json({ ok: true, admin, abiertas: abiertas.length, facturas: admin ? data || [] : (data || []).filter((x: any) => !ABIERTAS.includes(x.estado)) });
  }

  if (accion === "resolver") {
    const pide = String(body.codprefactura ?? ""), una = /^D-[a-z0-9]{16,40}$/.test(pide) ? pide : pide.replace(/\D/g, "");
    let q = sb.from("caja_facturas").select("*").in("estado", una ? ["enviada", ...ABIERTAS] : ABIERTAS).gte("fecha", sumarDias(hoy, -DIAS));
    if (!admin) q = q.eq("codlocalidad", Number(yo.loc));
    if (una) q = q.eq("codprefactura", una);
    const { data, error } = await q.order("creado_en", { ascending: false }).limit(20);
    if (error) return json({ ok: false, error: "No se pudieron leer las facturas." }, 500);
    const filas = (data || []) as any[], resueltas = filas.filter((x) => x.estado === "enviada").map((x) => ({ codprefactura: x.codprefactura, codfactura: x.codfactura, ncf: x.ncf }));
    // «enviando» reciente es de un envío que todavía corre: no se toca. Sin la hora enviada no hay cómo reconocerla.
    const abiertas = filas.filter((x) => ABIERTAS.includes(x.estado)), listas = abiertas.filter((x) => x.ticket?.envio?.hora && (x.estado === "dudosa" || Date.now() - Date.parse(x.creado_en) >= ESPERA_MS)).slice(0, 3);
    let quedan = abiertas.length;
    if (listas.length) try {
      const tk = await loginInfoPlus(); if (!tk) throw new Error("login");
      const leer = lectorConsulta((Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), (Deno.env.get("INFOPLUS_CLAVE") || "").trim());
      for (const x of listas) {
        const e = x.ticket.envio, n = await buscarNumero(leer, lectorFactura(API, tk), { loc: String(x.codlocalidad), fecha: e.fecha, totales: [Number(x.total), Number(x.ticket.resumen?.subtotal ?? x.total)], lineas: x.ticket.lineas || [] }, { ...e, total: Number(x.total) }).catch(() => null);
        if (!n) continue;
        const { data: otra, error: eOt } = await sb.from("caja_facturas").select("id").eq("codfactura", n.codfactura).neq("id", x.id).limit(1);
        if (eOt || otra?.length) continue;
        const { data: g, error: eG } = await sb.from("caja_facturas").update({ estado: "enviada", codfactura: n.codfactura, ncf: n.ncf || null, enviado_en: x.creado_en, error: "Encontrada por el sistema", actualizado_en: new Date().toISOString() }).eq("id", x.id).eq("estado", x.estado).select("id");
        if (eG || !g?.length) continue;
        await sb.from("recepcion_prefacturas").update({ estado: "facturada" }).eq("codprefactura", x.codprefactura);
        resueltas.push({ codprefactura: x.codprefactura, codfactura: n.codfactura, ncf: n.ncf || null }); quedan--;
      }
    } catch (_e) { /* sin Info Plus no se cambia nada: se intenta la próxima vez */ }
    return json({ ok: true, resueltas, quedan, existe: filas.length > 0 });
  }

  // Anular se hace en Info Plus Web (su API no lo permite). Aquí solo se comprueba: si la factura que ya habíamos leído dejó de existir,
  // queda «anulada». Una falla de lectura nunca cuenta como anulada. Solo administrador.
  if (accion === "anulada") {
    if (!admin) return json({ ok: false, error: "Solo un administrador puede anular." }, 403);
    const { data: x } = await sb.from("caja_facturas").select("id, estado, codfactura, ncf").eq("id", String(body.id || "")).maybeSingle();
    if (!x) return json({ ok: false, error: "No se encontró la factura." }, 404);
    if (x.estado === "anulada") return json({ ok: true, anulada: true });
    // Sin NCF nunca se llegó a leer en Info Plus: «no existe» no probaría que la anularon.
    if (x.estado !== "enviada" || !x.codfactura || !x.ncf) return json({ ok: false, error: "Revísela en Info Plus." }, 409);
    try {
      const tk = await loginInfoPlus(); if (!tk) throw new Error("login");
      const leer = lectorFactura(API, tk);
      if (await leer(x.codfactura)) return json({ ok: true, anulada: false });
      await new Promise((r) => setTimeout(r, 800)); if (await leer(x.codfactura)) return json({ ok: true, anulada: false });
    } catch (_e) { return json({ ok: false, error: "No se pudo leer Info Plus. Intente de nuevo." }, 502); }
    const { data: g, error: eG } = await sb.from("caja_facturas").update({ estado: "anulada", error: `Anulada en Info Plus (${yo.nombre})`, actualizado_en: new Date().toISOString() }).eq("id", x.id).eq("estado", "enviada").select("id");
    if (eG || !g?.length) return json({ ok: false, error: "No se guardó. Intente de nuevo." }, 409);
    return json({ ok: true, anulada: true });
  }

  const { data: f } = await sb.from("caja_facturas").select("*").eq("id", String(body.id || "")).maybeSingle();
  if (!f) return json({ ok: false, error: "No se encontró la factura." }, 404);
  if (!admin && String(f.codlocalidad) !== yo.loc) return json({ ok: false, error: "Esta factura es de otra tienda." }, 403);
  if (!ABIERTAS.includes(f.estado)) return json({ ok: false, error: "Esta factura ya está resuelta." }, 409);
  const creada = f.estado === "dudosa" && creadaSinNumero(f.respuesta);
  if (!creada && Date.now() - Date.parse(f.creado_en) < ESPERA_MS) return json({ ok: false, error: "Se está enviando. Espere 2 minutos." }, 409);

  // Siempre se vuelve a leer Info Plus: lo que mandó la pantalla no decide.
  let hay: { factura: string; fecha: string; total: number }[] = [], pre = "no_aparece";
  try {
    const leer = lectorConsulta((Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), (Deno.env.get("INFOPLUS_CLAVE") || "").trim());
    const { data: us, error: eUs } = await sb.from("caja_facturas").select("codfactura").not("codfactura", "is", null).neq("id", f.id).gte("fecha", sumarDias(f.fecha, -1));
    if (eUs) throw eUs;
    const fp = String(f.ticket?.resumen?.fecha_prefactura || f.fecha).slice(0, 10);
    const [ventas, prefs] = await Promise.all([leer("factura", f.fecha, sumarDias(f.fecha, 1)), leer("Prefactura", fp, sumarDias(fp, 1))]);
    hay = candidatas(ventas, { loc: String(f.codlocalidad), fecha: f.fecha, totales: [Number(f.total), Number(f.ticket?.resumen?.subtotal ?? f.total)], lineas: f.ticket?.lineas || [] }, new Set(((us || []) as any[]).map((x) => String(x.codfactura))));
    // Venta directa: no hay prefactura que mirar. Si no hay ninguna venta igual, no aparece; igual lo decide un administrador.
    pre = String(f.codprefactura).startsWith("D-") ? "nada" : estadoPorCantidad(prefs, String(f.codprefactura));
  } catch (_e) { return json({ ok: false, error: "No se pudo leer Info Plus. Intente de nuevo." }, 502); }
  // «nada» no prueba que falte (122311): por eso además no debe haber ninguna venta igual, y decide un administrador.
  // Sin foto del ticket (enviada antes del 24-dic-2026) no hay con qué comparar: nunca se da por «no aparece».
  const situacion = hay.length ? "encontrada" : creada ? "facturada_sin_numero" : !(f.ticket?.lineas || []).length ? "sin_comprobar" : pre === "nada" ? "no_aparece" : pre === "no_aparece" ? "sin_comprobar" : "facturada_sin_numero";
  const cambiar = async (c: Record<string, unknown>) => { const { data, error } = await sb.from("caja_facturas").update({ ...c, actualizado_en: new Date().toISOString() }).eq("id", f.id).in("estado", ABIERTAS).select("id"); return !error && !!data?.length; };

  if (accion === "buscar") return json({ ok: true, situacion, candidatas: hay, puede_liberar: admin && situacion === "no_aparece" });
  if (accion === "confirmar") {
    const num = String(body.factura || "").trim().toUpperCase();
    if (!hay.some((x) => x.factura === num)) return json({ ok: false, error: "Ese número no coincide con esta venta." }, 422);
    // El NCF sale de la misma factura. Si no se puede leer, se guarda igual y el ticket dice «ver en Info Plus».
    const ncf = await loginInfoPlus().then((tk) => tk ? lectorFactura(API, tk)(num) : null).then((x) => String(x?.ncf ?? "").trim() || null).catch(() => null);
    if (!await cambiar({ estado: "enviada", codfactura: num, ncf, enviado_en: f.creado_en, error: `Confirmada por ${yo.nombre}` })) return json({ ok: false, error: "No se guardó. Intente de nuevo." }, 409);
    await sb.from("recepcion_prefacturas").update({ estado: "facturada" }).eq("codprefactura", f.codprefactura);
    return json({ ok: true, codfactura: num, ncf });
  }
  if (accion === "liberar") {
    if (!admin) return json({ ok: false, error: "Solo un administrador puede liberarla." }, 403);
    const motivo = String(body.motivo ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    if (motivo.length < 5) return json({ ok: false, error: "Escriba el motivo." }, 422);
    if (situacion !== "no_aparece") return json({ ok: false, error: "No se puede liberar. Revísela en Info Plus." }, 409);
    if (!await cambiar({ estado: "rechazada", error: `Liberada por ${yo.nombre}: ${motivo}` })) return json({ ok: false, error: "No se guardó. Intente de nuevo." }, 409);
    return json({ ok: true, liberada: true });
  }
  return json({ ok: false, error: "Acción no válida." }, 400);
});
