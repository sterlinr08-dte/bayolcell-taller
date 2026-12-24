import { createClient } from "jsr:@supabase/supabase-js@2";
// 30-nov-2026 · Botón «Facturar» de la cajera, opción A del dueño («la cajera cobra lo que ya está»), Navarrete primero.
//
// SOLO VISTA PREVIA. Lee una prefactura de Info Plus (API móvil, solo GET) y arma la factura tal como se enviaría,
// pero NO la envía: este archivo no contiene ningún POST a Factura. Enviarla de verdad será otra función, con el OK
// expreso del dueño, porque cada factura gasta un NCF real.
//
// Reglas:
// - Permiso «ventas_facturar» (Facturar prefacturas, cajera; dueño 30-nov-2026) o administrador, revisado aquí en el servidor con la sesión de quien llama.
// - Los artículos, precios, cantidades, vendedor y tienda salen de Info Plus. Cambiarlos exige «ventas_facturar_precio» (_shared/factura-cambios.ts).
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
import { envioAbierto, quienCobra } from "../_shared/factura-cajero.ts";

async function permisos(auth: string): Promise<{ cobrar: boolean; precio: boolean; descuento?: boolean; admin: boolean; caller?: any }> {
  if (!/^Bearer\s+\S+/i.test(auth)) return { cobrar: false, precio: false, admin: false };
  const caller = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm, error: e1 } = await caller.rpc("app_is_admin");
  if (!e1 && adm === true) return { cobrar: true, precio: true, admin: true, caller };
  const [c, p, d] = await Promise.all(["ventas_facturar", "ventas_facturar_precio", "ventas_facturar_descuento"].map((x) => caller.rpc("app_actor_tiene_permiso", { p_permiso: x })));
  return { cobrar: !c.error && c.data === true, precio: !p.error && p.data === true, descuento: !d.error && d.data === true, admin: false, caller };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  const per = await permisos(req.headers.get("Authorization") || "");
  if (!per.cobrar) return json({ ok: false, error: "No tiene permiso para facturar." }, 403);
  const body = await req.json().catch(() => ({}));
  const cajero = await quienCobra(per.caller, createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!));
  const r = await armarFactura(body, undefined, { precio: per.precio, descuento: per.descuento, admin: per.admin, cajero });
  if (r.falla) return json(r.falla, r.status);
  return json({ ...r.vista, envio: envioAbierto(cajero) });
});
