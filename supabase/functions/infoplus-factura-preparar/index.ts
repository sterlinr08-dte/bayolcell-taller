import { createClient } from "jsr:@supabase/supabase-js@2";
// 30-nov-2026 · Botón «Facturar» de la cajera, opción A del dueño («la cajera cobra lo que ya está»), Navarrete primero.
//
// SOLO VISTA PREVIA. Lee una prefactura de Info Plus (API móvil, solo GET) y arma la factura tal como se enviaría,
// pero NO la envía: este archivo no contiene ningún POST a Factura. Enviarla de verdad será otra función, con el OK
// expreso del dueño, porque cada factura gasta un NCF real.
//
// Reglas:
// - Permiso «ventas_cobrar» (o administrador), revisado aquí en el servidor con la sesión de quien llama.
// - Los artículos, precios, cantidades, vendedor y tienda salen de Info Plus, nunca del navegador.
//   Del navegador solo llegan: número de prefactura, forma de pago e IMEI escaneados.
// - Etapa 1: solo Navarrete (localidad 7), solo de contado, sin RNC (consumidor final; Info Plus pone el NCF).
// - Los IMEI se validan con infoplus-imei-almacen: deben estar en el almacén de la tienda y ser del artículo de la línea.
// - Formas de pago (por el orden de la pantalla de Info Plus; falta que Dagoberto lo confirme):
//   1 efectivo, 2 cheque, 3 tarjeta de crédito, 11 nota de crédito, 6 transferencia, 7 intercambio de equipo.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const API = "https://api.infoplusplatinum.com/api/";
const TIENDAS: Record<string, string> = { "7": "Navarrete" };
const FORMAS: Record<string, number> = { efectivo: 1, tarjeta: 3, transferencia: 6 };
const ORDEN_FORMAS = [1, 2, 3, 11, 6, 7];
const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";

async function puedeCobrar(auth: string): Promise<boolean> {
  if (!/^Bearer\s+\S+/i.test(auth)) return false;
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm, error: e1 } = await caller.rpc("app_is_admin");
  if (!e1 && adm === true) return true;
  const { data: ok, error: e2 } = await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_cobrar" });
  return !e2 && ok === true;
}

