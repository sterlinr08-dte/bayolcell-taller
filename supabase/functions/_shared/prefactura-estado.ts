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
export function ventaParecida(facturas: any[], b: Buscada): { factura: string; fecha: string } | null {
  const cobradas = b.lineas.filter((l) => N(l.precio) > 0), articulos = [...new Set(cobradas.map((l) => String(l.codarticulo)))];
  const total = cobradas.reduce((s, l) => s + N(l.precio) * N(l.cantidad), 0), { loc, desde } = b;
  if (!articulos.length) return null;
  const g = new Map<string, { fecha: string; arts: Set<string>; monto: number }>();
  for (const x of facturas) {
    const id = String(x?.FacturaID ?? "");
    if (!id || /^(CN|DSV)/i.test(id) || String(x.codlocalidad) !== loc || dia(x.FechaFactura) < desde || (b.vendedor && String(x.codempleado ?? "") !== b.vendedor)) continue;
    if (!g.has(id)) g.set(id, { fecha: dia(x.FechaFactura), arts: new Set(), monto: 0 });
    const v = g.get(id)!; v.arts.add(String(x.ProductoID));
    if (articulos.includes(String(x.ProductoID))) v.monto += N(x.PrecioVenta) * N(x.CantidadProducto);
  }
  for (const [factura, v] of g) if (articulos.every((a) => v.arts.has(a)) && v.monto >= total * 0.8 && v.monto <= total * 1.2) return { factura, fecha: v.fecha };
  return null;
}

export async function revisarPrefactura(p: { cod: string; loc: string; fecha: string; vendedor: string; lineas: Buscada["lineas"] }, hoy: string, leer: Leer): Promise<Revision> {
  const desde = dia(p.fecha);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde)) return { estado: "sin_comprobar" };
  try {
    const [pre, fac] = await Promise.all([leer("Prefactura", desde, sumarDias(desde, 1)), leer("factura", desde, hoy)]);
    const e = estadoPorCantidad(pre, p.cod);
    if (e === "facturada" || e === "parcial") return { estado: e };
    if (e === "no_aparece") return { estado: "sin_comprobar" };
    const v = ventaParecida(fac, { loc: p.loc, vendedor: p.vendedor, desde, lineas: p.lineas });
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
