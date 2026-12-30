// 28-dic-2026 · Info Plus repite el recibo completo en cada factura que paga. Aquí cada recibo cuenta una vez, repartido por factura,
// y cada parte va a la vendedora de esa factura. Función pura: se prueba en scripts/pruebas/cobros-reparto.mjs.
const n = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100, t = (v: unknown) => String(v ?? "").trim();
export type Cobro = { recibo: string; factura: string; fecha: string; vendedora: string; cobradora: string; cliente: string; modo: string; monto: number; moneda: string };
export const documentosDe = (filas: any[]): string[] => [...new Set(filas.flatMap((x) => (Array.isArray(x?.documentos) ? x.documentos : []).map((d: any) => t(d?.Documento))).filter(Boolean))];
// `vende`: factura → código de la vendedora. Lo que no se sabe de quién es sale con vendedora "" y no se le suma a nadie.
export function repartirCobros(filas: any[], vende: Record<string, string>): Cobro[] {
  const g = new Map<string, any[]>(); filas.forEach((x, i) => { const k = t(x?.RecordID) || "sin-" + i; g.set(k, [...(g.get(k) || []), x]); });
  const sale: Cobro[] = [];
  for (const [id, fs] of g) {
    const x = fs[0], total = n(x.Monto), unicas = [...new Set(fs.map((f) => t(f.CodigoVendedor)))], sola = unicas.length === 1 ? unicas[0] : "";
    const base = { recibo: id.startsWith("sin-") ? "" : id, fecha: t(x.FechaDocumento).slice(0, 10), cobradora: t(x.CodigoCobrador), cliente: t(x.NombreCliente), modo: t(x.ModoPago), moneda: t(x.NombreMoneda) };
    const docs = (Array.isArray(x.documentos) ? x.documentos : []).map((d: any) => ({ factura: t(d?.Documento), monto: n(d?.Monto) })).filter((d: any) => d.monto);
    for (const d of docs) sale.push({ ...base, factura: d.factura, vendedora: vende[d.factura] || sola, monto: d.monto });
    // Si las partes no suman el recibo, la diferencia no se pierde ni se inventa de quién es.
    const falta = n(total - docs.reduce((s: number, d: any) => s + d.monto, 0));
    if (Math.abs(falta) > 0.009) sale.push({ ...base, factura: "", vendedora: sola, monto: falta });
  }
  return sale;
}
