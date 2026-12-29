// 28-dic-2026 · Totales del día y arqueo que se manda a Info Plus. Sin red: se prueba en scripts/pruebas/arqueo-enviar-servidor.mjs.
// Dagoberto: Info Plus solo calcula el sobrante; lo demás va calculado. Regla comprobada con 25 arqueos reales.
// Todo lo que no se ha visto en un arqueo real (tarjeta, cheque, otra moneda, un cobro sin tienda) frena el envío: no se adivina.
export const PREFIJO: Record<string, string> = { "1": "AR", "4": "MA", "7": "AN" };
// «4» = toda la tienda. «4-dueno» = solo la cuenta del dueño, para la primera prueba.
export const tiendasConEnvio = (v: string | undefined, dueno = false) => String(v || "").split(",").map((x) => x.trim()).map((x) => dueno ? x.replace(/-dueno$/, "") : x).filter((x) => PREFIJO[x]);
// Lo que Info Plus guardó contra lo que se mandó. Los campos vacíos cuentan como 0.
export function distintos(mandado: Record<string, any>, leido: any): string[] {
  const bil = (l: any) => (Array.isArray(l) ? l : []).filter((x: any) => Number(x.cantidad)).map((x: any) => `${Number(x.denominacion)}x${Number(x.cantidad)}`).sort().join();
  return Object.keys(mandado).filter((k) => !["hora", "detallearqueo", "observacion"].includes(k) && (k === "detallearqueo2" ? bil(mandado[k]) !== bil(leido?.[k]) : k.startsWith("fecha") ? String(leido?.[k] || "").slice(0, 10) !== mandado[k]
    : ["codarqueo", "codempleado"].includes(k) ? String(leido?.[k] ?? "").trim() !== String(mandado[k]) : !igual(n(mandado[k]), n(leido?.[k]))));
}
const n = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100, igual = (a: number, b: number) => Math.abs(a - b) < 0.01;
// Quien cobra y no tiene sucursal en su ficha. 697 cobra en Santiago (así cuadró en los 8 arqueos de esa tienda).
const COBRA_EN: Record<string, string> = { "697": "1" };
export type Totales = { contado: number; credito: number; cobros: number; devoluciones: number; transferencia: number; promocion: number; venta: number; esperado: number; facturas: number };
export type Dia = { freno: string } | { freno: ""; t: Totales; foto: { c: string; t: number }[] };

