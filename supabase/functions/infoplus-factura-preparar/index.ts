import { createClient } from "jsr:@supabase/supabase-js@2";
// 30-nov-2026 · Botón «Facturar» de la cajera, opción A del dueño («la cajera cobra lo que ya está»), Navarrete primero.
//
// SOLO VISTA PREVIA. Lee una prefactura de Info Plus (API móvil, solo GET) y arma la factura tal como se enviaría,
// pero NO la envía: este archivo no contiene ningún POST a Factura. Enviarla de verdad será otra función, con el OK
// expreso del dueño, porque cada factura gasta un NCF real.
//
// Reglas:
// - Permiso «ventas_facturar» (Facturar prefacturas, cajera; dueño 30-nov-2026) o administrador, revisado aquí en el servidor con la sesión de quien llama.
// - Los artículos, precios, cantidades, vendedor y tienda salen de Info Plus, nunca del navegador.
//   Del navegador solo llegan: número de prefactura, forma de pago e IMEI escaneados.
// - Etapa 1: solo Navarrete (localidad 7), solo de contado, sin RNC (consumidor final; Info Plus pone el NCF).
// - Los IMEI se validan con listaserie de Info Plus: deben estar HOY en el almacén de la tienda y ser del artículo de la línea
//   (un equipo ya vendido no aparece). Un artículo lleva IMEI si Info Plus tiene series de él (compras o listaserie).
// - Aviso fijo: todavía no se sabe distinguir una prefactura ya facturada; la cajera debe confirmarlo.
// - Formas de pago (por el orden de la pantalla de Info Plus; falta que Dagoberto lo confirme):
//   1 efectivo, 2 cheque, 3 tarjeta de crédito, 11 nota de crédito, 6 transferencia, 7 intercambio de equipo.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const API = "https://api.infoplusplatinum.com/api/";
const TIENDAS: Record<string, string> = { "7": "Navarrete" };
const FORMAS: Record<string, number> = { efectivo: 1, tarjeta: 3, transferencia: 6, equipo: 7 };
const NOMBRE_FORMA: Record<string, string> = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia", equipo: "Equipo recibido" };
const ORDEN_FORMAS = [1, 2, 3, 11, 6, 7];
const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";

