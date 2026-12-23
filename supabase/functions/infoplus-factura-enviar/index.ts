import { createClient } from "jsr:@supabase/supabase-js@2";
// 01-dic-2026 · ENVÍO REAL de una factura a Info Plus desde la pantalla «Facturar» de la cajera (paso 2 del plan de caja).
// Dueño: «Ok, empieza el paso 2 y 3» y eligió «A · Todo listo, envío apagado».
//
// INTERRUPTOR: solo envía si el secreto del servidor INFOPLUS_FACTURA_ENVIO vale exactamente «encendido».
// Si no existe o vale otra cosa, está APAGADO: contesta 423 y no escribe nada (ni bloqueo ni registro).
// Encenderlo requiere: (1) las respuestas de Dagoberto (cómo marca la prefactura facturada, NCF, campo de la cajera,
// si entra al arqueo) y (2) el OK expreso del dueño para una primera factura de prueba. Cada factura gasta un NCF real.
//
// Cuando esté encendido:
// - Rearma TODO en el servidor desde Info Plus con el mismo armado de la vista previa (../_shared/factura-armar.ts).
// - La cajera sale de su sesión (JWT), nunca del cuerpo de la petición.
// - Bloqueo: fila «enviando» en caja_facturas con índice único por prefactura. Si ya hay un envío vivo, no envía.
// - Info Plus rechaza claro (4xx) → «rechazada» y se libera el bloqueo. Sin respuesta clara (tiempo agotado, 5xx,
//   respuesta ilegible) → «dudosa»: el bloqueo se queda hasta revisarlo a mano, porque la API no puede anular.
// - Aviso (no bloqueo) si la referencia de una transferencia ya se usó en otra factura del taller.
// - 23-dic-2026: antes de enviar se vuelve a leer en Info Plus si la prefactura ya se facturó (_shared/prefactura-estado.ts).
import { armarFactura, cors, json, SB_URL, SB_ANON, API, loginInfoPlus, hoyRD } from "../_shared/factura-armar.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ ok: false, error: "Inicie sesión." }, 401);
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm } = await caller.rpc("app_is_admin");
  const { data: per } = adm === true ? { data: true } : await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar" });
  if (per !== true) return json({ ok: false, error: "No tiene permiso para facturar prefacturas (cajera)." }, 403);

  // Interruptor (falla cerrado).
  if ((Deno.env.get("INFOPLUS_FACTURA_ENVIO") || "").trim() !== "encendido") {
    return json({ ok: false, apagado: true, error: "El envío real a Info Plus todavía está apagado. Falta la confirmación de Dagoberto y el OK del dueño para la primera factura. Facture esta prefactura en Info Plus." }, 423);
  }

  const body = await req.json().catch(() => ({}));
  const tk = await loginInfoPlus();
  const { data: perPrecio } = adm === true ? { data: true } : await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar_precio" });
  const arm = await armarFactura(body, tk, { fresca: true, precio: perPrecio === true, admin: adm === true });
  if (arm.falla) return json(arm.falla, arm.status);
  if (!arm.listo) return json({ ok: false, error: "La factura no está lista.", errores: arm.vista.errores, faltan_imeis: arm.vista.faltan_imeis, falta_pago: arm.vista.falta_pago, falta: arm.vista.falta, revision: arm.vista.revision }, 422);

  // Quién cobra: de la sesión.
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: idn } = await caller.rpc("app_actor_identity");
  const yo = Array.isArray(idn) ? idn[0] : idn;
  let nombre = "";
  if (yo?.actor_type === "tecnico" && yo?.actor_ref_id) {
    const { data: t } = await sb.from("tecnicos").select("nombre").eq("id", yo.actor_ref_id).maybeSingle();
    nombre = String(t?.nombre || "");
  } else nombre = "Administrador";

  // Referencias de transferencia ya usadas en otra factura del taller: aviso, no bloqueo (una transferencia puede pagar dos).
  const refs = arm.pagosVista.filter((x: any) => x.forma === "transferencia");
  if (refs.length && body.confirmar_referencia !== true) {
    for (const x of refs) {
      const { data: rep } = await sb.from("caja_factura_pagos").select("factura_id, caja_facturas!inner(codprefactura, estado)").eq("forma", "transferencia").eq("cuenta_ult4", String(x.cuenta).slice(0, 4)).eq("referencia", x.referencia).in("caja_facturas.estado", ["enviando", "enviada", "dudosa"]).limit(1);
      if (rep && rep.length) return json({ ok: false, confirmar: "referencia", error: `La referencia ${x.referencia} (${x.banco}) ya se usó en la prefactura ${(rep[0] as any).caja_facturas.codprefactura}. Si es la misma transferencia pagando dos prefacturas, confirme.` }, 409);
    }
  }

  // Bloqueo.
  const { fecha } = hoyRD();
  const { data: fila, error: eIns } = await sb.from("caja_facturas").insert({
    codprefactura: arm.factura.codprefactura, codlocalidad: Number(arm.loc), fecha, estado: "enviando", total: arm.total,
    vendedor_cod: arm.vendedor, cajera_tipo: yo?.actor_type || null, cajera_id: yo?.actor_ref_id || null, cajera_nombre: nombre,
  }).select("id").single();
  if (eIns) {
    if ((eIns as any).code === "23505") return json({ ok: false, error: `La prefactura ${arm.factura.codprefactura} ya se facturó o se está facturando desde el taller.` }, 409);
    return json({ ok: false, error: "No se pudo registrar la factura. No se envió nada." }, 500);
  }
  const { error: ePag } = await sb.from("caja_factura_pagos").insert(arm.pagosVista.map((x: any, i: number) => ({
    factura_id: fila.id, orden: i + 1, forma: x.forma, codformadepago: x.codformadepago, monto: x.monto,
    cuenta_ult4: x.cuenta ? String(x.cuenta).slice(0, 4) : null, banco: x.banco || null, referencia: x.referencia || null, detalle: x.detalle || null, tipo: x.tipo || null, confirmado: x.confirmado === true,
  })));
  if (ePag) {
    await sb.from("caja_facturas").update({ estado: "rechazada", error: "No se pudieron guardar los pagos; no se envió.", actualizado_en: new Date().toISOString() }).eq("id", fila.id);
    return json({ ok: false, error: "No se pudieron guardar los pagos. No se envió nada." }, 500);
  }

  // Quién cambió qué (precio, nivel o artículos). Si no se puede anotar, no se envía.
  if (arm.cambios.length) {
    const { error: eCam } = await sb.from("caja_factura_cambios").insert(arm.cambios.map((x: any) => ({ factura_id: fila.id, ...x, actor_tipo: yo?.actor_type || null, actor_id: yo?.actor_ref_id || null, actor_nombre: nombre })));
    if (eCam) {
      await sb.from("caja_facturas").update({ estado: "rechazada", error: "No se pudieron anotar los cambios; no se envió.", actualizado_en: new Date().toISOString() }).eq("id", fila.id);
      return json({ ok: false, error: "No se pudieron anotar los cambios. No se envió nada." }, 500);
    }
  }

  // Envío.
  const marcar = (cambios: Record<string, unknown>) => sb.from("caja_facturas").update({ ...cambios, actualizado_en: new Date().toISOString() }).eq("id", fila.id);
  let status = 0, texto = "";
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
    const r = await fetch(API + "Factura", { method: "POST", headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: JSON.stringify(arm.factura), signal: ctl.signal });
    clearTimeout(t); status = r.status; texto = await r.text();
  } catch (e) {
    await marcar({ estado: "dudosa", error: "Info Plus no contestó a tiempo: " + String((e as Error)?.message || e).slice(0, 200) });
    return json({ ok: false, dudosa: true, error: "Info Plus no contestó a tiempo. NO la vuelva a facturar: revise en Info Plus si la factura se creó y avise al administrador." }, 504);
  }
  let j: any = null; try { j = JSON.parse(texto); } catch (_e) { /* se guarda el texto */ }
  const d = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  const codfactura = String(d?.codfactura ?? d?.CodFactura ?? "").trim();
  if (status >= 200 && status < 300 && codfactura) {
    await marcar({ estado: "enviada", codfactura, ncf: String(d?.ncf ?? d?.NCF ?? "") || null, respuesta: j, enviado_en: new Date().toISOString() });
    // La prefactura del taller queda «Facturada» y ya no se edita. Si no se puede marcar, la factura sigue siendo buena.
    const { error: eMar } = await sb.from("recepcion_prefacturas").update({ estado: "facturada" }).eq("codprefactura", arm.factura.codprefactura);
    if (eMar) console.error("[infoplus-factura-enviar] no se marcó la prefactura");
    return json({ ok: true, enviado: true, codfactura, ncf: d?.ncf ?? null });
  }
  if (status >= 400 && status < 500) {
    await marcar({ estado: "rechazada", respuesta: j ?? { texto: texto.slice(0, 2000) }, error: `Info Plus rechazó (${status})` });
    return json({ ok: false, error: `Info Plus rechazó la factura: ${String(j?.Message || j?.message || j?.error || texto).slice(0, 300)}` }, 422);
  }
  await marcar({ estado: "dudosa", respuesta: j ?? { texto: texto.slice(0, 2000) }, error: `Respuesta no clara de Info Plus (${status})` });
  return json({ ok: false, dudosa: true, error: "Info Plus contestó algo que no se entiende. NO la vuelva a facturar: revise en Info Plus y avise al administrador." }, 502);
});
