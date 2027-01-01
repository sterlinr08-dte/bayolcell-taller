// 23-dic-2026 · Cambios al facturar: precio, nivel y artículos agregados (también regalos en 0).
// Dueño: «la cajera no modifica precio, solo con permisos» → permiso «ventas_facturar_precio» o administrador, revisado en
// el servidor. Sin permiso, cualquier cambio en la petición se rechaza entero. Todo cambio queda en `registro`.
// Mínimo (regla del dueño, 2-nov-2026, la misma de la prefactura): baja hasta el mínimo guardado del nivel; sin mínimo
// guardado, solo subir. Un artículo agregado sin mínimo no baja del precio de su nivel. Administrador: libre, con aviso.
// Regalo (agregar en 0): solo administrador. Los regalos que ya trae la prefactura pasan.
// Función pura, sin red: se prueba en scripts/pruebas/facturar-servidor.mjs.
import { nombreCompleto } from "./articulo-nombre.ts";
const LIBRES = new Set(["1121", "1161", "1186", "1187"]);   // delivery, servicio, activación y recarga: sin el detalle interno
export const NIVELES: Record<string, string> = { "1": "Cliente final", "2": "Por mayor", "3": "Extremo" };
export type Cambio = { campo: "precio" | "nivel" | "articulo"; codarticulo: string | null; antes: number | null; despues: number; cantidad: number | null };
const r2 = (n: number) => Math.round(n * 100) / 100;
export const hayCambios = (c: any) => !!c && ((c.nivel != null && c.nivel !== "") || (Array.isArray(c.precios) && c.precios.length > 0) || (Array.isArray(c.extra) && c.extra.length > 0));
export const codigosExtra = (c: any): string[] => (Array.isArray(c?.extra) ? c.extra.slice(0, 10) : []).map((x: any) => String(x?.codarticulo ?? "").replace(/\D/g, "")).filter(Boolean);

export function aplicarCambios(lineas: any[], nivel: number, c: any, q: { permiso: boolean; admin: boolean; arts: Map<string, any> }) {
  const errores: string[] = [], avisos: string[] = [], registro: Cambio[] = [];
  const out = lineas.map((l) => ({ ...l, precio: Number(l.precio || 0), cantidad: Number(l.cantidad || 0) }));
  if (!hayCambios(c)) return { lineas: out, nivel, registro, errores, avisos };
  if (!q.permiso && !q.admin) return { lineas: out, nivel, registro, errores: ["No tiene permiso para cambiar precios."], avisos };
  let niv = nivel;
  if (c.nivel != null && c.nivel !== "") {
    const n = Number(c.nivel);
    if (!NIVELES[String(n)]) errores.push("Nivel no válido.");
    else if (n !== nivel) { niv = n; registro.push({ campo: "nivel", codarticulo: null, antes: nivel, despues: n, cantidad: null }); }
  }
  const nombre = (cod: string) => String(q.arts.get(cod)?.descripcion || "Artículo " + cod).trim();
  const revisar = (cod: string, precio: number, antes: number) => {
    const min = Number(q.arts.get(cod)?.niveles_min?.[String(niv)] || 0);
    if (min > 0 && precio < min) { if (q.admin) avisos.push(`${nombre(cod)} queda por debajo del mínimo.`); else errores.push(`${nombre(cod)} no puede bajar de RD$ ${min.toLocaleString("en-US", { minimumFractionDigits: 2 })}.`); }
    else if (!min && precio < antes && !q.admin) errores.push(`${nombre(cod)} no tiene mínimo. Solo puede subir.`);
  };
  for (const x of (Array.isArray(c.precios) ? c.precios.slice(0, 60) : [])) {
    const i = Number(x?.i), l = Number.isInteger(i) ? out[i] : null, precio = Number(x?.precio);
    if (!l || String(l.codarticulo) !== String(x?.codarticulo)) { errores.push("La prefactura cambió. Búsquela de nuevo."); continue; }
    if (!(precio > 0) || precio > 9999999) { errores.push(`Precio no válido en ${nombre(String(l.codarticulo))}.`); continue; }
    if (r2(precio) === l.precio) continue;
    registro.push({ campo: "precio", codarticulo: String(l.codarticulo), antes: l.precio, despues: r2(precio), cantidad: l.cantidad });
    l.precio_antes = l.precio; l.precio = r2(precio); revisar(String(l.codarticulo), l.precio, l.precio_antes);
  }
  (Array.isArray(c.extra) ? c.extra.slice(0, 10) : []).forEach((x: any) => {
    const cod = String(x?.codarticulo ?? "").replace(/\D/g, ""), precio = Number(x?.precio), cant = Number(x?.cantidad ?? 1);
    if (!q.arts.has(cod)) { errores.push("Ese artículo no está en el catálogo."); return; }
    if (!Number.isInteger(cant) || cant < 1 || cant > 20 || !(precio >= 0) || precio > 9999999) { errores.push(`Precio o cantidad no válida en ${nombre(cod)}.`); return; }
    out.push({ codarticulo: cod, precio: r2(precio), cantidad: cant, codunidad: 1, descripcion: (LIBRES.has(cod) ? "" : nombreCompleto(q.arts.get(cod))) || nombre(cod), extra: true });
    registro.push({ campo: "articulo", codarticulo: cod, antes: null, despues: r2(precio), cantidad: cant });
    if (r2(precio) === 0 && !q.admin) errores.push("Solo un administrador puede regalar.");   // sin esto se podía agregar un celular en RD$ 0
    else if (precio > 0) revisar(cod, r2(precio), Number(q.arts.get(cod)?.niveles?.[String(niv)] || Infinity));
  });
  return { lineas: out, nivel: niv, registro, errores, avisos };
}
