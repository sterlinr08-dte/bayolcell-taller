import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { filasCobros, hoyRD, listaCobros, rangoCobros } from "../_shared/cobros-copia.ts";
// 01-ene-2027 · Guarda cada madrugada en infoplus_cobros los cobros de ventas a crédito (GET api/ingreso, SOLO LECTURA de Info Plus).
// · Solo la tarea programada, con el token de Vault en «x-sync-token» (el mismo de infoplus-ventas-sync). Se publica con verify_jwt = false.
// · infoplus-ingresos y la pantalla «Ventas por vendedora» siguen igual.
// · La respuesta no lleva montos. La clave de Info Plus nunca sale de aquí.
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "no autorizado" }, 401);
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = req.headers.get("x-sync-token") || "";
  const { data: vale } = token.length >= 32 ? await db.rpc("app_token_valido", { p_nombre: "ventas_sync_token", p_token: token }) : { data: false };
  if (vale !== true) return json({ ok: false, error: "no autorizado" }, 401);
  const BASE = (Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), CLAVE = (Deno.env.get("INFOPLUS_CLAVE") || "").trim();
  const limpio = (e: unknown) => { let s = String((e as Error)?.message || e); for (const k of [CLAVE, encodeURIComponent(CLAVE)]) if (k) s = s.split(k).join("***"); return s.slice(0, 200); };
  let r: { desde: string; hasta: string };
  try { r = rangoCobros(await req.json().catch(() => ({})), hoyRD()); } catch (e) { return json({ ok: false, error: limpio(e) }, 400); }
  try {
    const q = await fetch(`https://apicliente.infoplusplatinum.com/api/ingreso?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}&fechainicial=${r.desde}&fechafinal=${r.hasta}`, { signal: AbortSignal.timeout(90000) });
    const filas = filasCobros(listaCobros(q.ok, await q.json()), r.desde, r.hasta);
    const { data, error } = await db.rpc("infoplus_cobros_guardar", { p_desde: r.desde, p_hasta: r.hasta, p_filas: filas });
    if (error) throw new Error(error.message);
    return json({ ok: true, ...r, recibos: data?.recibos });
  } catch (e) {
    console.error("[infoplus-cobros-sync]", limpio(e));
    await db.from("infoplus_cobros_log").insert({ ok: false, ...r, error: limpio(e) });
    return json({ ok: false, error: "No se guardó." }, 502);
  }
});
