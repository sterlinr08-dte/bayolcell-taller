import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
// 05-dic-2026 (dueño: «la 1 y la 4»; «Esther es la vendedora y Yeilin la cajera; quien comisiona es la vendedora»).
// Ventas por vendedora desde Info Plus. SOLO LECTURA: GET api/factura + api/notacredito + api/vendedor + api/almacen.
// · Solo administrador (app_is_admin con la sesión de quien llama). La clave de Info Plus nunca sale de aquí.
// · api/factura viene por RENGLÓN: FacturaID, FechaFactura, codempleado (= vendedora), codempleado3 (= cajera),
//   codlocalidad (= código de almacén/sucursal), CategoriaProducto, PrecioVenta × CantidadProducto, MontoCostos (costo del renglón).
// · Las devoluciones (api/notacredito) NO salen restadas de api/factura (verificado 05-dic): se devuelven aparte con la factura
//   original (CodigoFactura) para restarlas a su vendedora. Margen devuelto = MargeBrutoItem.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const esFecha = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
const r2 = (n: number) => Math.round(n * 100) / 100;
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const BASE = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), CLAVE = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  const redact = (s: string) => CLAVE ? String(s).split(CLAVE).join("***") : String(s);
  try {
    const auth = req.headers.get("Authorization") || "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: esAdmin, error: eA } = await sb.rpc("app_is_admin");
    if (eA || esAdmin !== true) return json({ ok: false, error: "Solo el administrador puede ver las ventas." }, 403);
    let body: any = {}; try { body = await req.json(); } catch (_e) { body = {}; }
    const desde = body?.desde, hasta = body?.hasta;
    if (!esFecha(desde) || !esFecha(hasta) || desde > hasta) return json({ ok: false, error: "Fechas no válidas." }, 400);
    if ((Date.parse(hasta) - Date.parse(desde)) / 864e5 > 92) return json({ ok: false, error: "Máximo 3 meses." }, 400);
    const pedir = async (ruta: string, fechas: boolean) => {
      const r = await fetch(`https://apicliente.infoplusplatinum.com/api/${ruta}?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}` + (fechas ? `&fechainicial=${desde}&fechafinal=${hasta}` : ""));
      const j: any = JSON.parse(await r.text());
      if (!r.ok || (j && j.status && j.status !== 200)) throw new Error("Info Plus respondió " + (j?.message || r.status));
      return Array.isArray(j?.data) ? j.data : (Array.isArray(j) ? j : []);
    };
    const [fac, nc, ven, alm] = await Promise.all([pedir("factura", true), pedir("notacredito", true).catch(() => null), pedir("vendedor", false).catch(() => []), pedir("almacen", false).catch(() => [])]);
    const vendedores: Record<string, string> = {}; (ven as any[]).forEach((x) => { vendedores[String(x.codempleado)] = String(x.nombre ?? "").trim(); });
    const sucursales: Record<string, string> = {}; (alm as any[]).forEach((x) => { sucursales[String(x.codalmacen)] = String(x.descripcion ?? "").trim(); });
    // Renglón compacto: [factura, fecha, vendedora, cajera, sucursal, categoría, venta, costo]
    const lineas = (fac as any[]).map((x) => [String(x.FacturaID ?? ""), String(x.FechaFactura ?? "").slice(0, 10), String(x.codempleado ?? ""), String(x.codempleado3 ?? ""),
      String(x.codlocalidad ?? ""), String(x.CategoriaProducto ?? "").trim() || "Otros", r2((Number(x.PrecioVenta) || 0) * (Number(x.CantidadProducto) || 0)), r2(Number(x.MontoCostos) || 0)]);
    // Vendedora de cada devolución = la de su factura original. Si esa factura es de antes del período, se busca su día (máx. 10 días).
    const vendDe: Record<string, string> = {}; lineas.forEach((l) => { if (!vendDe[l[0] as string]) vendDe[l[0] as string] = l[2] as string; });
    const faltan = [...new Set(((nc || []) as any[]).filter((x) => !vendDe[String(x.CodigoFactura ?? "")]).map((x) => String(x.Expiracion_FechaFActura ?? "").slice(0, 10)).filter(esFecha))].slice(0, 10);
    await Promise.all(faltan.map(async (d) => {
      try {
        const r = await fetch(`https://apicliente.infoplusplatinum.com/api/factura?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}&fechainicial=${d}&fechafinal=${d}`);
        const j: any = JSON.parse(await r.text()); (Array.isArray(j?.data) ? j.data : []).forEach((x: any) => { const id = String(x.FacturaID ?? ""); if (id && !vendDe[id]) vendDe[id] = String(x.codempleado ?? ""); });
      } catch (_e) { /* queda sin vendedora */ }
    }));
    const devoluciones = nc === null ? null : (nc as any[]).map((x) => { const f = String(x.CodigoFactura ?? ""); return { factura: f, vendedora: vendDe[f] || "",
      fecha: String(x.Expiracion_FechaLLegadaDevolucion ?? "").slice(0, 10), monto: r2(Number(x.MontoItem) || 0), margen: r2(Number(x.MargeBrutoItem) || 0) }; });
    return json({ ok: true, generado: new Date().toISOString(), desde, hasta, vendedores, sucursales, lineas, devoluciones });
  } catch (e) {
    console.error("[infoplus-ventas]", redact((e as Error)?.message || String(e)));
    return json({ ok: false, error: "No se pudo leer Info Plus. Intente de nuevo." }, 502);
  }
});
