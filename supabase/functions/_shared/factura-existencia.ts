// 23-dic-2026 · Existencia al facturar (dueño: «1-B», sin existencia no se factura; sin excepción para el administrador).
// Misma regla que Prefactura (_rpStockItem y accesos rápidos): lo que no lleva inventario no se revisa. Comprobado con las
// ventas de diciembre de Navarrete: servicio técnico, envío, recarga y activación son los que se venden sin existencia.
// Este archivo no importa nada: se prueba solo (scripts/pruebas/facturar-servidor.mjs).
const SIN_INVENTARIO = new Set(["1121", "1161", "1186", "1187"]);
export const llevaInventario = (cod: string, descripcion: unknown) => !SIN_INVENTARIO.has(cod) && !/^SERVICIO\b/i.test(String(descripcion ?? "").trim());

// Respuesta de «listaarticulos» de un almacén. null = no se pudo leer (nunca se toma como 0).
// Comprobado en vivo el 23-dic-2026: un artículo en 0 aparece con 0; una lista vacía es que Info Plus no devolvió la existencia.
// Eso no prueba que no haya (pegas 1357 y 1451: 71 y 96 en Info Plus Web). Lo confirma la cajera (dueño, 23-dic-2026).
export function leerExistencia(j: any, cod: string): number | null {
  if (j?.status && j.status !== 200) return null;
  const l = Array.isArray(j) ? j : j?.data ?? j?.Data;
  if (!Array.isArray(l)) return null;
  const x = l.find((a: any) => String(a?.codigo).trim() === cod);
  if (!x) return 0;
  const n = x.cantidad == null || x.cantidad === "" ? NaN : Number(x.cantidad);
  return Number.isFinite(n) ? n : null;
}

export const sinEntrada = (j: any, cod: string) => { const l = Array.isArray(j) ? j : j?.data ?? j?.Data; return Array.isArray(l) && !l.some((a: any) => String(a?.codigo).trim() === cod); };

// Suma lo pedido por artículo (regalos y agregados también gastan existencia) y dice cuáles no alcanzan.
export function sinExistencia(lineas: { codarticulo: unknown; cantidad?: unknown }[], hay: Record<string, number | null>): { cod: string; pide: number; hay: number }[] {
  const pide: Record<string, number> = {};
  for (const l of lineas) { const c = String(l.codarticulo); if (c in hay) pide[c] = (pide[c] || 0) + (Number(l.cantidad) || 0); }
  return Object.entries(pide).filter(([c, n]) => hay[c] !== null && n > (hay[c] as number)).map(([cod, n]) => ({ cod, pide: n, hay: Math.max(0, hay[cod] as number) }));
}
