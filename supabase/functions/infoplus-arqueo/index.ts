import { createClient } from "jsr:@supabase/supabase-js@2";
import { esDueno, quienCobra, type Cajero } from "../_shared/factura-cajero.ts";
import { comparar, leerBilletes } from "../_shared/caja-conteo.ts";
import { tiendasConEnvio } from "../_shared/arqueo-armar.ts";
// 30-nov-2026 · Arqueo ordenado (dueño: foto del arqueo AR1981, «organízala mejor»; eligió A pantalla + B ticket).
// SOLO LECTURA de la API móvil de Info Plus: lista de arqueos (Arqueo?listar=true) y un arqueo (Arqueo?codarqueo=).
// Permiso: administrador, «Cierre de caja» (ventas_cierre_caja) o «Facturar prefacturas (cajera)» (ventas_facturar).
// 01-dic-2026 · Paso 3 del plan de caja (dueño eligió «A · reparto al cerrar»): accion «cerrar» guarda la foto del cuadre
// en caja_cuadres con los nombres de Info Plus y el reparto de las transferencias entre los bancos (debe sumar igual al
// total de transferencias de Info Plus). Cerrar exige administrador o «Cierre de caja»; no se sobrescribe un cuadre cerrado.
// Al ver un arqueo ya cerrado se avisa si Info Plus cambió algún número después del cierre.
// 24-dic-2026 · Auditoría (dueño: «Pásalas todas»): cada empleado ve y cierra solo el arqueo de su sucursal (los administradores,
// todas); accion «reabrir» (solo administrador, con motivo, queda en caja_cuadres_historial); aviso de facturas con fecha
// atrasada, solo para administradores (caja_facturas_atrasadas, sobre la copia de ventas que se actualiza cada hora).
// 26-dic-2026 · Contar billetes (dueño: opción A, y «no necesito que se guarde en Infoplus»): acciones «contar», «conteo» y
// «conteo_motivo». Se guardan solo en caja_conteos. El conteo se guarda aunque Info Plus no conteste; el esperado sale del
// arqueo de Info Plus de esa tienda y día, y solo se devuelve después de guardar.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const API = "https://api.infoplusplatinum.com/api/";
const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const TIENDA_DE = (s: string) => /SANTIAGO/i.test(s) ? { cod: "1", nombre: "Santiago" } : /NAVARRETE/i.test(s) ? { cod: "7", nombre: "Navarrete" } : /MOCA/i.test(s) ? { cod: "4", nombre: "Moca" } : { cod: "", nombre: String(s || "").trim() };
const NOMBRE_TIENDA: Record<string, string> = { "1": "Santiago", "4": "Moca", "7": "Navarrete", "6": "Taller" };