async function loginInfoPlus(): Promise<string> {
  const U = (Deno.env.get("INFOPLUS_MOVIL_USUARIO") || "").trim(), P = (Deno.env.get("INFOPLUS_MOVIL_CLAVE") || "").trim();
  if (!U || !P) return "";
  const [user, dom] = U.split("@");
  const r = await fetch(API + "Login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Username: user, Password: P, Domain: dom || "" }) });
  const j: any = await r.json().catch(() => null);
  return String((Array.isArray(j?.Data) ? j.Data[0] : j?.Data)?.jwt || "");
}

const hoyRD = () => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)?.value || "00";
  return { fecha: `${g("year")}-${g("month")}-${g("day")}`, hora: `${g("hour")}:${g("minute")}:${g("second")}` };
};
const r2 = (n: number) => Math.round(n * 100) / 100;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const auth = req.headers.get("Authorization") || "";
  if (!(await puedeCobrar(auth))) return json({ ok: false, error: "No tiene permiso para facturar (Cobrar pagos)." }, 403);

  const body = await req.json().catch(() => ({}));
  const codprefactura = String(body.codprefactura ?? "").replace(/\D/g, "");
  const forma = String(body.forma ?? "efectivo");
  const imeis: string[] = [...new Set((Array.isArray(body.imeis) ? body.imeis : []).map((x: unknown) => String(x ?? "").replace(/\D/g, "")).filter((x: string) => x.length >= 14))] as string[];
  if (!codprefactura) return json({ ok: false, error: "Escriba el número de la prefactura." }, 400);
  if (!FORMAS[forma]) return json({ ok: false, error: "Forma de pago no permitida en esta etapa." }, 400);

  const tk = await loginInfoPlus();
  if (!tk) return json({ ok: false, error: "No se pudo entrar a Info Plus. Revise el usuario del sistema." }, 502);
  const r = await fetch(API + "PreFactura?buscaruno=true&codprefactura=" + encodeURIComponent(codprefactura), { headers: { Authorization: "Bearer " + tk } });
  const j: any = await r.json().catch(() => null);
  const p = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  const lineas: any[] = Array.isArray(p?.detallesPreFactura) ? p.detallesPreFactura : [];
  if (!p || !lineas.length) return json({ ok: false, error: `No se encontró la prefactura ${codprefactura} en Info Plus (o ya fue facturada).` }, 404);

  const loc = String(p.codlocalidad ?? "");
  const errores: string[] = [];
  const avisos: string[] = [];
  if (!TIENDAS[loc]) errores.push(`Esta prefactura es de la tienda ${loc || "sin tienda"}. Por ahora solo se factura Navarrete.`);
  if (p.credito) errores.push("Es una venta a crédito. En esta etapa solo se factura de contado.");

  // Costo y nombre de cada artículo (catálogo sincronizado de Info Plus), y si lleva IMEI.
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const cods = [...new Set(lineas.map((l) => String(l.codarticulo)))];
  const { data: arts } = await sb.from("infoplus_articulos").select("codigo, descripcion, costo").in("codigo", cods);
  const artMap = new Map((arts || []).map((a: any) => [String(a.codigo), a]));
  const conSerie = new Set<string>();
  for (const c of cods) {
    const { count } = await sb.from("infoplus_seriales").select("imei", { count: "exact", head: true }).eq("codproducto", c);
    if ((count || 0) > 0) conSerie.add(c);
  }

  // IMEI: cada uno debe estar en el almacén de la tienda y ser de un artículo con serie de esta prefactura.
  const necesarios: Record<string, number> = {};
  for (const l of lineas) if (conSerie.has(String(l.codarticulo))) necesarios[String(l.codarticulo)] = (necesarios[String(l.codarticulo)] || 0) + Number(l.cantidad || 0);
  const asignados: Record<string, string[]> = {};
  for (const imei of imeis) {
    const rr = await fetch(SB_URL + "/functions/v1/infoplus-imei-almacen", { method: "POST", headers: { "Content-Type": "application/json", Authorization: auth, apikey: SB_ANON }, body: JSON.stringify({ imei, codalmacen: loc }) });
    const v: any = await rr.json().catch(() => null);
    const cod = String(v?.codigo ?? "");
    if (!v?.ok || !cod) { errores.push(`El IMEI ${imei} no aparece en Info Plus.`); continue; }
    if (v.en_otro_almacen) { errores.push(`El IMEI ${imei} está en ${v.en_otro_almacen}, no en ${TIENDAS[loc] || "esta tienda"}.`); continue; }
    if (!necesarios[cod]) { errores.push(`El IMEI ${imei} es de otro artículo (${cod}), no de esta prefactura.`); continue; }
    (asignados[cod] = asignados[cod] || []).push(imei);
  }
  const faltan: { codarticulo: string; descripcion: string; faltan: number }[] = [];
  for (const [cod, n] of Object.entries(necesarios)) {
    const tiene = (asignados[cod] || []).length;
    if (tiene < n) faltan.push({ codarticulo: cod, descripcion: String(artMap.get(cod)?.descripcion || "").trim(), faltan: n - tiene });
    if (tiene > n) errores.push(`Sobran IMEI del artículo ${cod}: lleva ${n}.`);
  }

  // Detalle y total.
  const detalles = lineas.map((l) => {
    const cod = String(l.codarticulo), a: any = artMap.get(cod);
    const precio = Number(l.precio || 0), cant = Number(l.cantidad || 0);
    if (!a) avisos.push(`El artículo ${cod} no está en el catálogo del taller: va sin costo.`);
    return { codarticulo: cod, precio, cantidad: cant, codunidad: String(l.codunidad ?? "1"), costo: Number(a?.costo || 0), descripcion: String(l.descripcion || a?.descripcion || "").trim(), descuento: 0, serial: conSerie.has(cod), preciooriginal: precio, porcentaje: Number(l.porcentaje || 0) };
  });
  const suma = r2(detalles.reduce((s, d) => s + d.precio * d.cantidad, 0));
  const total = r2(Number(p.total ?? suma));
  if (Math.abs(suma - total) > 0.5) avisos.push(`La suma de las líneas (${suma}) no es igual al total de la prefactura (${total}). Revisar descuento.`);
  const cod = FORMAS[forma];
  const { fecha, hora } = hoyRD();
  const factura = {
    codcliente: String(p.codcliente ?? "1"), nombre: String(p.nombre ?? "CONTADO"),
    codempleado: null, codempleado2: String(p.codempleado ?? ""), codempleado3: null,
    codlocalidad: Number(loc), codnivelprecio: Number(p.codnivelprecio || 1), codprefactura: codprefactura,
    total, descuento: Number(p.descuento || 0), descuentototal: Number(p.descuentototal || 0), impuesto: 0, impuestoley: 0, impuestoIncluido: true, noitbi: false,
    credito: false, contraentrega: false, cobrada: true, efectivo: cod === 1 ? total : 0, monto: 0, monto2: 0, abono: 0, montodevuelto: 0,
    comentario: "Facturado desde el taller", codmonedas: "1", tasacambio: "1", fecha, hora,
    detallesFactura: detalles,
    formasPago: ORDEN_FORMAS.map((c) => ({ codformadepago: c, monto: c === cod ? total : 0 })),
    seriales: Object.values(asignados).flat(),
  };
  const nivel = Number(p.codnivelprecio || 1);
  let vendedorNombre = "";
  try {
    const re = await fetch(API + "Empleado?inactivo=false", { headers: { Authorization: "Bearer " + tk } });
    const je: any = await re.json().catch(() => null);
    const e = (Array.isArray(je?.Data) ? je.Data : []).find((x: any) => String(x.codempleado) === String(p.codempleado ?? ""));
    vendedorNombre = String(e?.nombre || "").trim();
  } catch (_e) { /* el nombre es solo para mostrar */ }
  return json({
    ok: true, modo: "vista_previa", enviado: false,
    listo: errores.length === 0 && faltan.length === 0,
    errores, avisos, faltan_imeis: faltan,
    resumen: { codprefactura, tienda: TIENDAS[loc] || loc, vendedor: String(p.codempleado ?? ""), vendedor_nombre: vendedorNombre, cliente_nombre: String(p.nombre ?? ""), tipo_venta: nivel === 2 ? "Por mayor" : "Cliente final", nivel, cliente: String(p.codcliente ?? "1"), lineas: detalles.length, total, forma, fecha_prefactura: p.fecha },
    factura,
  });
});
