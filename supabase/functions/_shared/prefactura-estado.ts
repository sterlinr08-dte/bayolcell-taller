// 23-dic-2026 · ¿Esta prefactura ya se facturó? (dueño: «sí se puede bloquear»). SOLO LECTURA de Info Plus.
// Fuente: API de consulta, ruta Prefactura (CantidadOrden / CantidadFacturada por línea). Probado el 23-dic-2026:
//   122310 y 122381 (facturadas) → facturada = pedida · 121132 (pendiente) → 0 · 122311 (facturada con otro precio,
//   nivel y un regalo) → 0. Por eso un 0 NO prueba que esté pendiente: se busca además una venta parecida.
// Si Info Plus no contesta o la prefactura no aparece → «sin_comprobar». Nunca se da por pendiente sin leerla.
// Este archivo no importa nada: se prueba solo (scripts/pruebas/facturar-servidor.mjs).
export type Revision = { estado: "libre" | "facturada" | "parcial" | "parecida" | "sin_comprobar"; factura?: string; fecha?: string };
type Leer = (ruta: "Prefactura" | "factura", fi: string, ff: string) => Promise<any[]>;
const N = (v: unknown) => Number(v) || 0;
const dia = (f: unknown) => String(f ?? "").slice(0, 10);
export const sumarDias = (f: string, n: number) => new Date(Date.parse(f + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

export function estadoPorCantidad(filas: any[], cod: string): "nada" | "parcial" | "facturada" | "no_aparece" {
  const mias = filas.filter((x) => String(x?.CodigoPedido ?? "").trim() === cod);
  // Sin los campos esperados no se adivina (Info Plus pudo cambiar la respuesta).
  if (!mias.length || mias.some((x) => x.CantidadFacturada == null || x.CantidadOrden == null)) return "no_aparece";
  if (mias.every((x) => N(x.CantidadFacturada) <= 0)) return "nada";
  return mias.every((x) => N(x.CantidadFacturada) >= N(x.CantidadOrden)) ? "facturada" : "parcial";
}

// Venta de la misma tienda y vendedor, desde el día de la prefactura, con todos sus artículos cobrados y un monto parecido
// (±20 %: el precio puede cambiar al facturar, como en la 122311). Medido con las ventas de diciembre de Navarrete: solo por
// artículo avisaba en 55 % de las ventas; así, en 24 % (mismo día o el siguiente). Un equipo con IMEI vendido ya lo frena la serie.
export type Buscada = { loc: string; vendedor: string; desde: string; lineas: { codarticulo: unknown; precio: unknown; cantidad: unknown }[] };
type Venta = { fecha: string; vendedor: string; lineas: Buscada["lineas"] };
function ventas(facturas: any[], loc: string): Map<string, Venta> {
  const g = new Map<string, Venta>();
  for (const x of facturas) {
    const id = String(x?.FacturaID ?? "").trim();
    if (!id || /^(CN|DSV)/i.test(id) || String(x.codlocalidad) !== loc) continue;
    if (!g.has(id)) g.set(id, { fecha: dia(x.FechaFactura), vendedor: String(x.codempleado ?? ""), lineas: [] });
    g.get(id)!.lineas.push({ codarticulo: x.ProductoID, precio: x.PrecioVenta, cantidad: x.CantidadProducto });
  }
  return g;
}
export function ventasParecidas(facturas: any[], b: Buscada): { factura: string; fecha: string }[] {
  const cobradas = b.lineas.filter((l) => N(l.precio) > 0), articulos = [...new Set(cobradas.map((l) => String(l.codarticulo)))];
  const total = cobradas.reduce((s, l) => s + N(l.precio) * N(l.cantidad), 0);
  if (!articulos.length) return [];
  return [...ventas(facturas, b.loc)].filter(([, v]) => {
    if (v.fecha < b.desde || (b.vendedor && v.vendedor !== b.vendedor)) return false;
    const suyas = v.lineas.filter((l) => articulos.includes(String(l.codarticulo))), monto = suyas.reduce((s, l) => s + N(l.precio) * N(l.cantidad), 0);
    return articulos.every((a) => suyas.some((l) => String(l.codarticulo) === a)) && monto >= total * 0.8 && monto <= total * 1.2;
  }).map(([factura, v]) => ({ factura, fecha: v.fecha }));
}

// 24-dic-2026 · Cruce prefactura → factura (dueño: «usa ese cruce de información»). Info Plus Web muestra el número, la API no.
// Igual = misma tienda y vendedor, y las mismas líneas (artículo, cantidad y precio). Medido del 15 al 24-dic en Navarrete:
// 122421 → CO00101581, como en Info Plus Web. Sirve para dos cosas:
//   1) decir qué factura es una prefactura ya facturada, solo si hay una única igual;
//   2) no avisar por una venta parecida que ya es de otra prefactura (122418 avisaba por la CO00101575, que es de la 122404).
export type Detalle = (cod: string) => Promise<{ vendedor: string; lineas: Buscada["lineas"] } | null>;
const firma = (l: Buscada["lineas"], conArt = true) => l.map((x) => `${conArt ? String(x.codarticulo) : ""}x${N(x.cantidad)}a${N(x.precio).toFixed(2)}`).sort().join("|");
export function facturasIguales(facturas: any[], loc: string, vendedor: string, lineas: Buscada["lineas"]): string[] {
  const f = firma(lineas); return [...ventas(facturas, loc)].filter(([, v]) => v.vendedor === vendedor && firma(v.lineas) === f).map(([id]) => id);
}
// Días de más que se leen: las facturas, bastante antes que las prefacturas. Así ninguna prefactura cuenta sin su factura.
export const ANTES_PRE = 3, ANTES_FAC = 13;

// La primera venta parecida que no es ya de otra prefactura. Una factura solo se descarta si hay tantas prefacturas facturadas
// iguales como facturas iguales; si falta algún dato, el aviso se queda.
export async function parecidaSinDueno(facturas: any[], pre: any[], b: Buscada, detalle: Detalle): Promise<{ factura: string; fecha: string } | null> {
  const todas = ventas(facturas, b.loc), hechas = new Map<string, Buscada["lineas"]>();
  for (const x of pre) if (String(x?.CodigoLocalidad) === b.loc) { const c = String(x.CodigoPedido ?? "").trim(); hechas.set(c, [...(hechas.get(c) || []), { codarticulo: "", cantidad: x.CantidadOrden, precio: x.PrecioVenta }]); }
  for (const p of ventasParecidas(facturas, b)) {
    const v = todas.get(p.factura)!, iguales = facturasIguales(facturas, b.loc, v.vendedor, v.lineas).length, montos = firma(v.lineas, false);
    // La API de consulta no trae el artículo: primero por cantidades y precios, y solo de esas se pide el detalle.
    const posibles = [...hechas].filter(([c, l]) => firma(l, false) === montos && estadoPorCantidad(pre, c) === "facturada").map(([c]) => c);
    if (posibles.length < iguales || posibles.length > 12) return p;
    const d = await Promise.all(posibles.map((c) => detalle(c).catch(() => null)));
    if (d.filter((x) => x && x.vendedor === v.vendedor && firma(x.lineas) === firma(v.lineas)).length < iguales) return p;
  }
  return null;
}

export async function revisarPrefactura(p: { cod: string; loc: string; fecha: string; vendedor: string; lineas: Buscada["lineas"] }, hoy: string, leer: Leer, detalle: Detalle = async () => null): Promise<Revision> {
  const desde = dia(p.fecha);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde)) return { estado: "sin_comprobar" };
  try {
    // El bloqueo se decide con la lectura corta. La larga (cruce) solo ayuda: si falla, queda el resultado de siempre.
    const [pre, fac] = await Promise.all([leer("Prefactura", desde, sumarDias(desde, 1)), leer("factura", desde, hoy)]);
    const facLarga = () => leer("factura", sumarDias(desde, -ANTES_FAC), hoy);
    const e = estadoPorCantidad(pre, p.cod);
    if (e === "facturada") { const f = facturasIguales(await facLarga().catch(() => []), p.loc, p.vendedor, p.lineas); return f.length === 1 ? { estado: e, factura: f[0] } : { estado: e }; }
    if (e === "parcial") return { estado: e };
    if (e === "no_aparece") return { estado: "sin_comprobar" };
    const b = { loc: p.loc, vendedor: p.vendedor, desde, lineas: p.lineas }, [primera] = ventasParecidas(fac, b);
    if (!primera) return { estado: "libre" };
    const v = await Promise.all([facLarga(), leer("Prefactura", sumarDias(desde, -ANTES_PRE), hoy)]).then(([f, q]) => parecidaSinDueno(f, q, b, detalle)).catch(() => primera);
    return v ? { estado: "parecida", ...v } : { estado: "libre" };
  } catch (_e) { return { estado: "sin_comprobar" }; }
}

// Números de las prefacturas de una tienda sin nada facturado, de la más nueva a la más vieja.
export function sinFacturar(filas: any[], loc: string): string[] {
  const cods = [...new Set(filas.filter((x) => String(x?.CodigoLocalidad) === loc).map((x) => String(x?.CodigoPedido ?? "").trim()).filter((c) => /^\d+$/.test(c)))];
  return cods.filter((c) => estadoPorCantidad(filas, c) === "nada").sort((a, b) => Number(b) - Number(a));
}

export function lectorConsulta(base: string, clave: string): Leer {
  return async (ruta, fi, ff) => {
    const r = await fetch(`https://apicliente.infoplusplatinum.com/api/${ruta}?basedatos=${encodeURIComponent(base)}&clave=${encodeURIComponent(clave)}&fechainicial=${fi}&fechafinal=${ff}`, { signal: AbortSignal.timeout(20000) });
    const j: any = await r.json();
    // Info Plus contesta 200 con «Input string was not…» cuando falla: solo vale una lista de datos.
    if (!r.ok || !Array.isArray(j?.data) || (j.status && j.status !== 200)) throw new Error("Info Plus no devolvió datos");
    return j.data;
  };
}
