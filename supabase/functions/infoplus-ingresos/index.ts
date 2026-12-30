import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { documentosDe, repartirCobros } from "../_shared/cobros-reparto.ts";
// 05/06-dic-2026 · Comisión de vendedoras (dueño: «% sobre las ventas al contado y los ingresos»; el cobro cuenta para la
// vendedora que VENDIÓ). SOLO LECTURA: GET api/ingreso (cobros de ventas a crédito) del rango.
// · Permiso: app_puede_contabilidad (admin, dueño o Contabilidad), el mismo de Punto de equilibrio.
// · Fecha del cobro = FechaDocumento (FechaTransaccion es la fecha de la factura; verificado 05-dic con noviembre).
// · 28-dic-2026: Info Plus repite el recibo por cada factura que paga; ahora cuenta una vez, repartido (_shared/cobros-reparto.ts).
// · La clave de Info Plus nunca sale de aquí.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const esFecha = (s: unknown) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const BASE = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), CLAVE = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  const redact = (s: string) => CLAVE ? String(s).split(CLAVE).join("***") : String(s);
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
    const { data: puede, error: eP } = await sb.rpc("app_puede_contabilidad");
    if (eP || puede !== true) return json({ ok: false, error: "Sin permiso." }, 403);
    let body: any = {}; try { body = await req.json(); } catch (_e) { body = {}; }
    const desde = body?.desde, hasta = body?.hasta;
    if (!esFecha(desde) || !esFecha(hasta) || desde > hasta) return json({ ok: false, error: "Fechas no válidas." }, 400);
    if ((Date.parse(hasta) - Date.parse(desde)) / 864e5 > 93) return json({ ok: false, error: "Máximo 3 meses." }, 400);
    const r = await fetch(`https://apicliente.infoplusplatinum.com/api/ingreso?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}&fechainicial=${desde}&fechafinal=${hasta}`);
    const j: any = JSON.parse(await r.text());
    if (!r.ok || (j && j.status && j.status !== 200)) throw new Error("Info Plus respondió " + (j?.message || r.status));
    const d: any[] = Array.isArray(j?.data) ? j.data : [];
    const dentro = d.filter((x) => { const f = String(x?.FechaDocumento ?? "").slice(0, 10); return f >= desde && f <= hasta; });
    // La vendedora de cada factura sale de la copia de ventas (la misma de «Contado»). Si no se puede leer, no se adivina.
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), docs = documentosDe(dentro), vende: Record<string, string> = {};
    for (let i = 0; i < docs.length; i += 40) {
      const { data: v, error: eV } = await db.from("infoplus_ventas").select("factura_id, codempleado").in("factura_id", docs.slice(i, i + 40)).limit(1000);
      if (eV || (v || []).length >= 1000) throw new Error("no se leyeron las facturas");
      for (const f of (v || []) as any[]) if (f.codempleado) vende[String(f.factura_id)] = String(f.codempleado);
    }
    const cobros = repartirCobros(dentro, vende);
    return json({ ok: true, desde, hasta, cobros });
  } catch (e) {
    console.error("[infoplus-ingresos]", redact((e as Error)?.message || String(e)));
    return json({ ok: false, error: "No se pudo leer Info Plus." }, 502);
  }
});
