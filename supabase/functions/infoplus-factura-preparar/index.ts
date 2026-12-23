import { createClient } from "jsr:@supabase/supabase-js@2";
// 30-nov-2026 · Botón «Facturar» de la cajera, opción A del dueño («la cajera cobra lo que ya está»), Navarrete primero.
//
// SOLO VISTA PREVIA. Lee una prefactura de Info Plus (API móvil, solo GET) y arma la factura tal como se enviaría,
// pero NO la envía: este archivo no contiene ningún POST a Factura. Enviarla de verdad será otra función, con el OK
// expreso del dueño, porque cada factura gasta un NCF real.
//
// Reglas:
// - Permiso «ventas_facturar» (Facturar prefacturas, cajera; dueño 30-nov-2026) o administrador, revisado aquí en el servidor con la sesión de quien llama.
// - Los artículos, precios, cantidades, vendedor y tienda salen de Info Plus, nunca del navegador.
//   Del navegador solo llegan: número de prefactura, forma de pago e IMEI escaneados.
// - Etapa 1: solo Navarrete (localidad 7), solo de contado, sin RNC (consumidor final; Info Plus pone el NCF).
// - Los IMEI se validan con listaserie de Info Plus: deben estar HOY en el almacén de la tienda y ser del artículo de la línea
//   (un equipo ya vendido no aparece). Un artículo lleva IMEI si Info Plus tiene series de él (compras o listaserie).
// - 23-dic-2026: una prefactura ya facturada no se deja seguir (_shared/prefactura-estado.ts). Si no se puede comprobar, la cajera confirma.
// - Formas de pago (por el orden de la pantalla de Info Plus; falta que Dagoberto lo confirme):
//   1 efectivo, 2 cheque, 3 tarjeta de crédito, 11 nota de crédito, 6 transferencia, 7 intercambio de equipo.
//
// 01-dic-2026: el armado vive en ../_shared/factura-armar.ts (lo comparte con infoplus-factura-enviar). Esta función sigue
// siendo SOLO VISTA PREVIA: no tiene ningún POST a Factura.
import { armarFactura, cors, json, SB_URL, SB_ANON } from "../_shared/factura-armar.ts";

async function puedeCobrar(auth: string): Promise<boolean> {
  if (!/^Bearer\s+\S+/i.test(auth)) return false;
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm, error: e1 } = await caller.rpc("app_is_admin");
  if (!e1 && adm === true) return true;
  const { data: ok, error: e2 } = await caller.rpc("app_actor_tiene_permiso", { p_permiso: "ventas_facturar" });
  return !e2 && ok === true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  if (!(await puedeCobrar(req.headers.get("Authorization") || ""))) return json({ ok: false, error: "No tiene permiso para facturar prefacturas (cajera)." }, 403);
  const body = await req.json().catch(() => ({}));
  const r = await armarFactura(body);
  if (r.falla) return json(r.falla, r.status);
  return json(r.vista);
});
