// 24-dic-2026 · Lista de artículos de la pantalla Factura (dueño: «la misma pantalla de prefactura… un botón de jalar esa prefactura»).
// La pantalla manda la lista completa; aquí se compara con la prefactura (o con nada, si es venta directa) y se revisa el precio.
// Regla de precio por persona (dueño: «ella no pueda bajar el precio, solamente subir»), siempre sacada de la sesión:
//   subir  = factura sin «Cambiar precio al facturar»: sube, nunca baja del precio de la prefactura o de la lista. En una jalada no cambia el nivel.
//            En una venta directa sí lo escoge, igual que en Prefactura (dueño, 24-dic-2026: «Por mayor» se queda); el piso es la lista de ese nivel.
//   minimo = con ese permiso: baja hasta el mínimo guardado del nivel; sin mínimo guardado, solo sube.
//   libre  = administrador: cualquier precio, con aviso. Solo él regala (precio 0).
// Servicio, delivery, activación y recarga no tienen precio fijo: al agregarlos el precio es libre. Si ya venían, «subir» no los baja.
// Función pura, sin red: se prueba en scripts/pruebas/facturar-servidor.mjs.
import { NIVELES } from "./factura-cambios.ts";
import { nombreCompleto } from "./articulo-nombre.ts";
export type Regla = "subir" | "minimo" | "libre";
export type CambioCarro = { campo: "precio" | "nivel" | "articulo" | "cantidad" | "quitado"; codarticulo: string | null; antes: number | null; despues: number; cantidad: number | null };
const LIBRES = new Set(["1121", "1161", "1186", "1187"]), SERVICIO = "1121", TOPE = 60;
const r2 = (n: number) => Math.round(n * 100) / 100, rd = (n: number) => "RD$ " + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cod = (v: unknown) => String(v ?? "").replace(/\D/g, "");
export const reglaDe = (opc: { precio?: boolean; admin?: boolean }): Regla => opc.admin ? "libre" : opc.precio ? "minimo" : "subir";
export const codigosCarro = (c: any): string[] => (Array.isArray(c?.lineas) ? c.lineas.slice(0, TOPE) : []).map((x: any) => cod(x?.codarticulo)).filter(Boolean);

