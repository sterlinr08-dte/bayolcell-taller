import { createClient } from "jsr:@supabase/supabase-js@2";
// 23-dic-2026 · Lista de prefacturas pendientes para la pantalla «Facturar» de la cajera. SOLO LECTURA (GET) de Info Plus.
// Incluye las hechas directo en Info Plus. Etapa 1: Navarrete (7), últimos 15 días, las 20 más nuevas.
// · Permiso «ventas_facturar» o administrador, revisado con la sesión de quien llama.
// · Quita las que el taller ya mandó. Marca «revisar» si hay una venta parecida (ver _shared/prefactura-estado.ts).
// · Nunca devuelve costos, teléfonos, cédulas ni el código del cliente.
import { API, cors, detallePrefactura, hoyRD, json, loginInfoPlus, SB_ANON, SB_URL } from "../_shared/factura-armar.ts";
import { ANTES_FAC, type Detalle, lectorConsulta, parecidaSinDueno, sinFacturar, sumarDias, ventasParecidas } from "../_shared/prefactura-estado.ts";
const TIENDA = "7", DIAS = 15, MAX = 20;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ ok: false, error: "Inicie sesión." }, 401);
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm } = await caller.rpc("app_is_admin");
  const { data: per } = adm === true ? { data: true } : await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar" });
  if (per !== true) return json({ ok: false, error: "No tiene permiso para facturar." }, 403);
  try {
    const { fecha: hoy } = hoyRD(), desde = sumarDias(hoy, -DIAS);
    const leer = lectorConsulta((Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), (Deno.env.get("INFOPLUS_CLAVE") || "").trim());
    const larga = leer("factura", sumarDias(desde, -ANTES_FAC), hoy).catch(() => null);   // solo para el cruce: si falla, la lista sigue
    const [pre, fac, tk] = await Promise.all([leer("Prefactura", desde, hoy), leer("factura", desde, hoy), loginInfoPlus()]), facL = await larga;
    if (!tk) throw new Error("sin entrada");
    const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: mias, error } = await sb.from("caja_facturas").select("codprefactura").in("estado", ["enviando", "enviada", "dudosa"]).gte("fecha", desde);
    if (error) throw error;
    const hechas = new Set((mias || []).map((x: any) => String(x.codprefactura)));
    const todas = sinFacturar(pre, TIENDA).filter((c) => !hechas.has(c)), cods = todas.slice(0, MAX);
    const H = { headers: { Authorization: "Bearer " + tk } };
    const get = async (ruta: string): Promise<any[]> => { const j: any = await (await fetch(API + ruta, { ...H, signal: AbortSignal.timeout(20000) })).json(); return Array.isArray(j?.Data) ? j.Data : j?.Data ? [j.Data] : []; };
    const emp = new Map((await get("Empleado?inactivo=false").catch(() => [])).map((e: any) => [String(e.codempleado), String(e.nombre || "").trim()]));
    // Cada prefactura se pide una sola vez, aunque sirva para varias.
    const pedidas = new Map<string, ReturnType<Detalle>>(), leerUna = detallePrefactura(tk);
    const detalle: Detalle = (c) => { if (!pedidas.has(c)) pedidas.set(c, leerUna(c)); return pedidas.get(c)!; };
    const filas = (await Promise.all(cods.map(async (cod) => {
      const p: any = (await get("PreFactura?buscaruno=true&codprefactura=" + cod).catch(() => []))[0];
      const lineas: any[] = Array.isArray(p?.detallesPreFactura) ? p.detallesPreFactura : [];
      if (!lineas.length) return null;
      const b = { loc: TIENDA, vendedor: String(p.codempleado ?? ""), desde: String(p.fecha || "").slice(0, 10), lineas }, [primera] = ventasParecidas(fac, b);
      const v = primera && facL ? await parecidaSinDueno(facL, pre, b, detalle).catch(() => primera) : primera;
      return { codprefactura: cod, fecha: String(p.fecha || "").slice(0, 10), hora: String(p.hora || "").slice(0, 5), total: Number(p.total || 0), credito: !!p.credito,
        cliente: String(p.codcliente ?? "1") === "1" ? "" : String(p.nombre || "").trim(), vendedor: emp.get(String(p.codempleado ?? "")) || "",
        articulo: String(lineas[0].descripcion || "").trim(), articulos: lineas.length, revisar: v ? v.factura : "" };
    }))).filter(Boolean);
    return json({ ok: true, tienda: "Navarrete", dias: DIAS, hay_mas: todas.length > MAX, sin_leer: cods.length - filas.length, prefacturas: filas });
  } catch (_e) {
    console.error("[infoplus-prefacturas-pendientes] no se pudo leer");
    return json({ ok: false, error: "No se pudo leer Info Plus." }, 502);
  }
});
