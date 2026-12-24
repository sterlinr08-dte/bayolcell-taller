import { createClient } from "jsr:@supabase/supabase-js@2";
import { aplicarCambios, codigosExtra, hayCambios, NIVELES } from "./factura-cambios.ts";
import { aplicarCarro, codigosCarro, leerDirecta, reglaDe } from "./factura-carro.ts";
import { leerExistencia, llevaInventario, sinEntrada, sinExistencia } from "./factura-existencia.ts";
import type { Cajero } from "./factura-cajero.ts";
import { nivelCliente } from "./cliente-nivel.ts";
import { lectorConsulta, revisarPrefactura, type Detalle, type Revision } from "./prefactura-estado.ts";
// 01-dic-2026 · Armado de la factura, compartido por «infoplus-factura-preparar» (vista previa) y «infoplus-factura-enviar»
// (envío real, apagado por defecto). Un solo armado para que la vista previa y el envío nunca digan cosas distintas.
// Todo sale de Info Plus en el servidor: del navegador solo llegan número de prefactura, forma(s) de pago e IMEI.
// Este archivo NO envía nada: no tiene ningún POST a Factura.
// Reglas: ver la cabecera de infoplus-factura-preparar/index.ts.
export const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
export const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
export const API = "https://api.infoplusplatinum.com/api/";
const TIENDAS: Record<string, string> = { "7": "Navarrete" };
export const FORMAS: Record<string, number> = { efectivo: 1, tarjeta: 3, transferencia: 6, equipo: 7 };
const NOMBRE_FORMA: Record<string, string> = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia", equipo: "Equipo recibido" };
const ORDEN_FORMAS = [1, 2, 3, 11, 6, 7];
export const SB_URL = Deno.env.get("SUPABASE_URL") || "";
export const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";

export async function loginInfoPlus(): Promise<string> {
  const U = (Deno.env.get("INFOPLUS_MOVIL_USUARIO") || "").trim(), P = (Deno.env.get("INFOPLUS_MOVIL_CLAVE") || "").trim();
  if (!U || !P) return "";
  const [user, dom] = U.split("@");
  const r = await fetch(API + "Login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Username: user, Password: P, Domain: dom || "" }) });
  const j: any = await r.json().catch(() => null);
  return String((Array.isArray(j?.Data) ? j.Data[0] : j?.Data)?.jwt || "");
}

export const hoyRD = () => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(new Date());
  const g = (t: string) => p.find((x) => x.type === t)?.value || "00";
  return { fecha: `${g("year")}-${g("month")}-${g("day")}`, hora: `${g("hour")}:${g("minute")}:${g("second")}` };
};
const r2 = (n: number) => Math.round(n * 100) / 100;
const rd = (n: number) => "RD$ " + r2(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });


// Vendedor y líneas de otra prefactura, para saber si una venta parecida ya es suya (prefactura-estado.ts). Solo GET.
export const detallePrefactura = (tk: string): Detalle => async (cod) => {
  const j: any = await (await fetch(API + "PreFactura?buscaruno=true&codprefactura=" + encodeURIComponent(cod), { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(20000) })).json();
  const p = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  return Array.isArray(p?.detallesPreFactura) ? { vendedor: String(p.codempleado ?? ""), lineas: p.detallesPreFactura } : null;
};

// La revisión «¿ya se facturó?» se guarda 60 s para la vista previa (la cajera cambia el pago varias veces). El envío la repite.
const REVISADAS = new Map<string, { t: number; r: Revision }>();
// Cliente de Info Plus para una venta directa: nombre, teléfono y cédula salen de ahí, no de la pantalla. null = no existe; si no se pudo leer, lanza.
let CLIENTES: { t: number; m: Map<string, any> } | null = null;
async function clienteInfo(base: string, clave: string, cod: string): Promise<any | null> {
  if (!CLIENTES || Date.now() - CLIENTES.t > 600000 || !CLIENTES.m.has(cod)) {
    const r = await fetch(`https://apicliente.infoplusplatinum.com/api/cliente?basedatos=${encodeURIComponent(base)}&clave=${encodeURIComponent(clave)}`, { signal: AbortSignal.timeout(20000) });
    const j: any = await r.json(), l = Array.isArray(j) ? j : j?.data ?? j?.Data;
    if (!r.ok || !Array.isArray(l) || !l.length) throw new Error("clientes");
    CLIENTES = { t: Date.now(), m: new Map(l.map((c: any) => [String(c.codcliente ?? "").trim(), c])) };
  }
  return CLIENTES.m.get(cod) || null;
}
const EXISTENCIAS = new Map<string, { t: number; n: number; fuera: boolean }>();   // igual: 60 s en la vista previa; el envío lee de nuevo

