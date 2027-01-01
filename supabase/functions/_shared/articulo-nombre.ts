// Nombre completo de un artículo de Info Plus: la descripción más su referencia («CELULAR IPHONE 14 PRO MAX · 256GB»).
// Misma regla que _ipDescCompleta de taller-app.js (Prefactura): no se repite lo que ya dice el nombre y «AVISO» sale «Con aviso».
// Función pura: se prueba en scripts/pruebas/articulo-nombre.mjs.
const limpio = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim(), palabras = (s: string) => s.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
export function nombreCompleto(a: { descripcion?: unknown; referencia?: unknown } | null | undefined): string {
  const d = limpio(a?.descripcion), r = limpio(a?.referencia);
  if (!d || !r) return d;
  const ya = palabras(d);
  if (palabras(r).every((x) => ya.includes(x))) return d;
  return (d + " · " + (/^AVISO$/i.test(r) ? "Con aviso" : r)).slice(0, 100);
}