// Devuelve qué puede hacer quien llama: ver (admin, cierre de caja o cajera) y cerrar (admin o cierre de caja).
async function permisos(auth: string): Promise<{ ver: boolean; cerrar: boolean; admin: boolean; c: any }> {
  if (!/^Bearer\s+\S+/i.test(auth)) return { ver: false, cerrar: false, admin: false, c: null };
  const c = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm, error: e0 } = await c.rpc("app_is_admin");
  if (!e0 && adm === true) return { ver: true, cerrar: true, admin: true, c };
  const { data: cc } = await c.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_cierre_caja" });
  if (cc === true) return { ver: true, cerrar: true, admin: false, c };
  const { data: fa } = await c.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar" });
  return { ver: fa === true, cerrar: false, admin: false, c };
}
const BASE = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), CLAVE = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
async function cuentasBanco(): Promise<{ id: string; etiqueta: string }[]> {
  try {
    const rc = await fetch(`https://apicliente.infoplusplatinum.com/api/cuentabanco?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}`);
    const jc = JSON.parse(await rc.text()); const dc: any[] = Array.isArray(jc) ? jc : (jc?.data || jc?.Data || []);
    const l = dc.filter((x) => String(x?.Moneda || "DOP") === "DOP" && x?.Cuenta).map((x) => {
      const fin = String(x.Cuenta).replace(/\s/g, "").slice(-4), b = String(x.Banco || "").trim();
      const corto = /POPULAR/i.test(b) ? "Popular" : /RESERVAS/i.test(b) ? "Banreservas" : /BHD/i.test(b) ? "BHD" : /AHORRO/i.test(b) ? "Ahorros" : b;
      return { id: fin, etiqueta: `${corto} ···${fin}` };
    });
    l.forEach((c, k) => { if (l.filter((o) => o.id.slice(0, 4) === c.id.slice(0, 4)).length > 1) c.id = `${c.id.slice(0, 4)}-${k + 1}`; });
    return l;
  } catch (_e) { return []; }
}
// Campos del cuadre que se comparan para avisar si Info Plus cambió el arqueo después de cerrarlo.
const CAMPOS_FOTO: [string, string][] = [["efectivo", "efectivo"], ["efectivo_sistema", "efectivo_sistema"], ["transferencia", "transferencia"], ["tarjeta", "tarjeta"], ["cheques", "total_cheques"], ["fondo", "fondo_caja"], ["promocion", "promocion"], ["total", "total"], ["contado_fac", "factura_contado"], ["credito_fac", "factura_credito"], ["cobros", "cobros"], ["devoluciones", "total_dsv"], ["desembolso", "desembolsos"]];
async function login(): Promise<string> {
  const U = (Deno.env.get("INFOPLUS_MOVIL_USUARIO") || "").trim(), P = (Deno.env.get("INFOPLUS_MOVIL_CLAVE") || "").trim();
  if (!U || !P) return "";
  const [user, dom] = U.split("@");
  const r = await fetch(API + "Login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Username: user, Password: P, Domain: dom || "" }) });
  const j: any = await r.json().catch(() => null);
  return String((Array.isArray(j?.Data) ? j.Data[0] : j?.Data)?.jwt || "");
}
const n = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const auth = req.headers.get("Authorization") || "";
  const per = await permisos(auth);
  if (!per.ver) return json({ ok: false, error: "No tiene permiso para ver los arqueos." }, 403);
  const body = await req.json().catch(() => ({}));
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // La tienda del empleado sale de su ficha, nunca de la petición. Sin sucursal no ve ninguna.
  const yo: Cajero = await quienCobra(per.c, sb), mia = per.admin ? "" : yo.loc || "";
  if (!per.admin && !mia) return json({ ok: false, error: "Su usuario no tiene sucursal." }, 403);
  const accion = String(body.accion || "lista");
  if (accion === "contar" || accion === "conteo" || accion === "conteo_motivo") return conteo(accion, body, sb, yo, mia, per.admin);
  const tk = await login();
  if (!tk) return json({ ok: false, error: "No se pudo entrar a Info Plus." }, 502);
  const H = { Authorization: "Bearer " + tk };

  if (String(body.accion || "lista") === "lista") {
    const dias = Math.min(Math.max(Number(body.dias) || 14, 1), 62);
    const desde = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo" }).format(new Date(Date.now() - dias * 86400000));
    const r = await fetch(API + "Arqueo?listar=true", { headers: H });
    const j: any = await r.json().catch(() => null);
    const d: any[] = Array.isArray(j?.Data) ? j.Data : [];
    const lista = d.filter((x) => String(x.fecha || "") >= desde).map((x) => { const t = TIENDA_DE(String(x.localidad || "")); return { codarqueo: String(x.codarqueo), fecha: String(x.fecha || "").slice(0, 10), tienda: t.nombre, codtienda: t.cod, total: n(x.total) }; })
      .filter((x) => per.admin || x.codtienda === mia).sort((a, b) => (b.fecha + b.codarqueo).localeCompare(a.fecha + a.codarqueo));
    // Las atrasadas las ve solo el administrador (dueño, 24-dic-2026).
    const { data: at, error: eAt } = per.admin ? await sb.rpc("caja_facturas_atrasadas", { p_desde: desde, p_hasta: new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo" }).format(new Date()), p_loc: null }) : { data: [], error: null };
    const cuantas: Record<string, number> = {};
    for (const x of (eAt ? [] : at || []) as any[]) { const k = `${x.codlocalidad}|${x.fecha}`; cuantas[k] = (cuantas[k] || 0) + 1; }
    // Conteos del taller, uno por tienda y día (el último). Si no se pueden leer, la lista de arqueos sale igual.
    let qc = sb.from("caja_conteos").select("id, fecha, codlocalidad, total, creado_en").gte("fecha", desde);
    if (!per.admin) qc = qc.eq("codlocalidad", Number(mia));
    const { data: ct } = await qc.order("creado_en", { ascending: false }).limit(400), vistos = new Set<string>();
    const conteos = ((ct || []) as any[]).filter((x) => { const k = `${x.codlocalidad}|${x.fecha}`; return vistos.has(k) ? false : !!vistos.add(k); })
      .map((x) => ({ id: x.id, fecha: x.fecha, codtienda: String(x.codlocalidad), tienda: NOMBRE_TIENDA[String(x.codlocalidad)], total: n(x.total) }));
    return json({ ok: true, envio: tiendasConEnvio(Deno.env.get("INFOPLUS_ARQUEO_ENVIO"), per.admin && esDueno(yo)), conteos, puede_todas: per.admin, lista: lista.map((x) => ({ ...x, atrasadas: cuantas[`${x.codtienda}|${x.fecha}`] || 0 })), tienda: mia });
  }

  const cod = String(body.codarqueo || "").toUpperCase().trim();
  if (!/^[A-Z]{1,4}\d{1,7}$/.test(cod)) return json({ ok: false, error: "Número de arqueo no válido." }, 400);
  const arq = await leerArqueo(cod, H);
  if (!arq) return json({ ok: false, error: `No se encontró el arqueo ${cod}.` }, 404);
  if (!per.admin && arq.codtienda !== mia) return json({ ok: false, error: "Este arqueo es de otra tienda." }, 403);
  const cuentas = await cuentasBanco();

  // Transferencias y depósitos cobrados desde el taller (envío real) en esa tienda y ese día, por banco y uno por uno.
  const { data: tf, error: eTf } = await sb.from("caja_factura_pagos").select("cuenta_ult4, monto, tipo, referencia, caja_facturas!inner(codlocalidad, fecha, estado, codfactura, codprefactura)").eq("forma", "transferencia").eq("caja_facturas.codlocalidad", Number(arq.codtienda)).eq("caja_facturas.fecha", arq.fecha).in("caja_facturas.estado", ["enviada", "dudosa"]);
  const porBanco: Record<string, number> = {}, detalleBanco: Record<string, { transferencias: number; depositos: number; pagos: any[] }> = {};
  for (const x of (tf || []) as any[]) {
    const k = String(x.cuenta_ult4), m = Number(x.monto || 0), d = detalleBanco[k] || (detalleBanco[k] = { transferencias: 0, depositos: 0, pagos: [] });
    porBanco[k] = n((porBanco[k] || 0) + m);
    if (x.tipo === "deposito") d.depositos = n(d.depositos + m); else d.transferencias = n(d.transferencias + m);
    d.pagos.push({ factura: x.caja_facturas?.codfactura || "#" + x.caja_facturas?.codprefactura, tipo: x.tipo === "deposito" ? "deposito" : "transferencia", referencia: x.referencia || "", monto: n(m) });
  }

  if (String(body.accion) === "cerrar") {
    if (!per.cerrar) return json({ ok: false, error: "Cerrar el cuadre necesita el permiso «Cierre de caja» o ser administrador." }, 403);
    const { data: ya } = await sb.from("caja_cuadres").select("cerrado_por_nombre, cerrado_en").eq("codarqueo", cod).maybeSingle();
    if (ya) return json({ ok: false, error: `Este cuadre ya lo cerró ${ya.cerrado_por_nombre || "alguien"}. No se puede cerrar dos veces.` }, 409);
    const repIn: any[] = Array.isArray(body.reparto) ? body.reparto.slice(0, 10) : [];
    const reparto = repIn.map((x) => ({ cuenta: String(x?.cuenta ?? "").replace(/[^\d-]/g, "").slice(0, 8), monto: n(x?.monto) })).filter((x) => x.monto !== 0);
    for (const x of reparto) {
      if (!(x.monto > 0)) return json({ ok: false, error: "Los montos por banco no pueden ser negativos." }, 422);
      if (!cuentas.find((c) => c.id === x.cuenta)) return json({ ok: false, error: "Hay un banco que no está en Info Plus. Vuelva a abrir el arqueo." }, 422);
    }
    const suma = n(reparto.reduce((s2, x) => s2 + x.monto, 0));
    if (Math.abs(suma - arq.transferencia) > 0.009) return json({ ok: false, error: `El reparto por banco suma ${suma.toFixed(2)} y las transferencias de Info Plus son ${arq.transferencia.toFixed(2)}. Tienen que ser iguales.` }, 422);
    const ing = n(arq.contado_fac + arq.cobros - arq.devoluciones);
    const { error: eIns } = await sb.from("caja_cuadres").insert({
      codarqueo: arq.codarqueo, fecha: arq.fecha, codlocalidad: Number(arq.codtienda), tienda: arq.tienda,
      efectivo: arq.efectivo, efectivo_sistema: arq.efectivo_sistema, transferencia: arq.transferencia, tarjeta: arq.tarjeta, total_cheques: arq.cheques,
      fondo_caja: arq.fondo, promocion: arq.promocion, total: arq.total,
      factura_contado: arq.contado_fac, factura_credito: arq.credito_fac, cobros: arq.cobros, total_dsv: arq.devoluciones, desembolsos: arq.desembolso,
      total_ing_general: ing, total_venta_general: arq.total_venta, sobrante: arq.cuadre_diferencia, efectivo_depositar: arq.deposito,
      banco_reparto: reparto.map((x) => ({ ...x, etiqueta: cuentas.find((c) => c.id === x.cuenta)?.etiqueta || x.cuenta, taller: detalleBanco[x.cuenta.slice(0, 4)] || null })),
      arqueo_info_plus: arq, nota: String(body.nota || "").trim().slice(0, 300) || null,
      cerrado_por_tipo: yo.tipo || "desconocido", cerrado_por_id: yo.id, cerrado_por_nombre: yo.nombre || "Empleado",
    });
    if (eIns) return json({ ok: false, error: (eIns as any).code === "23505" ? "Este cuadre ya se cerró." : "No se pudo guardar el cuadre." }, (eIns as any).code === "23505" ? 409 : 500);
  }

  if (String(body.accion) === "reabrir") {
    if (!per.admin) return json({ ok: false, error: "Solo un administrador puede reabrir." }, 403);
    const motivo = String(body.motivo ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    if (motivo.length < 5) return json({ ok: false, error: "Escriba el motivo." }, 422);
    const { data: hecho, error: eRe } = await sb.rpc("caja_reabrir_cuadre", { p_codarqueo: cod, p_motivo: motivo, p_tipo: yo.tipo || "desconocido", p_id: yo.id, p_nombre: yo.nombre });
    if (eRe) return json({ ok: false, error: "No se pudo reabrir. Intente de nuevo." }, 500);
    if (hecho !== true) return json({ ok: false, error: "Este cuadre no está cerrado." }, 409);
  }

  // Cuadre guardado (si existe) y si Info Plus cambió algo después del cierre.
  const { data: cu } = await sb.from("caja_cuadres").select("*").eq("codarqueo", cod).maybeSingle();
  let cuadre: any = null;
  if (cu) {
    const cambios = CAMPOS_FOTO.filter(([k, col]) => Math.abs(n((arq as any)[k]) - n((cu as any)[col])) > 0.009).map(([k, col]) => ({ campo: k, al_cerrar: n((cu as any)[col]), ahora: n((arq as any)[k]) }));
    cuadre = { cerrado_por: cu.cerrado_por_nombre, cerrado_en: cu.cerrado_en, reparto: cu.banco_reparto, nota: cu.nota, sobrante: n(cu.sobrante), efectivo_depositar: n(cu.efectivo_depositar), cambios };
  }
  const { data: hist } = await sb.from("caja_cuadres_historial").select("motivo, reabierto_por_nombre, reabierto_en").eq("codarqueo", cod).order("reabierto_en", { ascending: false }).limit(10);
  const historial = ((hist || []) as any[]).map((x) => ({ motivo: x.motivo, por: x.reabierto_por_nombre, en: x.reabierto_en }));
  const { data: cts } = await sb.from("caja_conteos").select("*").eq("fecha", arq.fecha).eq("codlocalidad", Number(arq.codtienda)).order("creado_en", { ascending: false }).limit(20);
  const delTaller = cts?.length ? { conteo: vistaConteo(cts), infoplus: comparar(n((cts[0] as any).total), [arq]) } : null;
  return json({ ok: true, conteo: delTaller, arqueo: arq, cuadre, historial, atrasadas: per.admin ? await atrasadasDe(sb, arq) : null, puede_reabrir: per.admin && !!cuadre, cuentas, taller_por_banco: porBanco, taller_banco_detalle: detalleBanco, taller_banco_error: !!eTf, puede_cerrar: per.cerrar });
});

const vistaConteo = (f: any[]) => ({ id: f[0].id, fecha: f[0].fecha, codtienda: String(f[0].codlocalidad), tienda: NOMBRE_TIENDA[String(f[0].codlocalidad)], billetes: f[0].billetes, total: n(f[0].total),
  motivo: f[0].motivo || "", motivo_por: f[0].motivo_por || "", por: f[0].contado_por_nombre || "", en: f[0].creado_en, anteriores: f.slice(1).map((x) => ({ total: n(x.total), por: x.contado_por_nombre || "", en: x.creado_en })) });

// Contar, ver un conteo o ponerle el motivo. Ninguna de las tres escribe en Info Plus.
async function conteo(accion: string, body: any, sb: any, yo: Cajero, mia: string, admin: boolean): Promise<Response> {
  let fila: any = null;
  if (accion === "contar") {
    const b = leerBilletes(body.billetes), clave = String(body.clave || ""), loc = admin ? String(body.tienda || "") : mia;
    if (!b) return json({ ok: false, error: "Revise las cantidades." }, 422);
    if (!/^[a-z0-9-]{16,40}$/i.test(clave)) return json({ ok: false, error: "Empiece el conteo de nuevo." }, 400);
    if (!["1", "4", "7"].includes(loc)) return json({ ok: false, error: "Elija la tienda." }, 422);
    const fecha = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo" }).format(new Date());
    const { data, error } = await sb.from("caja_conteos").insert({ clave, fecha, codlocalidad: Number(loc), billetes: b.billetes, total: b.total, contado_por_tipo: yo.tipo || "desconocido", contado_por_id: yo.id, contado_por_nombre: yo.nombre || "Empleado" }).select("*").single();
    fila = data;
    // Mismo envío repetido: vale el que ya se guardó.
    if (error?.code === "23505") fila = (await sb.from("caja_conteos").select("*").eq("clave", clave).maybeSingle()).data;
    if (!fila) return json({ ok: false, error: "No se guardó. Intente de nuevo." }, 500);
  } else {
    fila = (await sb.from("caja_conteos").select("*").eq("id", String(body.id || "")).maybeSingle()).data;
    if (!fila) return json({ ok: false, error: "No se encontró el conteo." }, 404);
  }
  if (!admin && String(fila.codlocalidad) !== mia) return json({ ok: false, error: "Este conteo es de otra tienda." }, 403);
  if (accion === "conteo_motivo") {
    const motivo = String(body.motivo ?? "").replace(/\s+/g, " ").trim().slice(0, 300);
    if (motivo.length < 5) return json({ ok: false, error: "Escriba el motivo." }, 422);
    const { data: g, error } = await sb.from("caja_conteos").update({ motivo, motivo_por: yo.nombre || "Empleado" }).eq("id", fila.id).is("motivo", null).select("id");
    if (error) return json({ ok: false, error: "No se guardó. Intente de nuevo." }, 500);
    if (!g?.length) return json({ ok: false, error: "Ya tiene motivo." }, 409);
  }
  const { data: todos } = await sb.from("caja_conteos").select("*").eq("fecha", fila.fecha).eq("codlocalidad", fila.codlocalidad).order("creado_en", { ascending: false }).limit(20);
  const filas = todos?.length ? todos as any[] : [fila];
  return json({ ok: true, conteo: vistaConteo(filas), infoplus: comparar(n(filas[0].total), await arqueosDe(String(filas[0].fecha).slice(0, 10), String(filas[0].codlocalidad))) });
}

// Arqueos de Info Plus de una tienda y día, con su detalle. null = no se pudo leer. Tope de 12 s: el conteo ya está guardado.
async function arqueosDe(fecha: string, loc: string): Promise<any[] | null> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const leer = (async () => {
    const tk = await login(); if (!tk) return null;
    const H = { Authorization: "Bearer " + tk }, j: any = await (await fetch(API + "Arqueo?listar=true", { headers: H })).json();
    if (!Array.isArray(j?.Data)) return null;
    const cods = j.Data.filter((x: any) => String(x.fecha || "").slice(0, 10) === fecha && TIENDA_DE(String(x.localidad || "")).cod === loc).map((x: any) => String(x.codarqueo));
    const l = await Promise.all(cods.map((c: string) => leerArqueo(c, H)));
    return l.some((x) => !x) ? null : l;
  })();
  return await Promise.race([leer, new Promise<null>((ok) => { t = setTimeout(() => ok(null), 12000); })]).catch(() => null).finally(() => clearTimeout(t));
}

// Facturas hechas después de ese día con esa fecha. `en_arqueo`: true si el contado de Info Plus ya las trae, false si no, y
// null si no se puede saber (la copia de ventas y el arqueo no cuadran de ninguna de las dos formas).
async function atrasadasDe(sb: any, arq: any): Promise<any> {
  const { data, error } = await sb.rpc("caja_facturas_atrasadas", { p_desde: arq.fecha, p_hasta: arq.fecha, p_loc: Number(arq.codtienda) });
  if (error) return { error: true, lista: [], total: 0, en_arqueo: null };
  const lista = ((data || []) as any[]).map((x) => ({ factura: x.factura, monto: n(x.monto), hecha: String(x.hecha).slice(0, 10) })), total = n(lista.reduce((s, x) => s + x.monto, 0));
  if (!lista.length) return { lista, total: 0, en_arqueo: null };
  const { data: v, error: eV } = await sb.from("infoplus_ventas").select("monto_venta").eq("fecha", arq.fecha).eq("codlocalidad", Number(arq.codtienda)).like("factura_id", "CO%").limit(1000);
  const copia = n(((v || []) as any[]).reduce((s, x) => s + Number(x.monto_venta || 0), 0)), igual = (a: number) => Math.abs(a - arq.contado_fac) < 1;
  const en = eV || !v?.length ? null : igual(copia) ? true : igual(copia - total) ? false : null;
  return { lista, total, en_arqueo: en, sin_ellas: en === true ? n(arq.cuadre_diferencia + total) : null };
}

async function leerArqueo(cod: string, H: Record<string, string>): Promise<any> {
  const r = await fetch(API + "Arqueo?codarqueo=" + encodeURIComponent(cod), { headers: H });
  const j: any = await r.json().catch(() => null);
  const a = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  if (!a || !a.codarqueo) return null;
  let cajera = "";
  try {
    const re = await fetch(API + "Empleado?inactivo=false", { headers: H });
    const je: any = await re.json().catch(() => null);
    const e = (Array.isArray(je?.Data) ? je.Data : []).find((x: any) => String(x.codempleado) === String(a.codempleado ?? ""));
    cajera = String(e?.nombre || "").trim();
  } catch (_e) { /* solo para mostrar */ }
  const billetes = (Array.isArray(a.detallearqueo2) ? a.detallearqueo2 : []).map((b: any) => ({ den: n(b.denominacion), cant: Number(b.cantidad) || 0 })).filter((b: any) => b.cant > 0).sort((x: any, y: any) => y.den - x.den);
  const contado = n(billetes.reduce((s: number, b: any) => s + b.den * b.cant, 0));
  // 01-dic-2026 (capturas del dueño, pestañas Detalle y Depósito de Info Plus): el efectivo real es lo CONTADO en billetes
  // (AN96: billetes 45,500; «venta» 45,490 es lo que esperaba el sistema → Info Plus muestra «Sobrante 10»).
  // «Disp. Depositado» de Info Plus = solo el efectivo (las transferencias ya están en el banco).
  const efectivoSistema = n(a.venta);
  const efectivo = billetes.length ? contado : efectivoSistema;
  const promocion = n(a.promocion);
  // Comprobado en 25 arqueos (18 al 28-dic-2026) con cobros, devoluciones, transferencias y equipos. Tarjeta, cheque y desembolso: sin ver.
  const efectivoEsperado = n(n(a.fcon) + n(a.ingreso) - n(a.dsv) - n(a.transferencia) - promocion - n(a.tarjeta) - n(a.totalcheques) - n(a.desembolso));
  const total = n(a.total);
  return {
      codarqueo: String(a.codarqueo), fecha: String(a.fecha || "").slice(0, 10), hora: String(a.hora || "").slice(0, 5),
      tienda: NOMBRE_TIENDA[String(a.codlocalidad)] || String(a.codlocalidad), codtienda: String(a.codlocalidad), cajera, codcajera: String(a.codempleado ?? ""),
      efectivo, transferencia: n(a.transferencia), tarjeta: n(a.tarjeta), cheques: n(a.totalcheques), fondo: n(a.caja), promocion, incentivo: n(a.incentivo),
      total, deposito: n(efectivo - n(a.caja)), efectivo_sistema: efectivoSistema,
      efectivo_esperado: efectivoEsperado,
      contado_fac: n(a.fcon), credito_fac: n(a.fcre), cobros: n(a.ingreso), devoluciones: n(a.dsv), permuta: n(a.permuta), desembolso: n(a.desembolso),
      total_venta: n(n(a.fcon) + n(a.fcre)),
      cuadre_diferencia: n(total - (n(a.fcon) + n(a.ingreso) - n(a.dsv))),
      billetes, billetes_total: contado, billetes_cuadran: Math.abs(contado - efectivoEsperado) < 0.01,
      observacion: String(a.observacion || "").slice(0, 200),
  };
}
