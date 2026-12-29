import { createClient } from "jsr:@supabase/supabase-js@2";
// 28-dic-2026 · La cajera hace el arqueo desde el taller y lo envía a Info Plus (dueño: «Sí, constrúyela así, motivo obligatorio
// y faltante por WhatsApp»). Es la ÚNICA función que crea arqueos; infoplus-arqueo sigue de solo lectura.
// INTERRUPTOR por tienda: INFOPLUS_ARQUEO_ENVIO = «4» (Moca), «4,7»…, o «4-dueno» para que solo lo use el dueño. Si no existe, apagado.
// Si el primer conteo sobraba y el siguiente da menos, pide motivo y le sale al dueño en sus avisos.
<<<<<<< HEAD
// Reglas del dueño: cuadra o sobra → se envía (el sobrante a la vista y con motivo). Falta → no se envía hasta completar y contar
// de nuevo, o hasta que él lo autorice. El primer conteo nunca se pierde. Lo esperado solo se dice después de contar.
// Info Plus crea otro arqueo si se repite el número, cierra el día y no deja anular por la API. Por eso: una fila viva por tienda y
// día (índice único), se mira su lista antes de enviar, y sin respuesta clara queda «dudoso» y no se reenvía.
import { cors, json, hoyRD, SB_URL, SB_ANON } from "../_shared/factura-armar.ts";
=======
// Reglas del dueño: cuadra o sobra → se envía (el sobrante a la vista y con motivo). Falta → NUNCA se envía, ni autorizado («No quiero que se
// guarde con faltante»): se completa y se cuenta de nuevo. Si él lo autoriza, queda solo en el taller. El primer conteo nunca se pierde. Lo esperado solo se dice después de contar.
// Info Plus crea otro arqueo si se repite el número, cierra el día y no deja anular por la API. Por eso: una fila viva por tienda y
// día (índice único), se mira su lista antes de enviar, y sin respuesta clara queda «dudoso» y no se reenvía.
>>>>>>> origin/main
import { API, loginInfoPlus } from "../_shared/infoplus-movil.ts";
import { esDueno, quienCobra } from "../_shared/factura-cajero.ts";
import { armarArqueo, distintos, PREFIJO, siguienteCodigo, tiendasConEnvio, totalesDelDia, type Totales } from "../_shared/arqueo-armar.ts";
import { cobrosDelDia, facturasDelDia, listaArqueos } from "../_shared/arqueo-leer.ts";
<<<<<<< HEAD
import { sumarDias } from "../_shared/prefactura-estado.ts";
=======
import { sumarDias } from "../_shared/infoplus-leer.ts";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const SB_URL = Deno.env.get("SUPABASE_URL") || "", SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const hoyRD = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo" }).format(new Date());
>>>>>>> origin/main
const n = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;
const NOMBRE: Record<string, string> = { "1": "Santiago", "4": "Moca", "7": "Navarrete" }, SUC: Record<string, string> = { STI: "1", MOC: "4", NAV: "7" };
const VIVAS = ["pendiente", "enviando", "enviado", "dudoso"];
const mal = (error: string, s = 422, mas = {}) => json({ ok: false, error, ...mas }, s);
const tiendaTexto = (s: unknown) => /SANTIAGO/i.test(String(s)) ? "1" : /NAVARRETE/i.test(String(s)) ? "7" : /MOCA/i.test(String(s)) ? "4" : "";
const delDia = (lista: any[], fecha: string, loc: string) => lista.filter((x) => String(x.fecha || "").slice(0, 10) === fecha && (tiendaTexto(x.localidad) || String(x.codlocalidad ?? "")) === loc);
// El primer conteo sobraba y ahora hay menos dinero.
const bajo = (primero: unknown, contado: unknown, esperado: unknown) => n(primero) - n(esperado) > 0.009 && n(primero) - n(contado) > 0.009;
const ahora = () => new Date().toISOString();

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return mal("Método no permitido", 405);
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/i.test(auth)) return mal("Inicie sesión.", 401);
  const c = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const admin = (await c.rpc("app_is_admin")).data === true;
  const puede = async (p: string) => (await c.rpc("app_actor_tiene_permiso", { p_permiso: p })).data === true;
  if (!admin && !(await puede("ventas_facturar")) && !(await puede("ventas_cierre_caja"))) return mal("No tiene permiso para el arqueo.", 403);
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const yo = await quienCobra(c, sb), mia = admin ? "" : yo.loc || "", dueno = admin && esDueno(yo);
  if (!admin && !mia) return mal("Su usuario no tiene sucursal.", 403);
  const body = await req.json().catch(() => ({})), accion = String(body.accion || "ver"), abiertas = tiendasConEnvio(Deno.env.get("INFOPLUS_ARQUEO_ENVIO"), dueno);
  const tabla = () => sb.from("caja_arqueos"), quien = yo.nombre || "Empleado";
  const poner = (id: string, estados: string[], x: Record<string, unknown>) => tabla().update({ ...x, actualizado_en: ahora() }).eq("id", id).in("estado", estados).select("*").maybeSingle();
  const vista = (a: any) => a && ({ autoriza: dueno, id: a.id, estado: a.estado, codarqueo: a.codarqueo || "", contado: n(a.contado), esperado: n(a.esperado), diferencia: n(a.diferencia), motivo: a.motivo || "", totales: a.totales, primer_contado: n(a.primer_contado),
    fecha: String(a.fecha).slice(0, 10), codtienda: String(a.codlocalidad), tienda: NOMBRE[String(a.codlocalidad)], cajera: a.cajera_nombre || "", conteo: a.conteo_id, autorizado_por: a.autorizado_por || "", autorizado_en: a.autorizado_en, aviso: a.aviso || "", en: a.actualizado_en, distintos: a.respuesta?.distintos || [] });

  // ---- Lo del administrador: faltantes por autorizar y cambios en días cerrados ----
  if (accion === "avisos" || accion === "revisado") {
    if (!admin) return mal("Solo el administrador.", 403);
    if (accion === "revisado") {
      const { error } = await sb.from("caja_cambios_revisados").insert({ arqueo_id: String(body.id || ""), factura: String(body.factura || "").slice(0, 20), monto: n(body.monto), por: quien });
      return error && (error as any).code !== "23505" ? mal("No se guardó. Intente de nuevo.", 500) : json({ ok: true });
    }
<<<<<<< HEAD
    const [p, x, e, v] = await Promise.all([tabla().select("*").eq("estado", "pendiente").order("creado_en", { ascending: false }).limit(20), sb.rpc("caja_cambios_dia_cerrado", { p_desde: sumarDias(hoyRD().fecha, -40) }),
=======
    const [p, x, e, v] = await Promise.all([tabla().select("*").eq("estado", "pendiente").order("creado_en", { ascending: false }).limit(20), sb.rpc("caja_cambios_dia_cerrado", { p_desde: sumarDias(hoyRD(), -40) }),
>>>>>>> origin/main
      tabla().select("*").eq("estado", "enviado").order("fecha", { ascending: false }).limit(150), sb.from("caja_cambios_revisados").select("arqueo_id").eq("factura", "CONTEO")]);
    if (p.error || x.error || e.error || v.error) return mal("No se pudo leer. Intente de nuevo.", 500);
    return json({ ok: true, puede_autorizar: dueno, pendientes: (p.data || []).map(vista), cambios: ((e.data || []) as any[]).filter((a) => bajo(a.primer_contado, a.contado, a.esperado) && !(v.data || []).some((r: any) => r.arqueo_id === a.id)).map((a) => ({ id: a.id, codarqueo: a.codarqueo, tienda: NOMBRE[String(a.codlocalidad)], fecha: String(a.fecha).slice(0, 10), factura: "CONTEO", tipo: "conteo", antes: n(a.primer_contado), ahora: n(a.contado), motivo: a.motivo || "", cajera: a.cajera_nombre || "" })).concat(((x.data || []) as any[]).map((k) => ({ id: k.arqueo_id, codarqueo: k.codarqueo, tienda: NOMBRE[String(k.codlocalidad)], fecha: String(k.fecha).slice(0, 10), factura: k.factura, tipo: k.tipo, antes: k.antes == null ? null : n(k.antes), ahora: k.ahora == null ? null : n(k.ahora) })) as any[]) });
  }

  // ---- Conteo y tienda ----
  let fila: any = null;
  if (body.id) {
    fila = (await tabla().select("*").eq("id", String(body.id)).maybeSingle()).data;
    if (!fila) return mal("No se encontró el arqueo.", 404);
  }
  const { data: ct } = await sb.from("caja_conteos").select("*").eq("id", String(fila?.conteo_id || body.conteo || "")).maybeSingle();
  if (!ct) return mal("Cuente la caja primero.", 404);
<<<<<<< HEAD
  const loc = String(ct.codlocalidad), fecha = String(ct.fecha).slice(0, 10), hoy = hoyRD().fecha;
=======
  const loc = String(ct.codlocalidad), fecha = String(ct.fecha).slice(0, 10), hoy = hoyRD();
>>>>>>> origin/main
  if (!admin && loc !== mia) return mal("Este conteo es de otra tienda.", 403);
  if (!abiertas.includes(loc)) return json({ ok: true, apagado: true });
  const { data: dia, error: eDia } = await sb.from("caja_conteos").select("id, total, creado_en").eq("fecha", fecha).eq("codlocalidad", ct.codlocalidad).order("creado_en", { ascending: false }).limit(50);
  if (eDia || !dia?.length) return mal("No se pudo leer el conteo.", 500);
  if (!fila) { const v = await tabla().select("*").eq("fecha", fecha).eq("codlocalidad", ct.codlocalidad).in("estado", VIVAS).maybeSingle(); if (v.error) return mal("No se pudo leer. Intente de nuevo.", 500); fila = v.data; }
  const ultimo = (dia as any[])[0].id === ct.id, primero = n((dia as any[])[dia.length - 1].total);

  // ---- Ya enviado o en duda: solo se busca, nunca se reenvía ----
  if (accion === "buscar" || accion === "liberar") {
    if (!fila) return mal("No hay arqueo que buscar.", 404);
    if (accion === "liberar" && !admin) return mal("Solo el administrador.", 403);
    if (accion === "buscar" && fila.estado === "enviado") return json({ ok: true, arqueo: vista(fila) });
    // «enviando» que quedó a medias (se cayó la función): pasa a dudoso después de 2 minutos.
    if (fila.estado === "enviando") { if (Date.now() - Date.parse(fila.actualizado_en) < 120000) return mal("Se está enviando. Espere.", 409); fila = (await poner(fila.id, ["enviando"], { estado: "dudoso", error: "Quedó a medias" })).data || fila; }
    if (!["dudoso", "enviado"].includes(fila.estado)) return json({ ok: true, arqueo: vista(fila) });
    let hay: any[]; try { hay = delDia(await listaArqueos(await loginInfoPlus()), fecha, loc); if (accion === "liberar" && !hay.length) { await new Promise((r) => setTimeout(r, 1500)); hay = delDia(await listaArqueos(await loginInfoPlus()), fecha, loc); } }
    catch (_e) { return mal("Info Plus no respondió. Intente de nuevo.", 502); }
    if (accion === "liberar") {
      if (hay.length) return mal(`${hay[0].codarqueo} sigue en Info Plus.`, 409);
      const r = await poner(fila.id, ["dudoso", "enviado"], { estado: "anulado", error: `Liberado por ${quien}` });
      return r.data ? json({ ok: true, arqueo: vista(r.data) }) : mal("No se guardó. Intente de nuevo.", 500);
    }
    const mio = hay.filter((x) => String(x.codarqueo).trim() === fila.codarqueo && Math.abs(n(x.total) - n(fila.enviado?.total)) < 0.01);
    if (mio.length === 1 && hay.length === 1) { const r = await poner(fila.id, ["dudoso"], { estado: "enviado", error: null }); return json({ ok: true, arqueo: vista(r.data || fila) }); }
    return json({ ok: true, arqueo: vista(fila), hallados: hay.map((x) => String(x.codarqueo)) });
  }
  if (fila && ["enviado", "dudoso", "enviando"].includes(fila.estado)) return accion === "ver" ? json({ ok: true, arqueo: vista(fila) }) : mal("Ya hay un arqueo de este día.", 409, { arqueo: vista(fila) });

  if (accion === "resolver") {
    if (!dueno) return mal("Solo el dueño autoriza.", 403);
    if (fila?.estado !== "pendiente") return mal("Ya no está pendiente.", 409);
    if (body.autoriza !== true) { const r = await poner(fila.id, ["pendiente"], { estado: "no_autorizado", autorizado_por: null, error: `No autorizado por ${quien}` }); return r.data ? json({ ok: true, arqueo: vista(r.data) }) : mal("Ya no está pendiente.", 409); }
    if (!ultimo) return mal("La cajera contó de nuevo.", 409);
<<<<<<< HEAD
=======
    // Solo queda anotado aquí. Info Plus no se toca.
    const r = await poner(fila.id, ["pendiente"], { estado: "autorizado", autorizado_por: quien, autorizado_en: ahora() });
    return r.data ? json({ ok: true, arqueo: vista(r.data) }) : mal("Ya no está pendiente.", 409);
>>>>>>> origin/main
  } else if (!["ver", "enviar", "pedir"].includes(accion)) return mal("Acción no válida.", 400);
  if (!ultimo) return mal("Hay un conteo más nuevo.", 409);
  if (accion !== "ver" && (fecha > hoy || fecha < sumarDias(hoy, -3))) return mal("Ese día ya pasó. Hágalo en Info Plus.");

  // ---- Totales en vivo, siempre en el servidor ----
  const base = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), clave = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  let r: ReturnType<typeof totalesDelDia>, lista: any[], tk = "";
  try {
    tk = await loginInfoPlus(); if (!tk) throw new Error("sin entrada");
    const [fs, cs, ls, ts, ss] = await Promise.all([facturasDelDia(base, clave, tk, fecha, loc), cobrosDelDia(base, clave, fecha), listaArqueos(tk), sb.from("tecnicos").select("infoplus_codempleado, sucursal_id"), sb.from("sucursales").select("id, codigo")]);
    if (ts.error || ss.error) throw new Error("sin empleados");
    const de: Record<string, string> = {}; for (const t of (ts.data || []) as any[]) { const k = String(t.infoplus_codempleado ?? "").trim(), l = SUC[String((ss.data || []).find((s: any) => s.id === t.sucursal_id)?.codigo || "")]; if (k && l) de[k] = l; }
    r = totalesDelDia(fs, cs, fecha, loc, de); lista = ls;
  } catch (e) { console.error("[infoplus-arqueo-enviar]", clave ? String((e as Error)?.message).split(clave).join("***") : String((e as Error)?.message)); return mal("Info Plus no respondió. Intente de nuevo.", 502); }
  const otro = delDia(lista, fecha, loc)[0];
  if (otro) return mal(`Ya está el arqueo ${otro.codarqueo} en Info Plus.`, 409, { hecho: String(otro.codarqueo) });
  if (r.freno) return mal(`${r.freno} Haga el arqueo en Info Plus.`, 422, { freno: true });
  const { t, foto } = r as { t: Totales; foto: { c: string; t: number }[] }, contado = n(ct.total), dif = n(contado - t.esperado);
  // Lo que dice «pendiente» vale mientras no cambie nada desde que se pidió.
  const cambio = (x: unknown) => x == null || !Number.isFinite(Number(x)) || Math.abs(n(x) - t.esperado) > 0.009;
  if (accion === "ver") {
    // Contar de nuevo deja sin efecto lo que se había pedido con el conteo anterior.
    if (fila && (fila.conteo_id !== ct.id || cambio(fila.esperado))) { await poner(fila.id, ["pendiente"], { estado: "reemplazado", error: fila.conteo_id !== ct.id ? "Se contó de nuevo" : "Cambió una factura" }); fila = null; }
<<<<<<< HEAD
    let ult: any = null; if (!fila) ult = (await tabla().select("*").eq("conteo_id", ct.id).eq("estado", "no_autorizado").order("creado_en", { ascending: false }).limit(1)).data?.[0];
    return json({ ok: true, arqueo: vista(fila) || null, negado: !!ult, totales: t, contado, diferencia: dif, primer_contado: primero, pide_motivo: !!dif || bajo(primero, contado, t.esperado), conteos: dia.length });
=======
    let ult: any = null; if (!fila) ult = (await tabla().select("*").eq("conteo_id", ct.id).in("estado", ["autorizado", "no_autorizado"]).order("creado_en", { ascending: false }).limit(1)).data?.[0];
    if (ult?.estado === "autorizado" && !cambio(ult.esperado)) fila = ult;
    return json({ ok: true, arqueo: vista(fila) || null, negado: ult?.estado === "no_autorizado", totales: t, contado, diferencia: dif, primer_contado: primero, pide_motivo: !!dif || bajo(primero, contado, t.esperado), conteos: dia.length });
>>>>>>> origin/main
  }

  // ---- Quién contó: va en el arqueo aunque lo envíe o autorice otro ----
  const cajera = ct.contado_por_tipo === "tecnico" ? String((await sb.from("tecnicos").select("infoplus_codempleado").eq("id", ct.contado_por_id).maybeSingle()).data?.infoplus_codempleado ?? "").trim()
    : esDueno({ tipo: ct.contado_por_tipo, id: ct.contado_por_id }) ? "6" : "";
  if (!cajera) return mal(`Falta el código de Info Plus de ${ct.contado_por_nombre || "quien contó"}.`);
<<<<<<< HEAD
  const motivo = String((accion === "resolver" ? fila.motivo : body.motivo) ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  if (cambio(accion === "resolver" ? fila.esperado : body.esperado)) {
    if (accion === "resolver") await poner(fila.id, ["pendiente"], { estado: "reemplazado", error: "Cambió una factura" });
    return mal("Cambió una factura. Revise otra vez.", 409, { cambio: true });
  }
=======
  const motivo = String(body.motivo ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  if (cambio(body.esperado)) return mal("Cambió una factura. Revise otra vez.", 409, { cambio: true });
>>>>>>> origin/main
  const conMotivo = !!dif || bajo(primero, contado, t.esperado);
  if (conMotivo && motivo.length < 5) return mal("Escriba el motivo.");
  if (accion === "pedir" && dif >= 0) return mal("No falta dinero.");
  if (accion === "enviar" && dif < 0) return mal("Falta dinero. No se puede enviar.");
  const datos = { fecha, codlocalidad: ct.codlocalidad, conteo_id: ct.id, contado, esperado: t.esperado, diferencia: dif, primer_contado: primero, totales: t, facturas: foto, motivo: conMotivo ? motivo : null, cajera_cod: cajera, cajera_nombre: ct.contado_por_nombre, pedido_por: quien };

  if (accion === "pedir") {
    if (fila) { if (fila.conteo_id === ct.id) return json({ ok: true, arqueo: vista(fila) }); await poner(fila.id, ["pendiente"], { estado: "reemplazado" }); }
<<<<<<< HEAD
=======
    const { data: aut } = await tabla().select("*").eq("conteo_id", ct.id).eq("estado", "autorizado").limit(1).maybeSingle();
    if (aut && !cambio(aut.esperado)) return json({ ok: true, arqueo: vista(aut) });
>>>>>>> origin/main
    const { data: f, error } = await tabla().insert({ ...datos, estado: "pendiente" }).select("*").single();
    if (error) return mal((error as any).code === "23505" ? "Ya se pidió." : "No se guardó. Intente de nuevo.", (error as any).code === "23505" ? 409 : 500);
    const aviso = await avisar(sb, f).catch(() => "sin respuesta");
    await tabla().update({ aviso }).eq("id", f.id);
    return json({ ok: true, arqueo: vista({ ...f, aviso }) });
  }

  // ---- Envío ----
  const cod = siguienteCodigo(lista, loc); if (!cod) return mal(`No se encontró el último ${PREFIJO[loc]}.`, 502);
  const hora = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Santo_Domingo", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(ct.creado_en));
  const arqueo = armarArqueo(t, ct.billetes, { cod, fecha, hora, loc, cajera, motivo: dif ? motivo : "" });
<<<<<<< HEAD
  let viva: any;
  if (accion === "resolver") viva = (await poner(fila.id, ["pendiente"], { ...datos, pedido_por: fila.pedido_por, estado: "enviando", codarqueo: cod, enviado: arqueo, autorizado_por: quien, autorizado_en: ahora() })).data;
  else {
    if (fila) await poner(fila.id, ["pendiente"], { estado: "reemplazado" });
    viva = (await tabla().insert({ ...datos, estado: "enviando", codarqueo: cod, enviado: arqueo }).select("*").single()).data;
  }
=======
  if (fila) await poner(fila.id, ["pendiente"], { estado: "reemplazado" });
  const { data: viva } = await tabla().insert({ ...datos, estado: "enviando", codarqueo: cod, enviado: arqueo }).select("*").single();
>>>>>>> origin/main
  if (!viva) return mal("Ya se está enviando.", 409);
  let status = 0, j: any = null;
  try {
    const x = await fetch(API + "Arqueo", { method: "POST", headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: JSON.stringify(arqueo), signal: AbortSignal.timeout(25000) });
    status = x.status; j = await x.json().catch(() => null);
  } catch (_e) { /* sin respuesta: se busca abajo */ }
  // Diga lo que diga la respuesta, manda la lista: ahí se ve si quedó o no.
  let hay: any[] | null = null;
  for (const ms of [0, 1500]) { if (ms) await new Promise((k) => setTimeout(k, ms)); hay = await listaArqueos(tk).then((l) => delDia(l, fecha, loc)).catch(() => hay); if (hay?.length) break; }
  const bien = hay?.length === 1 && String(hay[0].codarqueo).trim() === cod && Math.abs(n(hay[0].total) - arqueo.total) < 0.01;
  const rechazo = !!hay && !hay.length && (Number(j?.Status) >= 400 && Number(j?.Status) < 500 || status >= 400 && status < 500);
  const estado = bien ? "enviado" : rechazo ? "rechazado" : "dudoso";
  // Se lee lo que quedó guardado y se compara con lo mandado.
  let otros: string[] = [];
  if (bien) otros = await fetch(API + "Arqueo?codarqueo=" + cod, { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(10000) }).then((x) => x.json()).then((x) => distintos(arqueo, Array.isArray(x?.Data) ? x.Data[0] : x?.Data)).catch(() => ["sin leer"]);
  if (bien && conMotivo) await sb.from("caja_conteos").update({ motivo, motivo_por: ct.contado_por_nombre || quien }).eq("id", ct.id).is("motivo", null);
  const f = (await poner(viva.id, ["enviando"], { estado, respuesta: { info: j, distintos: otros }, error: bien ? null : `HTTP ${status}. En la lista: ${hay ? hay.map((x) => x.codarqueo).join(", ") || "ninguno" : "no se leyó"}` })).data || { ...viva, estado };
  if (estado === "rechazado") return mal("Info Plus no lo aceptó. No se envió.", 422);
  return json({ ok: true, arqueo: vista(f) });
});

// Aviso del faltante al dueño (plantilla de Meta). Nunca reintenta solo. Devuelve qué pasó para decírselo a la cajera.
async function avisar(sb: any, a: any): Promise<string> {
  const e164 = (s: unknown) => { const d = String(s ?? "").replace(/\D/g, ""); return d.length === 10 ? "1" + d : d; };
  const { data: cfg } = await sb.from("config_taller").select("reporte_admin_tel").limit(1).maybeSingle(), tel = e164(cfg?.reporte_admin_tel), key = (Deno.env.get("ZERNIO_API_KEY") || "").trim();
  if (tel.length < 11 || !key) return "sin número";
  const cod = Object.entries(SUC).find(([, l]) => l === String(a.codlocalidad))?.[0];
  const { data: s } = await sb.from("sucursales").select("id").eq("codigo", cod).maybeSingle();
  const { data: ls } = await sb.from("whatsapp_lineas").select("sucursal_id, whatsapp_numero, zernio_account_id").eq("activo", true);
  const sirven = ((ls || []) as any[]).filter((l) => l.zernio_account_id && e164(l.whatsapp_numero) !== tel), linea = sirven.find((l) => l.sucursal_id === s?.id) || sirven[0];
  if (!linea) return "sin línea";
  const monto = "RD$ " + Math.abs(n(a.diferencia)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const r = await fetch("https://zernio.com/api/v1/inbox/conversations", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ accountId: linea.zernio_account_id, participantId: "+" + tel, templateName: "bayolcell_arqueo_faltante", templateLanguage: "es", templateParams: [NOMBRE[String(a.codlocalidad)], monto, a.cajera_nombre || "la cajera", a.motivo] }) });
  const d = await r.json().catch(() => null);
  return r.ok && d?.success ? "enviado" : "no salió";
}
