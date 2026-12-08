import "jsr:@supabase/functions-js/edge-runtime.d.ts";
// 08-dic-2026 · Cambia el ARTÍCULO al que pertenece un IMEI (serie) en Info Plus: POST /api/serie (método nuevo de Dagoberto).
// Cuerpo: { seriales: [{ numero: "<IMEI>", codarticulo: <código> }] }. Info Plus no acepta la entrada de un IMEI en un artículo
// distinto del que tiene registrado; con esto se cambia primero y después la entrada funciona.
// Mismos permisos que infoplus-ajuste-crear (admin, «estado_despachar» o «piezas_aprobar_extra»). La clave nunca sale de aquí.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const SB_URL = Deno.env.get("SUPABASE_URL");
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZraHdkdmp0b3dyaGtocWF2bnZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzMzIwMzUsImV4cCI6MjA5NDkwODAzNX0.t1Vb8peJbT_9F7S3UajxvqklVl3fLm8nytZT02UIzPI";
async function _rpc(req: Request, fn: string, params: Record<string, unknown> = {}) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth) return false;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_ANON, Authorization: auth }, body: JSON.stringify(params) });
    if (!r.ok) return false;
    return (await r.json()) === true;
  } catch (_e) { return false; }
}
async function autorizado(req: Request) {
  return (await _rpc(req, "app_is_admin")) || (await _rpc(req, "app_puede_fin", { perm: "estado_despachar" })) || (await _rpc(req, "app_puede_fin", { perm: "piezas_aprobar_extra" }));
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ ok: false, error: "Use POST" }, 405);
  if (!(await autorizado(req))) return json({ ok: false, error: "No tiene permiso para cambiar artículos en Info Plus." }, 403);
  const clave = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  const basedatos = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim();
  if (!clave) return json({ ok: false, error: "No hay INFOPLUS_CLAVE configurada" }, 400);
  let body: any = {}; try { body = await req.json(); } catch (_e) {}
  const lista = Array.isArray(body?.seriales) ? body.seriales : [];
  if (!lista.length || lista.length > 50) return json({ ok: false, error: "Mande entre 1 y 50 seriales" }, 400);
  const seriales: { numero: string; codarticulo: number }[] = [];
  for (const s of lista) {
    const numero = String(s?.numero ?? "").replace(/\D/g, "");
    const codarticulo = parseInt(String(s?.codarticulo ?? "").replace(/\D/g, ""), 10);
    if (numero.length < 14 || numero.length > 17 || !codarticulo) return json({ ok: false, error: "Serial o artículo inválido" }, 400);
    seriales.push({ numero, codarticulo });
  }
  const url = `https://apicliente.infoplusplatinum.com/api/serie?basedatos=${encodeURIComponent(basedatos)}&clave=${encodeURIComponent(clave)}`;
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seriales }) });
    const txt = await r.text();
    let data: any = null; try { data = JSON.parse(txt); } catch (_e) {}
    const ok = r.ok && !(data && typeof data === "object" && data.status && data.status !== 200);
    // Se anota lo que responde Info Plus (sin la dirección ni la clave) para poder leer el primer uso real.
    console.log("serie", JSON.stringify({ http: r.status, ok, n: seriales.length, art: seriales[0].codarticulo, resp: txt.slice(0, 300) }));
    return json({ ok, status: r.status, respuesta: data !== null ? data : txt.slice(0, 500) });
  } catch (e) { return json({ ok: false, error: String(e).slice(0, 200) }); }
});
