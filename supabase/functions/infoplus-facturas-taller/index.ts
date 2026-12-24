import { createClient } from "jsr:@supabase/supabase-js@2";
// 24-dic-2026 · Facturas hechas desde el taller (auditoría, dueño: «Pásalas todas»). SOLO LECTURA (GET) de Info Plus.
// · lista: últimos 15 días, con la foto del ticket para reimprimir. Cada empleado, las de su tienda; administradores, todas.
// · buscar: una factura «dudosa» o que se quedó en «enviando» se busca en Info Plus. No cambia nada.
// · confirmar: pasa a «enviada» solo con un número que la búsqueda encontró, y que ninguna otra del taller usa.
// · 24-dic-2026: al confirmar se guarda también el NCF. Si Info Plus contestó «creada», nunca se puede liberar.
// · liberar: pasa a «rechazada» para poder facturarla de nuevo. Solo administrador, con motivo, y solo si Info Plus contestó
//   y no aparece. Si no se pudo comprobar, no se libera: se duplicaría la factura y gastaría otro NCF.
import { API, cors, hoyRD, json, loginInfoPlus, SB_ANON, SB_URL } from "../_shared/factura-armar.ts";
import { quienCobra } from "../_shared/factura-cajero.ts";
import { candidatas } from "../_shared/factura-buscar.ts";
import { creadaSinNumero, lectorFactura } from "../_shared/factura-respuesta.ts";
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
    return json({ ok: true, admin, facturas: data || [] });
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
    pre = estadoPorCantidad(prefs, String(f.codprefactura));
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
