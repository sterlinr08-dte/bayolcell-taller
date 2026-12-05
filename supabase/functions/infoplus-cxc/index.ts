import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
// 05-dic-2026 (dueño: «la 1 y la 4, empieza con cuentas por cobrar»). Cuentas por cobrar de clientes desde Info Plus.
// · SOLO LECTURA: GET api/cxc (actual, con balance pendiente) + GET api/cliente (teléfono). Nunca escribe en Info Plus.
// · Solo administrador (app_is_admin con la sesión de quien llama). La clave de Info Plus nunca sale de aquí.
// · Info Plus NO manda número de factura, sucursal ni cobrador en cxc (verificado 05-dic): se agrupa por cliente.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const BASE = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), CLAVE = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  const redact = (s: string) => CLAVE ? String(s).split(CLAVE).join("***") : String(s);
  try {
    const auth = req.headers.get("Authorization") || "";
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: esAdmin, error: eA } = await sb.rpc("app_is_admin");
    if (eA || esAdmin !== true) return json({ ok: false, error: "Solo el administrador puede ver las cuentas por cobrar." }, 403);
    const pedir = async (ruta: string) => {
      const r = await fetch(`https://apicliente.infoplusplatinum.com/api/${ruta}?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}`);
      const j: any = JSON.parse(await r.text());
      if (!r.ok || (j && j.status && j.status !== 200)) throw new Error("Info Plus respondió " + (j?.message || r.status));
      return Array.isArray(j?.data) ? j.data : (Array.isArray(j) ? j : []);
    };
    const [cxc, clientes] = await Promise.all([pedir("cxc"), pedir("cliente").catch(() => [])]);
    const tel: Record<string, string> = {};
    (clientes as any[]).forEach((c) => { const k = String(c.codcliente ?? "").trim(); if (k) tel[k] = String(c.telefono ?? "").trim(); });
    const docs = (cxc as any[]).filter((x) => (Number(x.Balance) || 0) > 0.005).map((x) => ({
      cliente: String(x.CodigoCliente ?? "").trim(), nombre: String(x.NombreCliente ?? "").trim(),
      vendedor: String(x.NombreVendedor ?? "").trim(), codvendedor: String(x.CodigoVendedor ?? "").trim(),
      fecha: String(x.FechaTransaccion ?? "").slice(0, 10), vence: String(x.FechaVencimiento ?? "").slice(0, 10),
      dias: Number(x.DiasVencimiento ?? x.DiasFactura ?? 0) || 0, monto: Number(x.Monto) || 0, balance: Number(x.Balance) || 0,
      tipo: String(x.NombreTipoTransaccion ?? "").trim(), moneda: String(x.Moneda ?? "").trim() }));
    docs.forEach((d) => { (d as any).telefono = tel[d.cliente] || ""; });
    return json({ ok: true, generado: new Date().toISOString(), docs });
  } catch (e) {
    console.error("[infoplus-cxc]", redact((e as Error)?.message || String(e)));
    return json({ ok: false, error: "No se pudo leer Info Plus. Intente de nuevo." }, 502);
  }
});