async function puedeCobrar(auth: string): Promise<boolean> {
  if (!/^Bearer\s+\S+/i.test(auth)) return false;
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm, error: e1 } = await caller.rpc("app_is_admin");
  if (!e1 && adm === true) return true;
  const { data: ok, error: e2 } = await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar" });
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
  if (!(await puedeCobrar(auth))) return json({ ok: false, error: "No tiene permiso para facturar prefacturas (cajera)." }, 403);

  const body = await req.json().catch(() => ({}));
  const codprefactura = String(body.codprefactura ?? "").replace(/\D/g, "");
  const forma = String(body.forma ?? "efectivo");
  // Pagos (30-nov-2026, dueño: «distribución por banco en el cuadre»): una o varias formas que suman el total.
  // Cada transferencia lleva la cuenta de banco (de las de Info Plus) y la referencia; el equipo recibido, su descripción.
  const pagosIn: any[] | null = Array.isArray(body.pagos) && body.pagos.length ? body.pagos.slice(0, 6) : null;
  const imeis: string[] = [...new Set((Array.isArray(body.imeis) ? body.imeis : []).map((x: unknown) => String(x ?? "").replace(/\D/g, "")).filter((x: string) => x.length >= 14))] as string[];
  if (!codprefactura) return json({ ok: false, error: "Escriba el número de la prefactura." }, 400);
  if (!FORMAS[forma] && !pagosIn) return json({ ok: false, error: "Forma de pago no permitida en esta etapa." }, 400);

  const tk = await loginInfoPlus();
  if (!tk) return json({ ok: false, error: "No se pudo entrar a Info Plus. Revise el usuario del sistema." }, 502);
  const r = await fetch(API + "PreFactura?buscaruno=true&codprefactura=" + encodeURIComponent(codprefactura), { headers: { Authorization: "Bearer " + tk } });
  const j: any = await r.json().catch(() => null);
  const p = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  const lineas: any[] = Array.isArray(p?.detallesPreFactura) ? p.detallesPreFactura : [];
  if (!p || !lineas.length) return json({ ok: false, error: `No se encontró la prefactura ${codprefactura} en Info Plus.` }, 404);

  const loc = String(p.codlocalidad ?? "");
  const errores: string[] = [];
  const avisos: string[] = [];
  if (!TIENDAS[loc]) return json({ ok: false, error: `La prefactura ${codprefactura} es de otra tienda. Por ahora solo se factura Navarrete.` }, 422);
  if (p.credito) errores.push("Es una venta a crédito. En esta etapa solo se factura de contado.");

  // Costo y nombre de cada artículo (catálogo sincronizado de Info Plus).
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const cods = [...new Set(lineas.map((l) => String(l.codarticulo)))];
  const { data: arts } = await sb.from("infoplus_articulos").select("codigo, descripcion, costo").in("codigo", cods);
  const artMap = new Map((arts || []).map((a: any) => [String(a.codigo), a]));

  // ¿Lleva IMEI? Si Info Plus tiene series del artículo: en compras sincronizadas o en listaserie de cualquier almacén.
  // Y las series que hay HOY en el almacén de la tienda (listaserie con codalmacen y codarticulo; Dagoberto, 22-oct-2026).
  const BASE = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), CLAVE = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  const listaserie = async (alm: string, c: string): Promise<any[] | null> => {
    try {
      const rr = await fetch(`https://apicliente.infoplusplatinum.com/api/ListaArticulos?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}&tipo=listaserie&codalmacen=${alm}&codarticulo=${encodeURIComponent(c)}`);
      const jj = JSON.parse(await rr.text()); return Array.isArray(jj?.data) ? jj.data : [];
    } catch (_e) { return null; }
  };
  const nombreTienda = (TIENDAS[loc] || "").toUpperCase();
  const conSerie = new Set<string>();
  const enTienda: Record<string, Set<string>> = {};
  for (const c of cods) {
    const { count } = await sb.from("infoplus_seriales").select("imei", { count: "exact", head: true }).eq("codproducto", c);
    const aqui = await listaserie(loc, c);
    if (aqui === null) { errores.push(`No se pudo comprobar en Info Plus si el artículo ${c} lleva IMEI. Intente de nuevo.`); continue; }
    enTienda[c] = new Set(aqui.filter((x) => String(x?.localidad ?? "").toUpperCase().includes(nombreTienda)).map((x) => String(x?.serie ?? "").replace(/\D/g, "")).filter(Boolean));
    let serial = (count || 0) > 0 || aqui.length > 0;
    if (!serial) {
      for (const alm of ["1", "3", "4", "5", "6", "7"]) {
        if (alm === loc) continue;
        const otra = await listaserie(alm, c);
        if (otra && otra.some((x) => String(x?.serie ?? "").trim())) { serial = true; break; }
      }
    }
    if (serial) conSerie.add(c);
  }

  // IMEI: cada uno tiene que estar HOY en el almacén de la tienda, como serie de un artículo con IMEI de esta prefactura.
  const necesarios: Record<string, number> = {};
  for (const l of lineas) if (conSerie.has(String(l.codarticulo))) necesarios[String(l.codarticulo)] = (necesarios[String(l.codarticulo)] || 0) + Number(l.cantidad || 0);
  const asignados: Record<string, string[]> = {};
  for (const imei of imeis) {
    const cod = Object.keys(necesarios).find((c) => enTienda[c]?.has(imei));
    if (!cod) { errores.push(`El IMEI ${imei} no está en ${TIENDAS[loc] || "esta tienda"} como uno de los equipos de esta prefactura (puede estar vendido, en otra tienda o ser de otro modelo).`); continue; }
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
  if (Math.abs(suma - total) > 0.5) errores.push(`La suma de las líneas (${suma}) no es igual al total de la prefactura (${total}). Revise la prefactura en Info Plus.`);
  // Cuentas de banco de Info Plus (para elegir a cuál entró la transferencia). El número completo se queda aquí.
  let cuentas: { id: string; banco: string; cuenta: string; etiqueta: string }[] = [];
  try {
    const rc = await fetch(`https://apicliente.infoplusplatinum.com/api/cuentabanco?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}`);
    const jc = JSON.parse(await rc.text()); const dc: any[] = Array.isArray(jc) ? jc : (jc?.data || jc?.Data || []);
    cuentas = dc.filter((x) => String(x?.Moneda || "DOP") === "DOP" && x?.Cuenta).map((x) => {
      const num = String(x.Cuenta).replace(/\s/g, ""), fin = num.slice(-4), b = String(x.Banco || "").trim();
      const corto = /POPULAR/i.test(b) ? "Popular" : /RESERVAS/i.test(b) ? "Banreservas" : /BHD/i.test(b) ? "BHD" : /AHORRO/i.test(b) ? "Ahorros" : b;
      return { id: fin, banco: b, cuenta: num, etiqueta: `${corto} ···${fin}` };
    });
    // Si dos cuentas terminan igual, se les agrega un número para que nunca se confundan.
    cuentas.forEach((c, k) => { if (cuentas.filter((o) => o.id.slice(0, 4) === c.id.slice(0, 4)).length > 1) c.id = `${c.id.slice(0, 4)}-${k + 1}`; });
  } catch (_e) { /* sin lista: no se podrá validar la transferencia */ }

  // Pagos: si no llegan, todo en la forma elegida (efectivo por defecto).
  const pagos = (pagosIn || [{ forma, monto: total }]).map((x: any) => ({
    forma: String(x?.forma ?? ""), monto: r2(Number(x?.monto || 0)),
    cuenta: String(x?.cuenta ?? "").replace(/[^\d-]/g, "").slice(0, 8), referencia: String(x?.referencia ?? "").trim().slice(0, 40), detalle: String(x?.detalle ?? "").trim().slice(0, 80),
  }));
  const pagosVista: any[] = [];
  for (const [i, x] of pagos.entries()) {
    const n = i + 1;
    if (!FORMAS[x.forma]) { errores.push(`Pago ${n}: forma de pago no permitida.`); continue; }
    if (!(x.monto > 0)) { errores.push(`Pago ${n} (${NOMBRE_FORMA[x.forma]}): falta el monto.`); continue; }
    let cta: any = null;
    if (x.forma === "transferencia") {
      cta = cuentas.find((c) => c.id === x.cuenta) || null;
      if (!cuentas.length) errores.push("No se pudo leer la lista de cuentas de banco de Info Plus. Intente de nuevo.");
      else if (!cta) errores.push(`Pago ${n}: elija a qué banco entró la transferencia.`);
      if (x.referencia.replace(/\W/g, "").length < 4) errores.push(`Pago ${n}: escriba el número de referencia de la transferencia.`);
    }
    if (x.forma === "equipo" && x.detalle.length < 3) errores.push(`Pago ${n}: describa el equipo recibido (modelo o IMEI).`);
    pagosVista.push({ forma: x.forma, nombre: NOMBRE_FORMA[x.forma], monto: x.monto, cuenta: cta ? cta.id : "", banco: cta ? cta.etiqueta : "", referencia: x.referencia, detalle: x.detalle, _cta: cta });
  }
  const pagado = r2(pagosVista.reduce((s2, x) => s2 + x.monto, 0));
  const diferencia = r2(total - pagado);
  if (Math.abs(diferencia) > 0.009) errores.push(diferencia > 0 ? `Faltan ${diferencia.toFixed(2)} por cobrar.` : `Los pagos pasan del total por ${(-diferencia).toFixed(2)}.`);
  const transf = pagosVista.filter((x) => x.forma === "transferencia" && x._cta);
  if (transf.length > 2) errores.push("Info Plus acepta hasta 2 transferencias por factura.");
  const sumaCod = (c: number) => r2(pagosVista.filter((x) => FORMAS[x.forma] === c).reduce((s2, x) => s2 + x.monto, 0));
  const notas = pagosVista.map((x) => x.forma === "transferencia" ? `Transf. ${x.banco} ref ${x.referencia}` : x.forma === "equipo" ? `Equipo: ${x.detalle}` : "").filter(Boolean).join(" · ");
  const { fecha, hora } = hoyRD();
  const factura = {
    codcliente: String(p.codcliente ?? "1"), nombre: String(p.nombre ?? "CONTADO"),
    codempleado: null, codempleado2: String(p.codempleado ?? ""), codempleado3: null,
    codlocalidad: Number(loc), codnivelprecio: Number(p.codnivelprecio || 1), codprefactura: codprefactura,
    total, descuento: Number(p.descuento || 0), descuentototal: Number(p.descuentototal || 0), impuesto: 0, impuestoley: 0, impuestoIncluido: true, noitbi: false,
    credito: false, contraentrega: false, cobrada: false, efectivo: sumaCod(1), abono: 0, montodevuelto: 0,
    banco: transf[0] ? transf[0]._cta.banco : null, cuenta: transf[0] ? transf[0]._cta.cuenta : null, autorizacion: transf[0] ? transf[0].referencia : null,
    monto: transf[0] ? transf[0].monto : 0, banco2: transf[1] ? transf[1]._cta.banco : null, monto2: transf[1] ? transf[1].monto : 0,
    comentario: ("Facturado desde el taller" + (notas ? " · " + notas : "")).slice(0, 250), codmonedas: "1", tasacambio: "1", fecha, hora,
    detallesFactura: detalles,
    formasPago: ORDEN_FORMAS.map((c) => ({ codformadepago: c, monto: sumaCod(c) })),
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
    aviso_fijo: "Antes de facturar, confirme que esta prefactura no se facturó ya en Info Plus. El sistema todavía no lo puede comprobar.",
    resumen: { codprefactura, tienda: TIENDAS[loc] || loc, vendedor: String(p.codempleado ?? ""), vendedor_nombre: vendedorNombre, cliente_nombre: String(p.nombre ?? ""), tipo_venta: nivel === 2 ? "Por mayor" : "Cliente final", nivel, cliente: String(p.codcliente ?? "1"), lineas: detalles.length, total, fecha_prefactura: p.fecha, pagado, diferencia },
    pagos: pagosVista.map(({ _cta, ...x }) => x),
    cuentas: cuentas.map((c) => ({ id: c.id, etiqueta: c.etiqueta })),
    lineas: detalles.map((d) => ({ codarticulo: d.codarticulo, descripcion: d.descripcion, cantidad: d.cantidad, precio: d.precio, serial: d.serial })),
    imeis: factura.seriales,
    // La factura completa (con costos) se queda en el servidor; el navegador solo ve lo de arriba.
  });
});
