// 01-ene-2027 · Copia nocturna de los cobros (api/ingreso). Funciones puras: se prueban en scripts/pruebas/cobros-copia.mjs.
import { repartirCobros } from "./cobros-reparto.ts";
const esFecha = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z")) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;
export const hoyRD = (d = new Date()) => new Date(d.getTime() - 4 * 36e5).toISOString().slice(0, 10);
export function rangoCobros(body: any, hoy: string): { desde: string; hasta: string } {
  const hasta = body?.hasta ?? hoy, dias = Math.min(93, Math.max(1, Math.trunc(Number(body?.dias)) || 40));
  if (!esFecha(hasta)) throw new Error("Fechas no válidas");
  const desde = body?.desde ?? new Date(Date.parse(hasta + "T00:00:00Z") - dias * 864e5).toISOString().slice(0, 10);
  if (!esFecha(desde) || desde > hasta || hasta > hoy || (Date.parse(hasta) - Date.parse(desde)) / 864e5 > 93) throw new Error("Fechas no válidas");
  return { desde, hasta };
}
// Info Plus contesta 200 con un texto cuando falla: solo vale una lista. Así una falla nunca parece «no hubo cobros».
export function listaCobros(ok: boolean, j: any): any[] {
  if (!ok || !Array.isArray(j?.data) || (j.status && j.status !== 200)) throw new Error("Info Plus no devolvió los cobros");
  return j.data;
}
// Igual que infoplus-ingresos (fecha = FechaDocumento, cada recibo una vez). Sin nombre del cliente. La vendedora se busca al leer.
export const filasCobros = (data: any[], desde: string, hasta: string) =>
  repartirCobros(data.filter((x) => { const f = String(x?.FechaDocumento ?? "").slice(0, 10); return f >= desde && f <= hasta; }), {})
    .map(({ cliente: _c, ...r }) => r);