export async function armarFactura(body: any, tkIn?: string, opc: { fresca?: boolean; precio?: boolean; descuento?: boolean; admin?: boolean; cajero?: Cajero } = {}): Promise<any> {
  const codprefactura = String(body.codprefactura ?? "").replace(/\D/g, "");
  const forma = String(body.forma ?? "efectivo");
  // Pagos (30-nov-2026, dueño: «distribución por banco en el cuadre»): una o varias formas que suman el total.
  // Cada transferencia lleva la cuenta de banco (de las de Info Plus) y la referencia; el equipo recibido, su descripción.
  // 23-dic-2026: una lista vacía significa «todavía no eligió» (la pantalla empieza sin forma de pago). Sin lista, como antes.
  const pagosIn: any[] | null = Array.isArray(body.pagos) ? body.pagos.slice(0, 6) : null;
  const faltaPago = !!pagosIn && !pagosIn.length;
  let imeis: string[] = [...new Set((Array.isArray(body.imeis) ? body.imeis : []).map((x: unknown) => String(x ?? "").replace(/\D/g, "")).filter((x: string) => x.length >= 14))] as string[];
  // Venta directa (24-dic-2026): sin prefactura. Cajera y vendedor son quien entró (dueño: «viene siendo lo mismo»).
  const directa = body.directa && !codprefactura ? leerDirecta(body.directa) : null, regla = reglaDe(opc);
  if (body.directa && !directa) return { falla: { ok: false, error: "Empiece una factura nueva." }, status: 400 };
  const clave = directa ? directa.clave : codprefactura;
  if (!clave) return { falla: { ok: false, error: "Escriba el número de la prefactura." }, status: 400 };
  if (!FORMAS[forma] && !pagosIn) return { falla: { ok: false, error: "Forma de pago no permitida." }, status: 400 };

  const tk = tkIn || await loginInfoPlus();
  if (!tk) return { falla: { ok: false, error: "No se pudo entrar a Info Plus. Avise al administrador." }, status: 502 };
  const BASE = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), CLAVE = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  let p: any;
  if (directa) {
    let c: any = null, suNivel = 1;
    if (directa.codcliente !== "1") {
      try { c = await clienteInfo(BASE, CLAVE, directa.codcliente); } catch (_e) { return { falla: { ok: false, error: "No se pudo leer el cliente. Intente de nuevo." }, status: 502 }; }
      if (!c) return { falla: { ok: false, error: "Ese cliente no está en Info Plus." }, status: 404 };
      try { suNivel = await nivelCliente(API, tk, directa.codcliente); } catch (_e) { return { falla: { ok: false, error: "No se pudo leer el precio del cliente. Intente de nuevo." }, status: 502 }; }
    }
    // El administrador sin sucursal cobra en Navarrete, la única tienda que factura aquí. El nivel de precio sale de la ficha del cliente.
    p = { codlocalidad: opc.cajero?.loc || (opc.admin ? "7" : ""), codempleado: opc.cajero?.cod || "", codcliente: directa.codcliente, nombre: c ? String(c.nombre || "").trim() : directa.nombre || "CONTADO",
      telefono: c ? String(c.telefono || "").replace(/\D/g, "") : directa.telefono, cedula: c ? String(c.cedula || "").replace(/\D/g, "") : directa.cedula, codnivelprecio: suNivel, fecha: hoyRD().fecha, detallesPreFactura: [] };
  } else {
    const r = await fetch(API + "PreFactura?buscaruno=true&codprefactura=" + encodeURIComponent(codprefactura), { headers: { Authorization: "Bearer " + tk } });
    const j: any = await r.json().catch(() => null);
    p = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  }
  let lineas: any[] = Array.isArray(p?.detallesPreFactura) ? p.detallesPreFactura : [];
  if (!directa && (!p || !lineas.length)) return { falla: { ok: false, error: `La prefactura ${codprefactura} no está en Info Plus.` }, status: 404 };

  const loc = String(p.codlocalidad ?? "");
  const errores: string[] = [];
  const avisos: string[] = [];
  if (!TIENDAS[loc]) return { falla: { ok: false, error: directa ? (loc ? "Solo se factura Navarrete." : "Su usuario no tiene sucursal.") : "Es de otra tienda. Solo se factura Navarrete." }, status: 422 };
  // La factura sale a nombre de quien cobra: hace falta su código de Info Plus.
  const cajero = opc.cajero?.cod || "";
  if (!cajero) errores.push("Su usuario no tiene código de Info Plus.");
  // Cada cajera cobra en la caja de su tienda (dueño, 23-dic-2026). Los administradores, en la de la prefactura.
  if (cajero && !opc.admin && opc.cajero!.loc !== loc) errores.push(opc.cajero!.loc ? "Esta prefactura es de otra caja." : "Su usuario no tiene sucursal.");
  if (!directa && !Number(p.codempleado)) errores.push("La prefactura no tiene vendedor.");   // sin vendedor nadie comisiona (dueño, 23-dic-2026)
  if (p.credito) errores.push("Es a crédito. Factúrela en Info Plus.");

  // ¿Ya se facturó? Facturada o en parte → no sigue. Venta parecida o sin poder comprobar → la cajera tiene que confirmarlo.
  // Una venta directa no tiene prefactura que revisar.
  const guardada = REVISADAS.get(codprefactura);
  const revisando: Promise<Revision> = directa ? Promise.resolve({ estado: "libre" } as Revision) : !opc.fresca && guardada && Date.now() - guardada.t < 60000 ? Promise.resolve(guardada.r)
    : revisarPrefactura({ cod: codprefactura, loc, fecha: String(p.fecha ?? ""), vendedor: String(p.codempleado ?? ""), lineas: lineas.slice() }, hoyRD().fecha, lectorConsulta(BASE, CLAVE), detallePrefactura(tk));

  // Costo y nombre de cada artículo (catálogo sincronizado de Info Plus).
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const cods = [...new Set([...lineas.map((l) => String(l.codarticulo)), ...(opc.precio || opc.admin ? codigosExtra(body.cambios) : []), ...codigosCarro(body.carro)])];
  const { data: arts } = await sb.from("infoplus_articulos").select("codigo, descripcion, costo, niveles, niveles_min, existencias").in("codigo", cods);
  const artMap = new Map((arts || []).map((a: any) => [String(a.codigo), a]));

  // Cambios de precio, nivel o artículos: solo con permiso (opc sale de la sesión, nunca de la petición).
  // «carro» = la lista completa de la pantalla Factura (24-dic-2026); «cambios» sigue por las pantallas que no se han recargado.
  const carro = directa || body.carro ? body.carro || {} : null;
  const cam: any = carro ? aplicarCarro(lineas, Number(p.codnivelprecio || 1), carro, { regla, arts: artMap, directa: !!directa })
    : aplicarCambios(lineas, Number(p.codnivelprecio || 1), body.cambios, { permiso: !!opc.precio, admin: !!opc.admin, arts: artMap });
  if (!carro && hayCambios(body.cambios) && !opc.precio && !opc.admin) return { falla: { ok: false, error: cam.errores[0] }, status: 403 };
  const conDesc = lineas.some((l) => Number(l.porcentaje || 0) > 0);
  lineas = cam.lineas; errores.push(...cam.errores); avisos.push(...cam.avisos);
  const cambiaTotal = cam.registro.some((x: any) => x.campo !== "nivel");
  // Descuento en pesos (dueño, 24-dic-2026: «también puedo autorizar»): administrador o permiso «ventas_facturar_descuento», con el tope de
  // Configuración. Va en la cabecera, como en la prefactura: por ciento en `descuento` y pesos en `descuentototal`.
  const puedeDesc = !!(opc.admin || opc.descuento), bruto = r2(lineas.reduce((s, l) => s + Number(l.precio || 0) * Number(l.cantidad || 0), 0));
  const traia = r2(Number(p.descuentototal || 0) || (Array.isArray(p.detallesPreFactura) ? p.detallesPreFactura : []).reduce((s: number, l: any) => s + Number(l.precio || 0) * Number(l.cantidad || 0), 0) * Number(p.descuento || 0) / 100);
  let descMax = opc.admin ? 100 : 0, nuevoDesc: number | null = null;
  if (puedeDesc && !opc.admin) { const { data: cfg } = await sb.from("config_taller").select("prefactura_desc_max_pct").eq("id", 1).maybeSingle(); const v = Number((cfg as any)?.prefactura_desc_max_pct ?? 10); descMax = v >= 0 && v <= 100 ? v : 10; }
  if (carro && carro.descuento != null) {
    const d = r2(Number(carro.descuento));
    if (!Number.isFinite(d) || d < 0) errores.push("Descuento no válido.");
    else if (!puedeDesc) { if (d !== traia) errores.push("No tiene permiso para dar descuento."); }
    else if (d > 0 && d >= bruto) errores.push("El descuento es mayor que la venta.");
    else if (d > r2(bruto * descMax / 100) + 0.009) errores.push(`Descuento máximo ${descMax} % (${rd(bruto * descMax / 100)}).`);
    else { nuevoDesc = d; if (d !== traia) cam.registro.push({ campo: "descuento", codarticulo: null, antes: traia, despues: d, cantidad: null }); }
  }
  if (cambiaTotal && nuevoDesc === null && (Number(p.descuento || 0) > 0 || Number(p.descuentototal || 0) > 0 || (carro && conDesc))) errores.push("Tiene descuento. Cámbiela en Info Plus.");
  if (nuevoDesc !== null && conDesc) errores.push("Tiene descuento por artículo. Cámbiela en Info Plus.");

  // ¿Lleva IMEI? Si Info Plus tiene series del artículo: en compras sincronizadas o en listaserie de cualquier almacén.
  // Y las series que hay HOY en el almacén de la tienda (listaserie con codalmacen y codarticulo; Dagoberto, 22-oct-2026).
  const listaserie = async (alm: string, c: string): Promise<any[] | null> => {
    try {
      const rr = await fetch(`https://apicliente.infoplusplatinum.com/api/ListaArticulos?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}&tipo=listaserie&codalmacen=${alm}&codarticulo=${encodeURIComponent(c)}`);
      const jj = JSON.parse(await rr.text()); return Array.isArray(jj?.data) ? jj.data : [];
    } catch (_e) { return null; }
  };
  const nombreTienda = (TIENDAS[loc] || "").toUpperCase();
  const conSerie = new Set<string>();
  const enTienda: Record<string, Set<string>> = {};
  for (const c of cods) {
    const { count } = await sb.from("infoplus_seriales").select("imei", { count: "exact", head: true }).eq("codproducto", c);
    const aqui = await listaserie(loc, c);
    if (aqui === null) { errores.push(`No se pudo comprobar el IMEI del artículo ${c}. Intente de nuevo.`); continue; }
    enTienda[c] = new Set(aqui.filter((x) => String(x?.localidad ?? "").toUpperCase().includes(nombreTienda)).map((x) => String(x?.serie ?? "").replace(/\D/g, "")).filter(Boolean));
    let serial = (count || 0) > 0 || aqui.length > 0;
    if (!serial) {
      for (const alm of ["1", "3", "4", "5", "6", "7"]) {
        if (alm === loc) continue;
        const otra = await listaserie(alm, c);
        if (otra && otra.some((x) => String(x?.serie ?? "").trim())) { serial = true; break; }
      }
    }
    if (serial) conSerie.add(c);
  }

  // Existencia de hoy en la tienda (dueño, 23-dic-2026: sin existencia no se factura). Los que llevan IMEI ya se comprueban con su serie.
  const nombreArt = (c: string) => String(artMap.get(c)?.descripcion || lineas.find((l) => String(l.codarticulo) === c)?.descripcion || c).replace(/\s+/g, " ").trim();
  const bonito = (c: string) => nombreArt(c).toLowerCase().replace(/(^|\s)(\S)/g, (_m, a, b) => a + b.toUpperCase()).replace(/\bIphone\b/g, "iPhone").replace(/\bIpad\b/g, "iPad");
  const hay: Record<string, number | null> = {}, fuera = new Set<string>();   // fuera: Info Plus no devuelve su existencia (lista vacía)
  await Promise.all([...new Set(lineas.map((l) => String(l.codarticulo)))].filter((c) => !conSerie.has(c) && llevaInventario(c, nombreArt(c))).map(async (c) => {
    const k = `${loc}:${c}`, g = EXISTENCIAS.get(k);
    if (!opc.fresca && g && Date.now() - g.t < 60000) { hay[c] = g.n; if (g.fuera) fuera.add(c); return; }
    try {
      const rr = await fetch(`https://apicliente.infoplusplatinum.com/api/listaarticulos?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}&codarticulo=${encodeURIComponent(c)}&codalmacen=${loc}`, { signal: AbortSignal.timeout(20000) });
      const jj = await rr.json(); hay[c] = rr.ok ? leerExistencia(jj, c) : null;
      if (hay[c] === 0 && sinEntrada(jj, c)) fuera.add(c);
    } catch (_e) { hay[c] = null; }
    if (hay[c] === null) { EXISTENCIAS.delete(k); errores.push(`No se pudo comprobar la existencia de ${bonito(c)}. Intente de nuevo.`); }
    else EXISTENCIAS.set(k, { t: Date.now(), n: hay[c] as number, fuera: fuera.has(c) });
  }));
  // Sin dato no es 0: la cajera confirma que lo tiene en la mano, artículo por artículo (dueño, 23-dic-2026). Un 0 no se confirma.
  const enMano = new Set((Array.isArray(body.en_mano) ? body.en_mano.slice(0, 60) : []).map((x: unknown) => String(x)));
  const sinDato = [...fuera].map((c) => ({ codarticulo: c, descripcion: nombreArt(c), cantidad: lineas.filter((l) => String(l.codarticulo) === c).reduce((s, l) => s + Number(l.cantidad || 0), 0), confirmado: enMano.has(c) }));
  const cortos = new Map(sinExistencia(lineas, hay).filter((x) => !fuera.has(x.cod)).map((x) => {
    const ex: any = artMap.get(x.cod)?.existencias || {};
    const otras = Object.keys(ex).filter((a) => a !== loc).reduce((s, a) => s + Math.max(0, Number(ex[a]) || 0), 0);
    errores.push(x.hay > 0 ? `Pide ${x.pide} y hay ${x.hay} en ${TIENDAS[loc]} de ${bonito(x.cod)}.` : `Sin existencia en ${TIENDAS[loc]} de ${bonito(x.cod)}.`);
    return [x.cod, { hay: x.hay, otras }];
  }));

  // IMEI guardado por el taller en la prefactura: se propone solo la primera vez (sin lista) y solo si hoy está en la tienda.
  const { data: pt }: any = directa ? { data: [] } : await sb.from("recepcion_prefacturas").select("imei, items, observaciones").eq("codprefactura", codprefactura).limit(1);
  if (!Array.isArray(body.imeis)) {
    // Los IMEI de cada línea (módulo Prefactura) y el del equipo. Se ponen solo hasta la cantidad pedida.
    const deLineas = (Array.isArray(pt?.[0]?.items) ? pt![0].items : []).flatMap((x: any) => Array.isArray(x?.imeis) ? x.imeis : []);
    const guardados = [...new Set([...deLineas, pt?.[0]?.imei].map((x) => String(x ?? "").replace(/\D/g, "")).filter((x) => x.length >= 14))];
    const cupo: Record<string, number> = {};
    for (const l of lineas) if (conSerie.has(String(l.codarticulo))) cupo[String(l.codarticulo)] = (cupo[String(l.codarticulo)] || 0) + Number(l.cantidad || 0);
    for (const g of guardados) {
      const c = Object.keys(cupo).find((k) => enTienda[k]?.has(g));
      if (c && cupo[c] > 0) { cupo[c]--; imeis.push(g); }
      else if (!c && conSerie.size) avisos.push(`El IMEI ···${g.slice(-4)} ya no está en la tienda. Escanee otro.`);
    }
  }

  // IMEI: cada uno tiene que estar HOY en el almacén de la tienda, como serie de un artículo con IMEI de esta prefactura.
  const necesarios: Record<string, number> = {};
  for (const l of lineas) if (conSerie.has(String(l.codarticulo))) necesarios[String(l.codarticulo)] = (necesarios[String(l.codarticulo)] || 0) + Number(l.cantidad || 0);
  const asignados: Record<string, string[]> = {};
  for (const imei of imeis) {
    const cod = Object.keys(necesarios).find((c) => enTienda[c]?.has(imei));
    if (!cod) { errores.push(`El IMEI ···${imei.slice(-4)} no está en ${TIENDAS[loc]} o es de otro modelo.`); continue; }
    (asignados[cod] = asignados[cod] || []).push(imei);
  }
  const faltan: { codarticulo: string; descripcion: string; faltan: number }[] = [];
  for (const [cod, n] of Object.entries(necesarios)) {
    const tiene = (asignados[cod] || []).length;
    if (tiene < n) faltan.push({ codarticulo: cod, descripcion: String(artMap.get(cod)?.descripcion || "").trim(), faltan: n - tiene });
    if (tiene > n) errores.push(`Sobran IMEI. El artículo ${cod} lleva ${n}.`);
  }

  // Detalle y total.
  const detalles = lineas.map((l) => {
    const cod = String(l.codarticulo), a: any = artMap.get(cod);
    const precio = Number(l.precio || 0), cant = Number(l.cantidad || 0);
    if (!a) avisos.push(`El artículo ${cod} va sin costo.`);
    return { codarticulo: cod, precio, cantidad: cant, codunidad: String(l.codunidad ?? "1"), costo: Number(a?.costo || 0), descripcion: String(l.descripcion || a?.descripcion || "").trim(), descuento: 0, serial: conSerie.has(cod), preciooriginal: precio, porcentaje: Number(l.porcentaje || 0),
      inicio: 0, mes: 0, despachado: 0, devuelto: 0, analogoi: 0, analogof: 0, caracteristicas: " ", descripcionunidad: String(l.descripcionunidad || "Unidad"), referencia: "" };
  });
  const suma = r2(detalles.reduce((s, d) => s + d.precio * d.cantidad, 0));
  const total = nuevoDesc !== null ? r2(suma - nuevoDesc) : cambiaTotal ? suma : r2(Number(p.total ?? suma));
  // Descuento de la cabecera: `descuento` es un POR CIENTO y `descuentototal` los pesos (prefactura real 118930, 22-oct-2026).
  // Las líneas van a precio completo y el total ya viene rebajado. Si el por ciento y los pesos no dicen lo mismo, no se adivina.
  const pct = nuevoDesc !== null ? (suma > 0 ? Math.round(nuevoDesc / suma * 1000000) / 10000 : 0) : cambiaTotal ? 0 : Number(p.descuento || 0), pesos = nuevoDesc !== null ? nuevoDesc : cambiaTotal ? 0 : Number(p.descuentototal || 0);
  const rebaja = r2(pesos || suma * pct / 100);
  if (pct < 0 || pesos < 0 || pct > 100 || rebaja > suma || (pct && pesos && Math.abs(suma * pct / 100 - pesos) > 0.5)) errores.push("El descuento no cuadra. Revísela en Info Plus.");
  else if (Math.abs(suma - rebaja - total) > 0.5) errores.push(`Los artículos suman ${rd(suma - rebaja)} y el total es ${rd(total)}. Revísela en Info Plus.`);
  // Cuentas de banco de Info Plus (para elegir a cuál entró la transferencia). El número completo se queda aquí.
  let cuentas: { id: string; banco: string; cuenta: string; etiqueta: string }[] = [];
  try {
    const rc = await fetch(`https://apicliente.infoplusplatinum.com/api/cuentabanco?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}`);
    const jc = JSON.parse(await rc.text()); const dc: any[] = Array.isArray(jc) ? jc : (jc?.data || jc?.Data || []);
    cuentas = dc.filter((x) => String(x?.Moneda || "DOP") === "DOP" && x?.Cuenta).map((x) => {
      const num = String(x.Cuenta).replace(/\s/g, ""), fin = num.slice(-4), b = String(x.Banco || "").trim();
      const corto = /POPULAR/i.test(b) ? "Popular" : /RESERVAS/i.test(b) ? "Banreservas" : /BHD/i.test(b) ? "BHD" : /AHORRO/i.test(b) ? "Ahorros" : b;
      return { id: fin, banco: b, cuenta: num, etiqueta: `${corto} ···${fin}` };
    });
    // Si dos cuentas terminan igual, se les agrega un número para que nunca se confundan.
    cuentas.forEach((c, k) => { if (cuentas.filter((o) => o.id.slice(0, 4) === c.id.slice(0, 4)).length > 1) c.id = `${c.id.slice(0, 4)}-${k + 1}`; });
  } catch (_e) { /* sin lista: no se podrá validar la transferencia */ }

  // Pagos: si no llegan, todo en la forma elegida (efectivo por defecto).
  const pagos = (pagosIn || [{ forma, monto: total }]).map((x: any) => ({
    // Depósito y transferencia son la misma forma en Info Plus (6); el tipo es para el cuadre del taller.
    forma: String(x?.forma ?? ""), tipo: x?.forma === "transferencia" ? (x?.tipo === "deposito" ? "deposito" : "transferencia") : null, confirmado: x?.confirmado === true, pide: x?.tipo != null, monto: r2(Number(x?.monto || 0)),
    cuenta: String(x?.cuenta ?? "").replace(/[^\d-]/g, "").slice(0, 8), referencia: String(x?.referencia ?? "").trim().slice(0, 40), detalle: String(x?.detalle ?? "").trim().slice(0, 80),
  }));
  const pagosVista: any[] = [];
  const falta = new Set<string>();   // lo que la cajera todavía no llenó: no es un error, solo falta
  if (sinDato.some((x) => !x.confirmado)) falta.add("existencia");
  for (const [i, x] of pagos.entries()) {
    const n = i + 1;
    if (!FORMAS[x.forma]) { errores.push(`Forma no permitida en el pago ${n}.`); continue; }
    if (!(x.monto > 0)) { errores.push(`Falta el monto del pago ${n}.`); continue; }
    let cta: any = null;
    if (x.forma === "transferencia") {
      cta = cuentas.find((c) => c.id === x.cuenta) || null;
      if (!cuentas.length) errores.push("No se pudieron leer los bancos. Intente de nuevo.");
      else if (!cta) falta.add("banco");
      if (x.referencia.replace(/\W/g, "").length < 4) falta.add("referencia");
      if (x.pide && !x.confirmado) falta.add("confirmar");
    }
    if (x.forma === "equipo" && x.detalle.length < 3) falta.add("equipo");
    pagosVista.push({ forma: x.forma, tipo: x.tipo, confirmado: x.confirmado, nombre: x.tipo === "deposito" ? "Depósito" : NOMBRE_FORMA[x.forma], monto: x.monto, cuenta: cta ? cta.id : "", banco: cta ? cta.etiqueta : "", referencia: x.referencia, detalle: x.detalle, _cta: cta });
  }
  const pagado = r2(pagosVista.reduce((s2, x) => s2 + x.monto, 0));
  const diferencia = r2(total - pagado);
  if (!faltaPago && Math.abs(diferencia) > 0.009) errores.push(diferencia > 0 ? `Faltan ${rd(diferencia)} por cobrar.` : `Los pagos pasan por ${rd(-diferencia)}.`);
  const transf = pagosVista.filter((x) => x.forma === "transferencia" && x._cta);
  // Un solo banco por factura, como la pantalla de Info Plus (dueño, 23-dic-2026). Dos pagos al mismo banco van sumados en su única línea.
  if (new Set(transf.map((x) => x._cta.id)).size > 1) errores.push("Un solo banco por factura.");
  const sumaCod = (c: number) => r2(pagosVista.filter((x) => FORMAS[x.forma] === c).reduce((s2, x) => s2 + x.monto, 0));
  const notas = pagosVista.map((x) => x.forma === "transferencia" ? `${x.tipo === "deposito" ? "Depósito" : "Transf."} ${x.banco} ref ${x.referencia}` : x.forma === "equipo" ? `Equipo: ${x.detalle}` : "").filter(Boolean).join(" · ");
  // Comentario de la prefactura (24-dic-2026): el del taller o, si se hizo en Info Plus, el suyo, sin el «bayolcell.com:» fijo.
  // Va después de los bancos y referencias: si no cabe en 250, se corta el comentario y no las referencias.
  const comentario = [pt?.[0]?.observaciones, p.contrato, p.comentario].map((x) => String(x ?? "").replace(/^\s*bayolcell\.com:/i, "").replace(/\s+/g, " ").trim()).find(Boolean) || "";
  const { fecha, hora } = hoyRD();
  const factura = {
    codcliente: String(p.codcliente ?? "1"), nombre: String(p.nombre ?? "CONTADO"),
    // Las facturas de Info Plus traen al vendedor en los dos (CO00100143, CO00100217). Con `codempleado` vacío, la primera real
    // (122422, 24-dic-2026) la rechazó con «syntax error at or near ","».
    codempleado: String(p.codempleado ?? ""), codempleado2: String(p.codempleado ?? ""), codempleado3: cajero || null,
    codlocalidad: Number(loc), codnivelprecio: cam.nivel, codprefactura: directa ? null : codprefactura,
    total, descuento: pct, descuentototal: pesos, impuesto: 0, impuestoley: 0, impuestoIncluido: true, noitbi: false,
    credito: false, contraentrega: false, cobrada: false, efectivo: sumaCod(1), abono: 0, montodevuelto: 0,
    banco: transf[0] ? transf[0]._cta.banco : null, cuenta: transf[0] ? transf[0]._cta.cuenta : null, autorizacion: transf[0] ? transf.map((x) => x.referencia).join(" / ") : null,
    monto: r2(transf.reduce((s2, x) => s2 + x.monto, 0)), banco2: null, monto2: 0,
    comentario: ["Facturado desde el taller", notas, comentario].filter(Boolean).join(" · ").slice(0, 250), codmonedas: "1", tasacambio: "1", fecha, hora,
    // Lo que una factura hecha en Info Plus trae lleno (CO00101581, leída el 24-dic-2026). Si falta, su API lo toma como vacío.
    promocion: "0", excencionitbi: 0, boletos: 0, direccion: "", telefono: directa ? p.telefono : "", rnc: "", cedula: directa ? p.cedula : "", fechafirmadigital: "", codigoseguridad: "", urlecf: "",
    codseguro: "", afiliado: "", aprobacion: "", doctor: "", receta: "", notasaplicadas: [],
    // Es un punto (x,y) en su base: vacío lo rechaza («invalid input syntax for type point», 122423, 24-dic-2026). 0,0 = sin ubicación.
    coordenadas: "0,0",
    detallesFactura: detalles,
    formasPago: ORDEN_FORMAS.map((c) => ({ codformadepago: c, monto: sumaCod(c) })),
    seriales: Object.values(asignados).flat(),
  };
  const nivel = cam.nivel;
  let vendedorNombre = "";
  try {
    const re = await fetch(API + "Empleado?inactivo=false", { headers: { Authorization: "Bearer " + tk } });
    const je: any = await re.json().catch(() => null);
    const e = (Array.isArray(je?.Data) ? je.Data : []).find((x: any) => String(x.codempleado) === String(p.codempleado ?? ""));
    vendedorNombre = String(e?.nombre || "").trim();
  } catch (_e) { /* el nombre es solo para mostrar */ }
  const revision = await revisando;
  if (directa) { /* nada que recordar */ } else if (revision.estado === "sin_comprobar") REVISADAS.delete(codprefactura); else REVISADAS.set(codprefactura, { t: Date.now(), r: revision });
  if (revision.estado === "facturada") errores.push("Ya está facturada en Info Plus.");
  if (revision.estado === "parcial") errores.push("Está facturada en parte. Revísela en Info Plus.");
  const confirmar = (revision.estado === "parecida" || revision.estado === "sin_comprobar") && body.confirmar_revision !== true;
  const listo = errores.length === 0 && faltan.length === 0 && !faltaPago && !confirmar && !falta.size;
  const vista = {
    ok: true, modo: "vista_previa", enviado: false, listo, falta_pago: faltaPago, falta: [...falta],
    revision: { ...revision, confirmar },
    errores, avisos, faltan_imeis: faltan, sin_dato: sinDato,
    aviso_fijo: revision.estado === "sin_comprobar" ? "Confirme en Info Plus que no está facturada" : "",
    regla, puede_descuento: puedeDesc && !conDesc, desc_max: descMax, directa: !!directa, clave,
    resumen: { codprefactura, tienda: TIENDAS[loc] || loc, vendedor: String(p.codempleado ?? ""), vendedor_nombre: vendedorNombre, cliente_nombre: String(p.nombre ?? ""), tipo_venta: NIVELES[String(nivel)] || "Cliente final", nivel, cliente: String(p.codcliente ?? "1"), lineas: detalles.length, subtotal: suma, descuento: rebaja, total, fecha_prefactura: p.fecha, pagado, diferencia },
    pagos: pagosVista.map(({ _cta, ...x }) => x),
    cuentas: cuentas.map((c) => ({ id: c.id, etiqueta: c.etiqueta })),
    cajero: cajero ? opc.cajero!.nombre : "", caja: "Caja " + TIENDAS[loc],
    puede_cambiar: !!(opc.precio || opc.admin), cambios: cam.registro.length,
    lineas: detalles.map((d, i) => ({ codarticulo: d.codarticulo, descripcion: d.descripcion, cantidad: d.cantidad, precio: d.precio, niveles: (artMap.get(d.codarticulo) as any)?.niveles || null, serial: d.serial, precio_antes: lineas[i].precio_antes ?? null, extra: !!lineas[i].extra, corto: cortos.get(d.codarticulo) ?? null })),
    imeis: factura.seriales,
    // La factura completa (con costos) se queda en el servidor; el navegador solo ve lo de arriba.
  };
  return { vista, factura, listo, loc, clave, directa: !!directa, cambios: cam.registro, total, pagosVista: pagosVista.map(({ _cta, ...x }) => ({ ...x, codformadepago: FORMAS[x.forma] })), vendedor: String(p.codempleado ?? "") };
}
