import { createClient } from "jsr:@supabase/supabase-js@2";
// 01-dic-2026 · ENVÍO REAL de una factura a Info Plus desde la pantalla «Facturar» de la cajera (paso 2 del plan de caja).
// Dueño: «Ok, empieza el paso 2 y 3» y eligió «A · Todo listo, envío apagado».
//
// INTERRUPTOR: solo envía si el secreto del servidor INFOPLUS_FACTURA_ENVIO vale exactamente «encendido».
// Si no existe o vale otra cosa, está APAGADO: contesta 423 y no escribe nada (ni bloqueo ni registro).
// 23-dic-2026: INFOPLUS_FACTURA_PRUEBA_DUENO lo abre solo para la cuenta del dueño (envioAbierto).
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
// - 24-dic-2026: Info Plus crea la factura sin decir el número → se busca solo (_shared/factura-respuesta.ts). Un error dentro de
//   un 200 pasa a «rechazada» solo si se comprueba que no quedó ninguna factura; si no, sigue «dudosa».
// - 23-dic-2026: antes de enviar se vuelve a leer en Info Plus si la prefactura ya se facturó (_shared/prefactura-estado.ts).
import { armarFactura, cors, json, SB_URL, SB_ANON, API, loginInfoPlus, hoyRD } from "../_shared/factura-armar.ts";
import { envioAbierto, quienCobra } from "../_shared/factura-cajero.ts";
import { buscarNumero, lectorFactura, leerRespuesta } from "../_shared/factura-respuesta.ts";
import { estadoPorCantidad, lectorConsulta, sumarDias } from "../_shared/prefactura-estado.ts";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+/i.test(auth)) return json({ ok: false, error: "Inicie sesión." }, 401);
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm } = await caller.rpc("app_is_admin");
  const { data: per } = adm === true ? { data: true } : await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar" });
  if (per !== true) return json({ ok: false, error: "No tiene permiso para facturar." }, 403);

  // Quién cobra: de la sesión. La factura sale con su código de Info Plus.
  const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const yo = await quienCobra(caller, sb), nombre = yo.nombre;

  // Interruptor (falla cerrado): el general, o el de pruebas solo para el dueño.
  if (!envioAbierto(yo)) {
    return json({ ok: false, apagado: true, error: "Envío apagado. Facture en Info Plus." }, 423);
  }

  const body = await req.json().catch(() => ({}));
  const tk = await loginInfoPlus();
  const { data: perPrecio } = adm === true ? { data: true } : await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar_precio" });
  const { data: perDesc } = adm === true ? { data: true } : await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar_descuento" });
  const arm = await armarFactura(body, tk, { fresca: true, cajero: yo, precio: perPrecio === true, descuento: perDesc === true, admin: adm === true });
  if (arm.falla) return json(arm.falla, arm.status);
  if (!arm.listo) return json({ ok: false, error: "La factura no está lista.", errores: arm.vista.errores, faltan_imeis: arm.vista.faltan_imeis, falta_pago: arm.vista.falta_pago, falta: arm.vista.falta, revision: arm.vista.revision }, 422);

  // Referencias de transferencia ya usadas en otra factura del taller: aviso, no bloqueo (una transferencia puede pagar dos).
  const refs = arm.pagosVista.filter((x: any) => x.forma === "transferencia");
  if (refs.length && body.confirmar_referencia !== true) {
    for (const x of refs) {
      const { data: rep } = await sb.from("caja_factura_pagos").select("factura_id, caja_facturas!inner(codprefactura, estado)").eq("forma", "transferencia").eq("cuenta_ult4", String(x.cuenta).slice(0, 4)).eq("referencia", x.referencia).in("caja_facturas.estado", ["enviando", "enviada", "dudosa"]).limit(1);
      if (rep && rep.length) return json({ ok: false, confirmar: "referencia", error: `La referencia ${x.referencia} de ${x.banco} ya se usó en ${String((rep[0] as any).caja_facturas.codprefactura).startsWith("D-") ? "otra factura" : "la prefactura " + (rep[0] as any).caja_facturas.codprefactura}.` }, 409);
    }
  }

  // Efectivo que entregó el cliente: solo para la copia del ticket (devuelta). No va a Info Plus ni al cuadre. Si no cuadra, no se guarda.
  const enEfectivo = arm.pagosVista.reduce((a: number, x: any) => a + (x.forma === "efectivo" ? Number(x.monto) : 0), 0), dio = Number(body.recibido);
  const recibido = enEfectivo > 0 && Number.isFinite(dio) && dio >= enEfectivo - 0.009 && dio <= 9999999 ? Math.round(dio * 100) / 100 : null;

  // Bloqueo.
  const { fecha } = hoyRD();
  const { data: fila, error: eIns } = await sb.from("caja_facturas").insert({
    codprefactura: arm.clave, codlocalidad: Number(arm.loc), fecha, estado: "enviando", total: arm.total,
    vendedor_cod: arm.vendedor, cajera_tipo: yo.tipo, cajera_id: yo.id, cajera_nombre: nombre,
    // Foto del ticket (sin costos): sirve para reimprimir y para buscarla si queda en duda.
    ticket: { resumen: arm.vista.resumen, lineas: arm.vista.lineas, pagos: arm.vista.pagos, imeis: arm.vista.imeis, cajero: arm.vista.cajero, caja: arm.vista.caja, recibido, envio: { fecha: arm.factura.fecha, hora: arm.factura.hora, comentario: arm.factura.comentario } },
  }).select("id").single();
  if (eIns) {
    if ((eIns as any).code === "23505") return json({ ok: false, error: "Ya se facturó o se está facturando." }, 409);
    return json({ ok: false, error: "No se pudo guardar. No se envió." }, 500);
  }
  const { error: ePag } = await sb.from("caja_factura_pagos").insert(arm.pagosVista.map((x: any, i: number) => ({
    factura_id: fila.id, orden: i + 1, forma: x.forma, codformadepago: x.codformadepago, monto: x.monto,
    cuenta_ult4: x.cuenta ? String(x.cuenta).slice(0, 4) : null, banco: x.banco || null, referencia: x.referencia || null, detalle: x.detalle || null, tipo: x.tipo || null, confirmado: x.confirmado === true,
  })));
  if (ePag) {
    await sb.from("caja_facturas").update({ estado: "rechazada", error: "No se pudieron guardar los pagos; no se envió.", actualizado_en: new Date().toISOString() }).eq("id", fila.id);
    return json({ ok: false, error: "No se guardaron los pagos. No se envió." }, 500);
  }

  // Quién cambió qué (precio, nivel o artículos). Si no se puede anotar, no se envía.
  if (arm.cambios.length) {
    const { error: eCam } = await sb.from("caja_factura_cambios").insert(arm.cambios.map((x: any) => ({ factura_id: fila.id, ...x, actor_tipo: yo.tipo, actor_id: yo.id, actor_nombre: nombre })));
    if (eCam) {
      await sb.from("caja_facturas").update({ estado: "rechazada", error: "No se pudieron anotar los cambios; no se envió.", actualizado_en: new Date().toISOString() }).eq("id", fila.id);
      return json({ ok: false, error: "No se guardaron los cambios. No se envió." }, 500);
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
    return json({ ok: false, dudosa: true, error: "Info Plus no contestó. No la facture otra vez. Revísela en Info Plus." }, 504);
  }
  let j: any = null; try { j = JSON.parse(texto); } catch (_e) { /* se guarda el texto */ }
  const resp = leerRespuesta(status, j), f = arm.factura;
  const listar = lectorConsulta((Deno.env.get("INFOPLUS_BASE") || "bayol").trim(), (Deno.env.get("INFOPLUS_CLAVE") || "").trim());
  // Con tope de 12 s: la cajera no se queda esperando. Si se pasa, cuenta como «no se pudo leer».
  const tope = <T>(p: Promise<T>) => { let t: ReturnType<typeof setTimeout>; return Promise.race([p, new Promise<never>((_r, no) => { t = setTimeout(() => no(new Error("tope")), 12000); })]).finally(() => clearTimeout(t)); };
  const buscar = () => tope(buscarNumero(listar, lectorFactura(API, tk),
    { loc: String(arm.loc), fecha: f.fecha, totales: [arm.total, Number(arm.vista.resumen.subtotal)], lineas: f.detallesFactura }, { fecha: f.fecha, hora: f.hora, comentario: f.comentario, total: arm.total }));
  const hecha = async (codfactura: string, ncf: string) => {
    await marcar({ estado: "enviada", codfactura, ncf: ncf || null, respuesta: j, error: null, enviado_en: new Date().toISOString() });
    return json({ ok: true, enviado: true, codfactura, ncf: ncf || null });
  };
  if (resp.tipo === "creada") {
    // Primero queda anotado que se creó; el número se busca después. Pase lo que pase, no se puede facturar otra vez.
    if (!resp.codfactura) await marcar({ estado: "dudosa", respuesta: j, error: "Creada en Info Plus. Falta el número." });
    // La prefactura del taller queda «Facturada» y ya no se edita. Si no se puede marcar, la factura sigue siendo buena.
    const { error: eMar } = arm.directa ? { error: null } : await sb.from("recepcion_prefacturas").update({ estado: "facturada" }).eq("codprefactura", f.codprefactura);
    if (eMar) console.error("[infoplus-factura-enviar] no se marcó la prefactura");
    if (resp.codfactura) return hecha(resp.codfactura, resp.ncf);
    for (const espera of [0, 1500]) {
      if (espera) await new Promise((r) => setTimeout(r, espera));
      const n = await buscar().catch(() => null);
      if (n) return hecha(n.codfactura, n.ncf);
    }
    return json({ ok: false, dudosa: true, creada: true, error: "Factura creada. Búsquela en Cobradas." });
  }
  if (resp.tipo === "rechazo") {
    // Solo se libera si no quedó ninguna factura nuestra y la prefactura sigue sin facturar. Si no se puede leer, queda en duda.
    const dp = String(arm.vista.resumen.fecha_prefactura || f.fecha).slice(0, 10);
    // Sin prefactura (venta directa) decide solo la búsqueda, y se hace dos veces por si la primera leyó atrasado.
    const limpia = arm.directa ? await buscar().then((n) => !n && new Promise((r) => setTimeout(r, 1500)).then(buscar).then((m) => !m)).catch(() => false)
      : await Promise.all([buscar(), listar("Prefactura", dp, sumarDias(dp, 1))]).then(([n, pre]) => !n && estadoPorCantidad(pre, arm.clave) === "nada").catch(() => false);
    if (limpia) {
      await marcar({ estado: "rechazada", respuesta: j, error: "Info Plus no la aceptó: " + String(j?.Message ?? "").trim().slice(0, 200) });
      return json({ ok: false, error: "Info Plus no la aceptó. Avise al administrador." }, 422);
    }
  }
  if (status >= 400 && status < 500) {
    await marcar({ estado: "rechazada", respuesta: j ?? { texto: texto.slice(0, 2000) }, error: `Info Plus rechazó (${status})` });
    return json({ ok: false, error: `Info Plus rechazó la factura. ${String(j?.Message || j?.message || j?.error || texto).slice(0, 300)}` }, 422);
  }
  await marcar({ estado: "dudosa", respuesta: j ?? { texto: texto.slice(0, 2000) }, error: `Respuesta no clara de Info Plus (${status})` });
  return json({ ok: false, dudosa: true, error: "Respuesta no clara. No la facture otra vez. Revísela en Info Plus." }, 502);
});
