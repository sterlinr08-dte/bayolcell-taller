// 24-dic-2026 · Buscar en Info Plus una factura del taller que quedó en duda. Función pura, sin imports: se prueba en
// scripts/pruebas/facturar-servidor.mjs. Igual = misma tienda y día, los mismos artículos y cantidades, y el mismo total.
// Puede haber dos ventas iguales el mismo día: por eso una persona confirma el número; aquí nunca se decide solo.
const N = (v: unknown) => Number(v) || 0, dia = (f: unknown) => String(f ?? "").slice(0, 10);
export type Mia = { loc: string; fecha: string; totales: number[]; lineas: { codarticulo: unknown; cantidad: unknown }[] };
export function candidatas(facturas: any[], m: Mia, usadas: Set<string>): { factura: string; fecha: string; total: number }[] {
  const firma = (l: Map<string, number>) => [...l].map(([a, c]) => a + "x" + c).sort().join("|"), suma = (g: Map<string, number>, a: string, c: number) => g.set(a, (g.get(a) || 0) + c);
  const pide = new Map<string, number>(); for (const l of m.lineas) suma(pide, String(l.codarticulo), N(l.cantidad));
  const g = new Map<string, { arts: Map<string, number>; total: number }>();
  for (const x of facturas) {
    const id = String(x?.FacturaID ?? "").trim();
    if (!/^CO\d+$/i.test(id) || usadas.has(id) || String(x.codlocalidad) !== m.loc || dia(x.FechaFactura) !== m.fecha) continue;
    if (!g.has(id)) g.set(id, { arts: new Map(), total: 0 });
    const v = g.get(id)!; suma(v.arts, String(x.ProductoID), N(x.CantidadProducto)); v.total += N(x.PrecioVenta) * N(x.CantidadProducto);
  }
  const meta = firma(pide);
  return [...g].filter(([, v]) => firma(v.arts) === meta && m.totales.some((t) => Math.abs(t - v.total) < 0.01)).map(([factura, v]) => ({ factura, fecha: m.fecha, total: Math.round(v.total * 100) / 100 }));
}
