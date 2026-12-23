import { createClient } from "jsr:@supabase/supabase-js@2";
// 23-dic-2026 · Lista de empleados de Info Plus para la ficha del empleado (dueño: «elegir obligatoriamente el código»).
// SOLO LECTURA (GET). Solo administradores, igual que guardar empleados. Devuelve código y nombre, nada más.
import { API, cors, json, loginInfoPlus, SB_ANON, SB_URL } from "../_shared/factura-armar.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ ok: false, error: "Inicie sesión." }, 401);
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm, error } = await caller.rpc("app_is_admin");
  if (error || adm !== true) return json({ ok: false, error: "Solo administradores." }, 403);
  try {
    const tk = await loginInfoPlus();
    if (!tk) throw new Error("sin entrada");
    const r = await fetch(API + "Empleado?inactivo=false", { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(20000) });
    const j: any = await r.json();
    const vistos = new Set<string>();
    const empleados = (Array.isArray(j?.Data) ? j.Data : [])
      .map((e: any) => ({ codigo: String(e.codempleado ?? "").trim(), nombre: String(e.nombre ?? "").trim() }))
      .filter((e: any) => Number(e.codigo) > 0 && !vistos.has(e.codigo) && vistos.add(e.codigo))
      .sort((a: any, b: any) => a.nombre.localeCompare(b.nombre, "es"));
    if (!empleados.length) throw new Error("lista vacía");   // una lista vacía es un fallo, no «no hay empleados»
    return json({ ok: true, empleados });
  } catch (e) {
    console.error("infoplus-empleados", (e as Error)?.message);
    return json({ ok: false, error: "Info Plus no respondió." }, 502);
  }
});
