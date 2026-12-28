import postgres from "npm:postgres@3.4.5";
// 28-dic-2026 · Pedido directo para Muse (dueño: «Sí, créalo y pruébalo»). SOLO LECTURA de Info Plus: arqueos y empleados.
// No lleva sesión: exige el boleto de un solo uso que crea muse._pedir() en la base (vence a los 2 minutos). Sin boleto no entra a Info Plus.
// No devuelve datos en la respuesta: los guarda en el esquema privado «muse». Las cuentas son las mismas de infoplus-arqueo (leerArqueo).
const API = "https://api.infoplusplatinum.com/api/";
const TIENDA: Record<string, string> = { "1": "Santiago", "4": "Moca", "7": "Navarrete", "6": "Taller" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const n = (v: unknown) => Math.round((Number(v) || 0) * 100) / 100;
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false, idle_timeout: 5 });

async function login(): Promise<string> {
  const U = (Deno.env.get("INFOPLUS_MOVIL_USUARIO") || "").trim(), P = (Deno.env.get("INFOPLUS_MOVIL_CLAVE") || "").trim();
  if (!U || !P) return "";
  const [user, dom] = U.split("@");
  const r = await fetch(API + "Login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Username: user, Password: P, Domain: dom || "" }), signal: AbortSignal.timeout(15000) });
  const j: any = await r.json().catch(() => null);
  return String((Array.isArray(j?.Data) ? j.Data[0] : j?.Data)?.jwt || "");
}
async function leer(ruta: string, tk: string): Promise<any> {
  const r = await fetch(API + ruta, { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("Info Plus no respondió.");
  return (await r.json())?.Data;
}
async function empleados(tk: string): Promise<{ codigo: string; nombre: string }[]> {
  const vistos = new Set<string>(), d = await leer("Empleado?inactivo=false", tk);
  return (Array.isArray(d) ? d : []).map((e: any) => ({ codigo: String(e.codempleado ?? "").trim(), nombre: String(e.nombre ?? "").trim() }))
    .filter((e: any) => Number(e.codigo) > 0 && e.nombre && !vistos.has(e.codigo) && vistos.add(e.codigo));
}
function fila(a: any, nombres: Map<string, string>) {
  const billetes = (Array.isArray(a.detallearqueo2) ? a.detallearqueo2 : []).map((b: any) => ({ den: n(b.denominacion), cant: Number(b.cantidad) || 0 })).filter((b: any) => b.cant > 0).sort((x: any, y: any) => y.den - x.den);
  const contado = n(billetes.reduce((s: number, b: any) => s + b.den * b.cant, 0)), sistema = n(a.venta), efectivo = billetes.length ? contado : sistema, total = n(a.total), loc = String(a.codlocalidad);
  return {
    codarqueo: String(a.codarqueo).toUpperCase().trim(), fecha: String(a.fecha || "").slice(0, 10), hora: String(a.hora || "").slice(0, 5), tienda: TIENDA[loc] || loc, codtienda: loc,
    cajera: nombres.get(String(a.codempleado ?? "")) || null, codcajera: String(a.codempleado ?? ""),
    contado: n(a.fcon), credito: n(a.fcre), cobros: n(a.ingreso), devoluciones: n(a.dsv), desembolsos: n(a.desembolso), permuta: n(a.permuta),
    efectivo, efectivo_sistema: sistema, transferencia: n(a.transferencia), tarjeta: n(a.tarjeta), cheques: n(a.totalcheques), promocion: n(a.promocion), incentivo: n(a.incentivo),
    fondo: n(a.caja), a_depositar: n(efectivo - n(a.caja)), total, sobrante_faltante: n(total - (n(a.fcon) + n(a.ingreso) - n(a.dsv))),
    billetes: sql.json(billetes), observacion: String(a.observacion || "").slice(0, 200) || null, leido_en: new Date(),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const b: any = await req.json().catch(() => null), id = Number(b?.pedido), ticket = String(b?.ticket || "");
  if (!Number.isSafeInteger(id) || id < 1 || !/^[0-9a-f]{64}$/.test(ticket)) return json({ ok: false }, 401);
  const [p] = await sql`update muse.pedidos set ticket = null where id = ${id} and ticket = ${ticket} and estado = 'pendiente' and creado_en > now() - interval '2 minutes' returning tipo, fecha::text as fecha, codarqueo`;
  if (!p) return json({ ok: false }, 401);
  try {
    const tk = await login();
    if (!tk) throw new Error("No se pudo entrar a Info Plus.");
    const emp = await empleados(tk).catch((e) => { if (p.tipo === "empleados") throw e; return []; });
    if (p.tipo === "empleados") {
      if (!emp.length) throw new Error("Info Plus no mandó empleados.");
      const filas = emp.map((e) => ({ ...e, leido_en: new Date() }));
      await sql`insert into muse.empleados ${sql(filas)} on conflict (codigo) do update set nombre = excluded.nombre, leido_en = excluded.leido_en`;
    } else {
      let cods: string[] = [p.codarqueo];
      if (p.tipo === "arqueos") {
        const lista = await leer("Arqueo?listar=true", tk);
        if (!Array.isArray(lista) || !lista.length) throw new Error("Info Plus no mandó la lista de arqueos.");
        cods = lista.filter((x: any) => String(x.fecha || "").slice(0, 10) === p.fecha).map((x: any) => String(x.codarqueo)).slice(0, 8);
      }
      const nombres = new Map(emp.map((e) => [e.codigo, e.nombre]));
      const filas = await Promise.all(cods.map(async (c) => {
        const d = await leer("Arqueo?codarqueo=" + encodeURIComponent(c), tk), a = Array.isArray(d) ? d[0] : d;
        if (!a?.codarqueo) throw new Error(`No se encontró el arqueo ${c}.`);
        return fila(a, nombres);
      }));
      for (const f of filas) await sql`insert into muse.arqueos ${sql(f)} on conflict (codarqueo) do update set ${sql(f)}`;
    }
    await sql`update muse.pedidos set estado = 'listo', listo_en = now() where id = ${id}`;
    return json({ ok: true });
  } catch (e) {
    const m = String((e as Error)?.message || ""), claro = /^(No se|Info Plus)/.test(m) ? m : "Info Plus no respondió.";
    console.error("muse-lectura", id, m.slice(0, 200));
    await sql`update muse.pedidos set estado = 'error', error = ${claro}, listo_en = now() where id = ${id}`.catch(() => {});
    return json({ ok: false }, 502);
  }
});
