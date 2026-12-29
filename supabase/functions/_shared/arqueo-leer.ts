// 28-dic-2026 · Lecturas de Info Plus para el arqueo del día. SOLO LECTURA. Si algo no se pudo leer, lanza: nunca devuelve de menos.
import { API } from "./infoplus-movil.ts";
<<<<<<< HEAD
import { lectorConsulta, sumarDias } from "./prefactura-estado.ts";
import { lectorFactura } from "./factura-respuesta.ts";
=======
import { lectorConsulta, lectorFactura, sumarDias } from "./infoplus-leer.ts";
>>>>>>> origin/main
const SIGUIENTES = 12, MAX = 400;
const enTandas = async <T, R>(l: T[], f: (x: T) => Promise<R>, k = 20) => { const r: R[] = []; for (let i = 0; i < l.length; i += k) r.push(...await Promise.all(l.slice(i, i + k).map(f))); return r; };

// Facturas de esa tienda y día, una por una y en vivo. A la lista de la consulta se le agregan los números que siguen y los huecos
// del día, por si la consulta va atrasada. Las anuladas no existen para Info Plus y salen null.
export async function facturasDelDia(base: string, clave: string, tk: string, fecha: string, loc: string): Promise<any[]> {
  const filas = await lectorConsulta(base, clave)("factura", sumarDias(fecha, -4), sumarDias(fecha, 1)), cods = new Set<string>();
  const doc = (x: any) => /^(C[OR])(\d+)$/.exec(String(x?.FacturaID ?? "").trim());
  if (!filas.some(doc)) throw new Error("sin facturas para comparar");
  for (const pre of ["CO", "CR"]) {
    const todas = filas.map((x) => ({ m: doc(x), f: String(x.FechaFactura ?? "").slice(0, 10), l: String(x.codlocalidad) })).filter((x) => x.m?.[1] === pre);
    if (!todas.length) continue;
    const largo = todas[0].m![2].length, num = (x: any) => Number(x.m[2]), cod = (k: number) => pre + String(k).padStart(largo, "0");
    todas.filter((x) => x.f === fecha && x.l === loc).forEach((x) => cods.add(x.m![0]));
    const max = Math.max(...todas.map(num)), hay = new Set(todas.map(num)), dia = todas.filter((x) => x.f === fecha).map(num);
    for (let i = 1; i <= SIGUIENTES; i++) cods.add(cod(max + i));
    // Las de fecha atrasada tienen números de otro día: los huecos se miran solo entre los del medio, no de punta a punta.
    const ord = dia.sort((a, b) => a - b), ini = ord[Math.floor(ord.length * 0.1)] || 0, fin = ord[Math.ceil(ord.length * 0.9) - 1] || 0;
    for (let k = ini; k <= fin && fin - ini < 1000; k++) if (!hay.has(k)) cods.add(cod(k));
  }
  if (cods.size > MAX) throw new Error("demasiadas facturas");
  const leer = lectorFactura(API, tk), uno = (c: string) => leer(c).catch(() => leer(c));
  return (await enTandas([...cods], uno)).filter(Boolean);
}
export const cobrosDelDia = async (base: string, clave: string, fecha: string): Promise<any[]> => {
  // Se piden días de más: un rango vacío no dice si no hubo cobros o si falló la lectura.
  const r = await fetch(`https://apicliente.infoplusplatinum.com/api/ingreso?basedatos=${encodeURIComponent(base)}&clave=${encodeURIComponent(clave)}&fechainicial=${sumarDias(fecha, -10)}&fechafinal=${sumarDias(fecha, 1)}`, { signal: AbortSignal.timeout(20000) });
  const j: any = await r.json(); if (!r.ok || (j?.status && j.status !== 200) || !Array.isArray(j?.data) || !j.data.length) throw new Error("no se leyeron los cobros"); return j.data;
};
export const listaArqueos = async (tk: string): Promise<any[]> => {
  const r = await fetch(API + "Arqueo?listar=true", { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(15000) }), j: any = await r.json();
  if (!r.ok || !Array.isArray(j?.Data) || !j.Data.length) throw new Error("no se leyó la lista de arqueos"); return j.Data;
};
