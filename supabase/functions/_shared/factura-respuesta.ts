// 24-dic-2026 · Qué contestó Info Plus al crear la factura, y buscar el número (su API no lo devuelve). SOLO LECTURA.
// Respuestas reales: 122424 → {Data:null, Status:200, "Se ha creado correctamente"}; 122422 y 122423 → HTTP 200 con
// {Data:null, Status:400, "syntax error…"} y sin factura creada. Se decide por `Status`, nunca por el texto.
// Sin imports de red: las lecturas llegan de afuera y se prueban en scripts/pruebas/facturar-servidor.mjs.
import { candidatas, type Mia } from "./factura-buscar.ts";
import { sumarDias } from "./prefactura-estado.ts";
export type Tipo = "creada" | "rechazo" | "duda";
export function leerRespuesta(http: number, j: any): { tipo: Tipo; codfactura: string; ncf: string } {
  const d = Array.isArray(j?.Data) ? j.Data[0] : j?.Data, s = Number(j?.Status ?? 0);
  const codfactura = String(d?.codfactura ?? d?.CodFactura ?? "").trim(), ncf = String(d?.ncf ?? d?.NCF ?? "").trim();
  const bien = http >= 200 && http < 300;
  if (bien && codfactura && (!s || s < 300)) return { tipo: "creada", codfactura, ncf };
  if (bien && s >= 200 && s < 300) return { tipo: "creada", codfactura: "", ncf: "" };
  if (bien && s >= 400 && s < 500) return { tipo: "rechazo", codfactura: "", ncf: "" };
  return { tipo: "duda", codfactura: "", ncf: "" };
}
export const creadaSinNumero = (respuesta: any) => leerRespuesta(200, respuesta).tipo === "creada";

// Huella: hora con segundos y comentario, tal como los mandamos (la CO00101585 los devolvió iguales), más tienda, día y total.
export type Huella = { fecha: string; hora: string; comentario: string; total: number };
export type LeerFactura = (cod: string) => Promise<any | null>;   // null = no existe; si no se pudo leer, lanza
const limpio = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
export const esMia = (f: any, m: Mia, h: Huella) => !!f && String(f.codlocalidad) === m.loc && String(f.fecha ?? "").slice(0, 10) === h.fecha
  && String(f.hora ?? "").slice(0, 8) === h.hora && limpio(f.comentario) === limpio(h.comentario) && Math.abs(Number(f.total) - h.total) < 0.01;

// Mira las ventas iguales del día y los números que siguen al último: así también la encuentra si la consulta va atrasada
// o si quedó una cabecera sin líneas. Un solo resultado o nada; si algo no se pudo leer, lanza.
const SIGUIENTES = 8;
export async function buscarNumero(leer: (ruta: "factura", fi: string, ff: string) => Promise<any[]>, factura: LeerFactura, m: Mia, h: Huella): Promise<{ codfactura: string; ncf: string } | null> {
  const filas = await leer("factura", sumarDias(h.fecha, -4), sumarDias(h.fecha, 1));
  const nums = filas.map((x) => /^CO(\d+)$/i.exec(String(x?.FacturaID ?? "").trim())?.[1]).filter(Boolean) as string[];
  if (!nums.length) throw new Error("sin facturas para comparar");
  const max = nums.reduce((a, b) => (Number(b) > Number(a) ? b : a));
  const cods = new Set(candidatas(filas, m, new Set()).map((x) => x.factura).slice(-20));
  for (let i = 1; i <= SIGUIENTES; i++) cods.add("CO" + String(Number(max) + i).padStart(max.length, "0"));
  const mias = (await Promise.all([...cods].map(factura))).filter((f) => esMia(f, m, h));
  if (mias.length > 1) throw new Error("más de una igual");
  return mias.length ? { codfactura: String(mias[0].codfactura).trim(), ncf: String(mias[0].ncf ?? "").trim() } : null;
}
export const lectorFactura = (api: string, tk: string): LeerFactura => async (cod) => {
  const r = await fetch(`${api}Factura?codfactura=${encodeURIComponent(cod)}&obtenerfactura=true`, { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(10000) });
  const j: any = await r.json();
  const f = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  if (r.ok && f?.codfactura) return f;
  // La que no existe contesta HTTP 200 con {Status:400, "Factura no válida", Data:[]} (leído el 24-dic-2026). Otra cosa es una falla.
  if (r.ok && Array.isArray(j?.Data) && !j.Data.length && /factura no v[aá]lida/i.test(String(j?.Message ?? ""))) return null;
  throw new Error("Info Plus no devolvió la factura");
};
