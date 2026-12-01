import { createClient } from "jsr:@supabase/supabase-js@2";
// 30-nov-2026 · Arqueo ordenado (dueño: foto del arqueo AR1981, «organízala mejor»; eligió A pantalla + B ticket).
// SOLO LECTURA de la API móvil de Info Plus: lista de arqueos (Arqueo?listar=true) y un arqueo (Arqueo?codarqueo=).
// Permiso: administrador, «Cierre de caja» (ventas_cierre_caja) o «Facturar prefacturas (cajera)» (ventas_facturar).
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: cors });
const API = "https://api.infoplusplatinum.com/api/";
const SB_URL = Deno.env.get("SUPABASE_URL") || "";
const SB_ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const TIENDA_DE = (s: string) => /SANTIAGO/i.test(s) ? { cod: "1", nombre: "Santiago" } : /NAVARRETE/i.test(s) ? { cod: "7", nombre: "Navarrete" } : /MOCA/i.test(s) ? { cod: "4", nombre: "Moca" } : { cod: "", nombre: String(s || "").trim() };
const NOMBRE_TIENDA: Record<string, string> = { "1": "Santiago", "4": "Moca", "7": "Navarrete", "6": "Taller" };

async function puede(auth: string): Promise<boolean> {
  if (!/^Bearer\s+\S+/i.test(auth)) return false;
  const c = createClient(SB_URL, SB_ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: adm, error: e0 } = await c.rpc("app_is_admin");
  if (!e0 && adm === true) return true;
  for (const p of ["ventas_cierre_caja", "ventas_facturar"]) {
    const { data, error } = await c.rpc("app_actor_tiene_permiso", { p_permiso: p });
    if (!error && data === true) return true;
  }
  return false;
}
async function login(): Promise<string> {
  const U = (Deno.env.get("INFOPLUS_MOVIL_USUARIO") || "").trim(), P = (Deno.env.get("INFOPLUS_MOVIL_CLAVE") || "").trim();
  if (!U || !P) return "";
  const [user, dom] = U.split("@");
  const r = await fetch(API + "Login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Username: user, Password: P, Domain: dom || "" }) });
  const j: any = await r.json().catch(() => null);
  return String((Array.isArray(j?.Data) ? j.Data[0] : j?.Data)?.jwt || "");
}
const n = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ ok: false, error: "Método no permitido" }, 405);
  if (!(await puede(req.headers.get("Authorization") || ""))) return json({ ok: false, error: "No tiene permiso para ver los arqueos." }, 403);
  const body = await req.json().catch(() => ({}));
  const tk = await login();
  if (!tk) return json({ ok: false, error: "No se pudo entrar a Info Plus." }, 502);
  const H = { Authorization: "Bearer " + tk };

  if (String(body.accion || "lista") === "lista") {
    const dias = Math.min(Math.max(Number(body.dias) || 14, 1), 62);
    const desde = new Date(Date.now() - dias * 86400000).toISOString().slice(0, 10);
    const r = await fetch(API + "Arqueo?listar=true", { headers: H });
    const j: any = await r.json().catch(() => null);
    const d: any[] = Array.isArray(j?.Data) ? j.Data : [];
    const lista = d.filter((x) => String(x.fecha || "") >= desde).map((x) => { const t = TIENDA_DE(String(x.localidad || "")); return { codarqueo: String(x.codarqueo), fecha: String(x.fecha || "").slice(0, 10), tienda: t.nombre, codtienda: t.cod, total: n(x.total) }; })
      .sort((a, b) => (b.fecha + b.codarqueo).localeCompare(a.fecha + a.codarqueo));
    return json({ ok: true, lista });
  }

  const cod = String(body.codarqueo || "").toUpperCase().trim();
  if (!/^[A-Z]{1,4}\d{1,7}$/.test(cod)) return json({ ok: false, error: "Número de arqueo no válido." }, 400);
  const r = await fetch(API + "Arqueo?codarqueo=" + encodeURIComponent(cod), { headers: H });
  const j: any = await r.json().catch(() => null);
  const a = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  if (!a || !a.codarqueo) return json({ ok: false, error: `No se encontró el arqueo ${cod}.` }, 404);
  let cajera = "";
  try {
    const re = await fetch(API + "Empleado?inactivo=false", { headers: H });
    const je: any = await re.json().catch(() => null);
    const e = (Array.isArray(je?.Data) ? je.Data : []).find((x: any) => String(x.codempleado) === String(a.codempleado ?? ""));
    cajera = String(e?.nombre || "").trim();
  } catch (_e) { /* solo para mostrar */ }
  const billetes = (Array.isArray(a.detallearqueo2) ? a.detallearqueo2 : []).map((b: any) => ({ den: n(b.denominacion), cant: Number(b.cantidad) || 0 })).filter((b: any) => b.cant > 0).sort((x: any, y: any) => y.den - x.den);
  const contado = n(billetes.reduce((s: number, b: any) => s + b.den * b.cant, 0));
  // 01-dic-2026 (capturas del dueño, pestañas Detalle y Depósito de Info Plus): el efectivo real es lo CONTADO en billetes
  // (AN96: billetes 45,500; «venta» 45,490 es lo que esperaba el sistema → Info Plus muestra «Sobrante 10»).
  // «Disp. Depositado» de Info Plus = solo el efectivo (las transferencias ya están en el banco).
  const efectivoSistema = n(a.venta);
  const efectivo = billetes.length ? contado : efectivoSistema;
  const promocion = n(a.promocion);
  const total = n(a.total);
  return json({
    ok: true,
    arqueo: {
      codarqueo: String(a.codarqueo), fecha: String(a.fecha || "").slice(0, 10), hora: String(a.hora || "").slice(0, 5),
      tienda: NOMBRE_TIENDA[String(a.codlocalidad)] || String(a.codlocalidad), codtienda: String(a.codlocalidad), cajera, codcajera: String(a.codempleado ?? ""),
      efectivo, transferencia: n(a.transferencia), tarjeta: n(a.tarjeta), cheques: n(a.totalcheques), fondo: n(a.caja), promocion, incentivo: n(a.incentivo),
      total, deposito: n(efectivo - n(a.caja)), efectivo_sistema: efectivoSistema,
      contado_fac: n(a.fcon), credito_fac: n(a.fcre), cobros: n(a.ingreso), devoluciones: n(a.dsv), permuta: n(a.permuta), desembolso: n(a.desembolso),
      total_venta: n(n(a.fcon) + n(a.fcre)),
      cuadre_diferencia: n(total - (n(a.fcon) + n(a.ingreso) - n(a.dsv))),
      billetes, billetes_total: contado, billetes_cuadran: Math.abs(contado - efectivoSistema) < 0.01,
      observacion: String(a.observacion || "").slice(0, 200),
    },
  });
});
