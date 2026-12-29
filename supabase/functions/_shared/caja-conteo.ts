// 26-dic-2026 · Conteo de billetes del taller. Solo se guarda aquí; nunca se manda a Info Plus (dueño, 26-dic-2026).
// Funciones puras: se prueban en scripts/pruebas/conteo-servidor.mjs.
export const DENOMINACIONES = [2000, 1000, 500, 200, 100, 50, 25, 10, 5, 1];
const r2 = (n: number) => Math.round(n * 100) / 100;
// null = algo no es válido. El total lo saca el servidor, nunca la pantalla.
export function leerBilletes(b: unknown): { billetes: { den: number; cant: number }[]; total: number } | null {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const billetes: { den: number; cant: number }[] = [];
  for (const [k, v] of Object.entries(b as Record<string, unknown>)) {
    const den = Number(k), cant = Number(v);
    if (!DENOMINACIONES.includes(den) || !Number.isInteger(cant) || cant < 0 || cant > 9999) return null;
    if (cant) billetes.push({ den, cant });
  }
  const total = billetes.reduce((s, x) => s + x.den * x.cant, 0);
  return total > 0 ? { billetes: billetes.sort((a, c) => c.den - a.den), total } : null;
}
export type Comparado = { estado: "sin_arqueo" | "sin_leer" | "varios" | "listo"; codarqueo?: string; esperado?: number; fondo?: number; deposito?: number; contado_info?: number; diferencia?: number };
// `arqs`: los arqueos de Info Plus de esa tienda y día. null = no se pudo leer. Con más de uno no se adivina cuál es.
export function comparar(total: number, arqs: any[] | null): Comparado {
  if (!arqs) return { estado: "sin_leer" };
  if (!arqs.length) return { estado: "sin_arqueo" };
  if (arqs.length > 1) return { estado: "varios" };
  // 28-dic-2026: «venta» de Info Plus no trae los cobros en efectivo, que sí están en la gaveta. Lo esperado sale de todo lo recibido.
  const a = arqs[0], esp = a.efectivo_esperado ?? a.efectivo_sistema;
  return { estado: "listo", codarqueo: a.codarqueo, esperado: esp, fondo: a.fondo, deposito: r2(total - a.fondo), contado_info: a.billetes_total, diferencia: r2(total - esp) };
}