export function totalesDelDia(facturas: any[], ingresos: any[], fecha: string, loc: string, tiendaDe: Record<string, string>): Dia {
  const t = { contado: 0, credito: 0, cobros: 0, devoluciones: 0, transferencia: 0, promocion: 0, venta: 0, esperado: 0, facturas: 0 };
  const foto: { c: string; t: number }[] = [], vistas = new Set<string>();
  for (const f of facturas) {
    const c = String(f?.codfactura || "").trim(), total = n(f?.total);
    if (String(f?.codlocalidad) !== loc || String(f?.fecha || "").slice(0, 10) !== fecha || vistas.has(c)) continue;
    vistas.add(c);
    const cred = f.credito === true || String(f.credito) === "true";
    if (!/^C[OR]\d+$/.test(c) || cred !== c.startsWith("CR") || total < 0 || String(f.codmonedas ?? "1") !== "1") return { freno: `No se pudo leer ${c || "una factura"}.` };
    const p: Record<string, number> = {}; let suma = 0;
    for (const x of Array.isArray(f.formasPago) ? f.formasPago : []) { const m = n(x?.monto); if (m) { p[String(x.codformadepago)] = n((p[String(x.codformadepago)] || 0) + m); suma = n(suma + m); } }
    const notas = n((Array.isArray(f.notasaplicadas) ? f.notasaplicadas : []).reduce((s: number, x: any) => s + n(x?.monto), 0));
    foto.push({ c, t: total }); t.facturas++;
    if (cred) { if (suma || notas) return { freno: `${c} es a crédito y tiene pago.` }; t.credito = n(t.credito + total); continue; }
    if (p["2"] || p["3"]) return { freno: `${c} tiene ${p["3"] ? "tarjeta" : "cheque"}.` };
    if (Object.keys(p).some((k) => !["1", "6", "7", "11"].includes(k)) || !igual(suma, total) || !igual(p["11"] || 0, notas)) return { freno: `El pago de ${c} no está claro.` };
    t.contado = n(t.contado + total); t.venta = n(t.venta + (p["1"] || 0)); t.transferencia = n(t.transferencia + (p["6"] || 0)); t.promocion = n(t.promocion + (p["7"] || 0)); t.devoluciones = n(t.devoluciones + notas);
  }
  // Info Plus repite el recibo una vez por cada factura que paga: cuenta una sola vez.
  const rec = new Map<string, any>();
  for (const x of ingresos) {
    if (String(x?.FechaDocumento || "").slice(0, 10) !== fecha) continue;
    const id = String(x.RecordID || "").trim(), antes = rec.get(id);
    if (!id || (antes && (n(antes.Monto) !== n(x.Monto) || antes.ModoPago !== x.ModoPago))) return { freno: "Un cobro no está claro." };
    rec.set(id, x);
  }
  for (const [id, x] of rec) {
    const cc = String(x.CodigoCobrador ?? "").trim(), donde = tiendaDe[cc] || COBRA_EN[cc] || "", m = n(x.Monto);
    if (!donde) return { freno: `El cobro ${id} no tiene tienda.` };
    if (donde !== loc) continue;
    if (String(x.CodigoTipoTransaccion) !== "1" || String(x.CodigoMoneda ?? "1") !== "1" || m <= 0) return { freno: `El cobro ${id} no está claro.` };
    if (x.ModoPago === "Transferencia") t.transferencia = n(t.transferencia + m); else if (x.ModoPago !== "Efectivo") return { freno: `El cobro ${id} no es en efectivo ni transferencia.` };
    t.cobros = n(t.cobros + m);
  }
  t.esperado = n(t.contado + t.cobros - t.devoluciones - t.transferencia - t.promocion);
  return { freno: "", t, foto: foto.sort((a, b) => a.c.localeCompare(b.c)) };
}

// El número lo pone el taller: el siguiente al mayor de esa tienda.
export function siguienteCodigo(lista: any[], loc: string): string {
  const re = new RegExp("^" + PREFIJO[loc] + "(\\d+)$"), nums = lista.map((x) => Number(re.exec(String(x?.codarqueo || "").trim())?.[1] || 0));
  const m = Math.max(0, ...nums); return m ? PREFIJO[loc] + (m + 1) : "";
}
// Los mismos campos que traen los arqueos hechos en Info Plus. `total` = billetes + transferencias + promoción (igual en los 25).
const DEN = [1, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000];
export function armarArqueo(t: Totales, b: { den: number; cant: number }[], p: { cod: string; fecha: string; hora: string; loc: string; cajera: string; motivo: string }) {
  const contado = n(b.reduce((s, x) => s + x.den * x.cant, 0));
  return { codarqueo: p.cod, fecha: p.fecha, fecha2: p.fecha, hora: p.hora, observacion: p.motivo, codlocalidad: Number(p.loc), codempleado: p.cajera, codmonedas: 1, codmonedap: 1, tasacambio: 1,
    fcon: t.contado, fcre: t.credito, ingreso: t.cobros, dsv: t.devoluciones, permuta: t.devoluciones, transferencia: t.transferencia, promocion: t.promocion, venta: t.venta, tarjeta: 0, totalcheques: 0, desembolso: 0, caja: 0,
    total: n(contado + t.transferencia + t.promocion), detallearqueo: [], detallearqueo2: DEN.map((d) => ({ denominacion: d, cantidad: b.find((x) => x.den === d)?.cant || 0 })) };
}
