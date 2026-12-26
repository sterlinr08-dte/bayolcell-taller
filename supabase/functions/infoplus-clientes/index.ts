import { createClient } from "jsr:@supabase/supabase-js@2";
import { API, loginInfoPlus } from "../_shared/infoplus-movil.ts";
import { nivelCliente } from "../_shared/cliente-nivel.ts";
import { leerConReintentos } from "../_shared/reintentar.ts";

// Devuelve la lista de clientes de Info Plus (GET /cliente). Trim a base/clave; redacta la clave en errores.
// Nota (19-oct-2026): Info Plus solo manda codcliente, nombre, cedula, rnc, telefono, fechacreacion y direccion;
// NO trae el nivel de precio. 24-dic-2026: con { nivel_de: "<código>" } contesta el de ese cliente (_shared/cliente-nivel.ts).
// Pide sesión del taller, como las demás funciones.
Deno.serve(async (req: Request) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const sesion = createClient(Deno.env.get('SUPABASE_URL') || '', Deno.env.get('SUPABASE_ANON_KEY') || '', { global: { headers: { Authorization: req.headers.get('Authorization') || '' } }, auth: { persistSession: false } });
  const { data: yo } = await sesion.rpc('app_actor_identity');
  if (!(Array.isArray(yo) ? yo[0] : yo)?.actor_type) return new Response(JSON.stringify({ ok: false, error: 'Inicie sesión.' }), { status: 401, headers: cors });
  const pide = String((await req.json().catch(() => ({})))?.nivel_de ?? '').replace(/\D/g, '');
  if (pide) {
    if (pide === '1') return new Response(JSON.stringify({ ok: true, nivel: 1 }), { headers: cors });
    const nivel = await leerConReintentos(async () => { const tk = await loginInfoPlus(); if (!tk) throw new Error('login'); return nivelCliente(API, tk, pide); });
    return new Response(JSON.stringify(nivel > 0 ? { ok: true, nivel } : { ok: false, sin_nivel: nivel < 0, error: nivel < 0 ? 'El cliente no tiene precio en Info Plus.' : 'No se pudo leer el precio del cliente.' }), { headers: cors });
  }
  const BASE = (Deno.env.get('INFOPLUS_BASE') || '').trim();
  const CLAVE = (Deno.env.get('INFOPLUS_CLAVE') || '').trim();
  const redact = (s: string) => { let o = s || ''; if (CLAVE) o = o.split(CLAVE).join('***'); return o; };
  try {
    const url = `https://apicliente.infoplusplatinum.com/api/cliente?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}`;
    const r = await fetch(url);
    const txt = redact(await r.text());
    let data: any; try { data = JSON.parse(txt); } catch { return new Response(JSON.stringify({ ok: false, error: 'Respuesta no válida de Info Plus.' }), { headers: cors }); }
    if (data && typeof data.message === 'string' && data.status && data.status !== 200) {
      return new Response(JSON.stringify({ ok: false, error: String(data.message).slice(0, 160) }), { headers: cors });
    }
    const arr = (data && (data.data || data.Data)) || (Array.isArray(data) ? data : []);
    const clientes = (Array.isArray(arr) ? arr : []).map((c: any) => ({
      codcliente: String(c.codcliente ?? '').trim(),
      nombre: String(c.nombre ?? '').trim(),
      cedula: String(c.cedula ?? '').trim(),
      rnc: String(c.rnc ?? '').trim(),
      telefono: String(c.telefono ?? '').trim()
    })).filter((c: any) => c.codcliente);
    return new Response(JSON.stringify({ ok: true, clientes }), { headers: cors });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: redact(String((e as any)?.message || e)) }), { status: 500, headers: cors });
  }
});
