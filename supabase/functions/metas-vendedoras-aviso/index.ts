import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
// 05-dic-2026 · Aviso diario de meta a cada vendedora (dueño: «enviarle diario a cada vendedor cómo va en su meta por WhatsApp»,
// «el horario de las tiendas», «Sí, hazlo así»). Plantilla «bayolcell_meta_vendedora» desde la línea de WhatsApp de su tienda.
// Números: RPC meta_vendedoras_hoy (misma regla que Punto de equilibrio). Bitácora 2026-12-05-1430.
// Modos (body.modo):
//   · 'ver'    (solo admin): lista lo que se mandaría hoy, sin enviar nada.
//   · 'prueba' (solo admin): manda TODOS los mensajes de hoy al teléfono de prueba (metas_aviso_config.telefono_prueba).
//   · 'cron'   (pg_cron cada 15 min): solo si metas_aviso_config.activo; por tienda, entre la apertura y 2 h después.
//     Un renglón por vendedora y día en metas_aviso_envios (clave única) → nunca se manda dos veces.
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const PLANTILLA = "bayolcell_meta_vendedora";
// codlocalidad de Info Plus → sucursal del taller (conta-base.js TIENDAS).
const TIENDA: Record<number, { sucursal: string; nombre: string }> = {
  1: { sucursal: "76ac5921-142b-4264-81c9-784e5affe345", nombre: "Santiago" },
  4: { sucursal: "c3707ce6-357c-4ec9-9b02-6271e72b1165", nombre: "Moca" },
  7: { sucursal: "18b297c2-7f53-4794-a6ca-d9885e9c841f", nombre: "Navarrete" },
};
const dig = (s: unknown) => String(s ?? "").replace(/\D/g, "");
const e164 = (s: unknown) => { const d = dig(s); return d.length === 10 ? "1" + d : d; };
const rd = (n: unknown) => "RD$ " + Math.round(Number(n) || 0).toLocaleString("en-US");
const nombreCorto = (s: unknown) => { const p = String(s ?? "").trim().split(/\s+/)[0] || ""; return p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : ""; };
function ahoraRD() {
  const f = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short" });
  const p: Record<string, string> = {}; f.formatToParts(new Date()).forEach((x) => { p[x.type] = x.value; });
  const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { fecha: `${p.year}-${p.month}-${p.day}`, min: (Number(p.hour) % 24) * 60 + Number(p.minute), dow };
}
const aMin = (hhmm: string) => { const [h, m] = String(hhmm || "").split(":").map(Number); return isNaN(h) ? null : h * 60 + (m || 0); };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const KEY = (Deno.env.get("ZERNIO_API_KEY") || "").trim();
  try {
    const body = await req.json().catch(() => ({}));
    const modo = String(body?.modo ?? "cron");
    if (modo === "ver" || modo === "prueba") {
      const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } }, auth: { persistSession: false } });
      const { data: adm } = await sb.rpc("app_is_admin");
      if (adm !== true) return json({ ok: false, error: "Solo el administrador." }, 403);
    }
    const { data: cfg } = await db.from("metas_aviso_config").select("activo, telefono_prueba").eq("id", 1).maybeSingle();
    if (modo === "cron" && !cfg?.activo) return json({ ok: true, enviados: 0, motivo: "apagado" });
    const ahora = ahoraRD();
    const { data: filas, error: eM } = await db.rpc("meta_vendedoras_hoy", { p_hoy: ahora.fecha });
    if (eM) throw new Error("meta_vendedoras_hoy: " + eM.message);
    const { data: horarios } = await db.from("whatsapp_ia_config").select("sucursal_id, horario_json");
    const { data: sucs } = await db.from("sucursales").select("id, whatsapp");
    const { data: lineas } = await db.from("whatsapp_lineas").select("id, sucursal_id, whatsapp_numero, zernio_account_id").eq("activo", true);
    const lineaDe = (cod: number) => {
      const suc = (sucs || []).find((s: any) => s.id === TIENDA[cod]?.sucursal);
      return (lineas || []).find((l: any) => l.sucursal_id === TIENDA[cod]?.sucursal && l.zernio_account_id && dig(l.whatsapp_numero).endsWith(dig(suc?.whatsapp))) || null;
    };
    const abre = (cod: number) => {
      const h = (horarios || []).find((x: any) => x.sucursal_id === TIENDA[cod]?.sucursal)?.horario_json?.[String(ahora.dow)];
      return h && h.o ? aMin(h.o) : null;
    };
    const mensajes = (filas || []).filter((f: any) => Number(f.meta) > 0).map((f: any) => {
      const lin = lineaDe(Number(f.codlocalidad));
      const valores = [nombreCorto(f.nombre) || "vendedora", rd(f.meta), rd(f.vendido), Math.round((Number(f.avance) || 0) * 100) + " %", rd(f.ayer),
        Number(f.necesita_hoy) > 0 ? rd(f.necesita_hoy) : "RD$ 0 (meta cumplida)"];
      return { cod: Number(f.codlocalidad), tienda: TIENDA[Number(f.codlocalidad)]?.nombre, emp: String(f.codempleado), nombre: f.nombre, telefono: f.telefono ? e164(f.telefono) : "",
        linea: lin, valores, abre: abre(Number(f.codlocalidad)) };
    });
    if (modo === "ver") {
      return json({ ok: true, fecha: ahora.fecha, activo: !!cfg?.activo, prueba: cfg?.telefono_prueba ? "configurado" : null,
        mensajes: mensajes.map((m) => ({ tienda: m.tienda, codempleado: m.emp, nombre: m.nombre, tiene_telefono: !!m.telefono,
          mismo_numero: !!m.telefono && !!m.linea && e164(m.linea.whatsapp_numero) === m.telefono, linea: m.linea?.whatsapp_numero || null,
          abre: m.abre == null ? null : `${String(Math.floor(m.abre / 60)).padStart(2, "0")}:${String(m.abre % 60).padStart(2, "0")}`, valores: m.valores })) });
    }
    const enviar = async (m: any, destino: string) => {
      const r = await fetch("https://zernio.com/api/v1/inbox/conversations", {
        method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ accountId: m.linea.zernio_account_id, participantId: "+" + destino, templateName: PLANTILLA, templateLanguage: "es", templateParams: m.valores }),
        signal: AbortSignal.timeout(20000),
      });
      const d = await r.json().catch(() => null);
      return { ok: r.ok && !!d?.success, detalle: r.ok && d?.success ? null : String(d?.error ?? d?.message ?? r.status).slice(0, 200) };
    };
    const res: any[] = [];
    if (modo === "prueba") {
      const destino = e164(cfg?.telefono_prueba);
      if (destino.length < 11) return json({ ok: false, error: "Falta el teléfono de prueba." }, 400);
      for (const m of mensajes.slice(0, 10)) {
        if (!m.linea) { res.push({ tienda: m.tienda, emp: m.emp, estado: "sin_linea" }); continue; }
        if (e164(m.linea.whatsapp_numero) === destino) { res.push({ tienda: m.tienda, emp: m.emp, estado: "mismo_numero" }); continue; }
        const { data: fila } = await db.from("metas_aviso_envios").insert({ fecha: ahora.fecha, codlocalidad: m.cod, codempleado: m.emp, prueba: true, destino, valores: m.valores }).select("id").single();
        let r; try { r = await enviar(m, destino); } catch (_e) { r = { ok: false, detalle: "sin respuesta (no reintentar)" }; }
        await db.from("metas_aviso_envios").update({ estado: r.ok ? "enviado" : (r.detalle?.startsWith("sin respuesta") ? "dudoso" : "error"), detalle: r.detalle }).eq("id", fila!.id);
        res.push({ tienda: m.tienda, emp: m.emp, estado: r.ok ? "enviado" : "error", detalle: r.detalle });
      }
      return json({ ok: true, modo, resultados: res });
    }
    // cron: solo tiendas abiertas hoy, entre la apertura y 2 h después.
    for (const m of mensajes) {
      if (m.abre == null || ahora.min < m.abre || ahora.min > m.abre + 120) continue;
      const base = { fecha: ahora.fecha, codlocalidad: m.cod, codempleado: m.emp, prueba: false, valores: m.valores };
      let estado = "enviando", destino = m.telefono;
      if (!m.linea) estado = "sin_linea";
      else if (!destino || destino.length < 11) estado = "sin_telefono";
      else if (e164(m.linea.whatsapp_numero) === destino) estado = "mismo_numero";
      const { data: fila, error: eI } = await db.from("metas_aviso_envios").insert({ ...base, destino: destino || null, estado }).select("id").single();
      if (eI) { if (eI.code !== "23505") res.push({ emp: m.emp, error: eI.message }); continue; }   // 23505 = ya se mandó hoy
      if (estado !== "enviando") { res.push({ tienda: m.tienda, emp: m.emp, estado }); continue; }
      let r; try { r = await enviar(m, destino); } catch (_e) { r = { ok: false, detalle: "sin respuesta (no reintentar)" }; }
      await db.from("metas_aviso_envios").update({ estado: r.ok ? "enviado" : (r.detalle?.startsWith("sin respuesta") ? "dudoso" : "error"), detalle: r.detalle }).eq("id", fila.id);
      res.push({ tienda: m.tienda, emp: m.emp, estado: r.ok ? "enviado" : "error" });
    }
    return json({ ok: true, modo, resultados: res });
  } catch (e) {
    console.error("[metas-vendedoras-aviso]", (e as Error)?.message || String(e));
    return json({ ok: false, error: "No se pudo preparar el aviso." }, 500);
  }
});