export function aplicarCarro(base: any[], nivelBase: number, c: any, q: { regla: Regla; arts: Map<string, any>; directa?: boolean }) {
  const errores: string[] = [], avisos: string[] = [], registro: CambioCarro[] = [], out: any[] = [], admin = q.regla === "libre";
  const pedidas: any[] = Array.isArray(c?.lineas) ? c.lineas : [];
  const nombre = (k: string) => String(q.arts.get(k)?.descripcion || "Artículo " + k).replace(/\s+/g, " ").trim();
  let nivel = nivelBase;
  if (c?.nivel != null && c.nivel !== "" && Number(c.nivel) !== nivelBase) {
    if (!NIVELES[String(Number(c.nivel))]) errores.push("Nivel no válido.");
    else if (q.regla === "subir" && !q.directa) errores.push("No tiene permiso para cambiar el nivel.");
    else { nivel = Number(c.nivel); registro.push({ campo: "nivel", codarticulo: null, antes: nivelBase, despues: nivel, cantidad: null }); }
  }
  if (!pedidas.length) errores.push("Agregue un artículo.");
  if (pedidas.length > TOPE) errores.push(`Máximo ${TOPE} artículos.`);
  const lista = (k: string) => { const n = q.arts.get(k)?.niveles || {}; return Number(n[String(nivel)] ?? n["1"] ?? 0) || 0; };
  const usadas = new Set<number>();
  for (const x of pedidas.slice(0, TOPE)) {
    const k = cod(x?.codarticulo), i = x?.i == null ? null : Number(x.i), b = i === null ? null : base[i], precio = r2(Number(x?.precio)), cant = Number(x?.cantidad);
    if (i !== null && (!b || usadas.has(i) || String(b.codarticulo) !== k)) { errores.push("La prefactura cambió. Búsquela de nuevo."); continue; }
    if (!b && !q.arts.has(k)) { errores.push("Ese artículo no está en el catálogo."); continue; }
    if (!Number.isFinite(precio) || precio < 0 || precio > 9999999) { errores.push(`Precio no válido en ${nombre(k)}.`); continue; }
    const antesP = b ? r2(Number(b.precio || 0)) : null, antesC = b ? Number(b.cantidad || 0) : null;
    if (cant !== antesC && (!Number.isInteger(cant) || cant < 1 || cant > 999)) { errores.push(`Cantidad no válida en ${nombre(k)}.`); continue; }
    if (b) usadas.add(i!);
    // Regalos: los que ya trae la prefactura pasan; ponerlos o darles más cantidad es del administrador.
    if (precio === 0 && !admin && (antesP !== 0 || cant > antesC!)) { errores.push("Solo un administrador puede regalar."); continue; }
    if (precio > 0 && precio !== antesP) {
      const min = Number(q.arts.get(k)?.niveles_min?.[String(nivel)] || 0), suya = lista(k), libre = LIBRES.has(k);
      // Referencia para «solo subir»: el precio que traía, o el de lista si es nuevo o si el nivel cambió con permiso.
      const ref = b && nivel === nivelBase ? antesP! : suya || antesP || 0;
      const piso = q.regla === "minimo" && min > 0 ? min : libre && !b ? 0 : ref;
      if (!ref && !libre && !admin) errores.push(`${nombre(k)} no tiene precio. Avise al administrador.`);
      else if (precio < piso) {
        if (admin) { if (min > 0 ? precio < min : !libre) avisos.push(min > 0 ? `${nombre(k)} queda por debajo del mínimo.` : `${nombre(k)} queda por debajo de su precio.`); }
        else errores.push(`${nombre(k)} no puede bajar de ${rd(piso)}.`);
      }
    }
    if (b) {
      if (precio !== antesP) registro.push({ campo: "precio", codarticulo: k, antes: antesP, despues: precio, cantidad: cant });
      if (cant !== antesC) registro.push({ campo: "cantidad", codarticulo: k, antes: antesC, despues: cant, cantidad: cant });
      out.push({ ...b, precio, cantidad: cant, ...(precio !== antesP ? { precio_antes: antesP } : {}) });
    } else {
      const d = k === SERVICIO ? String(x?.descripcion ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) : "";
      registro.push({ campo: "articulo", codarticulo: k, antes: null, despues: precio, cantidad: cant });
      out.push({ codarticulo: k, precio, cantidad: cant, codunidad: 1, descripcion: d || (LIBRES.has(k) ? "" : nombreCompleto(q.arts.get(k))) || nombre(k), extra: true });
    }
  }
  // Quitar un artículo y agregarlo otra vez (o subirle la cantidad a otra línea suya más barata) no puede bajar lo que traía la prefactura.
  // No importa el recorrido, solo cómo queda: por artículo, las unidades más caras de ahora contra las que traía, precio con precio.
  // Llevar menos sí se puede: si ahora hay menos unidades, se perdonan las más caras. Los regalos (0) no cuentan.
  if (q.regla === "subir" || (q.regla === "minimo" && nivel === nivelBase)) for (const k of new Set(base.map((b) => String(b.codarticulo)))) {
    if (q.regla === "minimo" && Number(q.arts.get(k)?.niveles_min?.[String(nivel)] || 0) > 0) continue;
    const grupos = (l: any[]) => l.filter((x) => String(x.codarticulo) === k && Number(x.precio) > 0 && Number(x.cantidad) > 0).map((x) => ({ p: r2(Number(x.precio)), c: Number(x.cantidad) })).sort((a, b) => b.p - a.p);
    const antes = grupos(base), ahora = grupos(out), cuantas = (l: { c: number }[]) => l.reduce((s, x) => s + x.c, 0);
    let menos = cuantas(antes) - cuantas(ahora);
    while (menos > 1e-9 && antes.length) { const c = Math.min(menos, antes[0].c); antes[0].c -= c; menos -= c; if (antes[0].c <= 1e-9) antes.shift(); }
    while (antes.length && ahora.length) {
      if (ahora[0].p < antes[0].p) { const m = `${nombre(k)} no puede bajar de ${rd(antes[0].p)}.`; if (!errores.includes(m)) errores.push(m); break; }
      const c = Math.min(antes[0].c, ahora[0].c); antes[0].c -= c; ahora[0].c -= c; if (antes[0].c <= 1e-9) antes.shift(); if (ahora[0].c <= 1e-9) ahora.shift();
    }
  }
  base.forEach((b, i) => { if (!usadas.has(i)) registro.push({ campo: "quitado", codarticulo: String(b.codarticulo), antes: r2(Number(b.precio || 0)), despues: 0, cantidad: Number(b.cantidad || 0) }); });
  if (out.length && !(out.reduce((s, l) => s + l.precio * l.cantidad, 0) > 0)) errores.push("El total no puede ser RD$ 0.00.");
  return { lineas: out, nivel, registro, errores, avisos };
}

// ---- Venta directa: sin prefactura previa ----
// La clave nace en la pantalla con la venta y se repite en cada intento: el índice único de caja_facturas impide cobrarla dos veces.
// Nunca se manda a Info Plus ni se parece a un número de prefactura.
export type Directa = { clave: string; codcliente: string; nombre: string; telefono: string; cedula: string };
const txt = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
export function leerDirecta(d: any): Directa | null {
  const id = String(d?.clave ?? "");
  if (!/^[a-z0-9]{16,40}$/i.test(id)) return null;
  return { clave: "D-" + id.toLowerCase(), codcliente: cod(d.codcliente) || "1", nombre: txt(d.nombre, 60).toUpperCase(), telefono: String(d.telefono ?? "").replace(/\D/g, "").slice(0, 15), cedula: String(d.cedula ?? "").replace(/\D/g, "").slice(0, 11) };
}
