// 23-dic-2026 · Quién cobra (dueño: «la factura es a nombre de quien cobra»). Sale de la sesión, nunca de la petición.
// Va en `codempleado3` de Info Plus (cajero, confirmado por el dueño el 30-nov-2026); el vendedor sigue en `codempleado2`.
// El código es el de Info Plus guardado en la ficha del empleado, el mismo que usa Prefactura. Sin código no se factura.
// No comprobado: que Info Plus respete `codempleado3` cuando la factura entra por la API. Se verá con la primera real.
const DUENO_ID = "8ccbe4c8-e699-4cab-80a0-0d1634862d80", DUENO_COD = "6";   // cuenta «Administrador BAYOL CELL» → Esterlin
export type Cajero = { tipo: string | null; id: string | null; cod: string; nombre: string; loc?: string };   // loc = tienda de su caja en Info Plus
const LOC: Record<string, string> = { STI: "1", MOC: "4", NAV: "7" };

// Envío real. General: INFOPLUS_FACTURA_ENVIO = «encendido». Pruebas solo del dueño: INFOPLUS_FACTURA_PRUEBA_DUENO = «encendido»
// (dueño, 23-dic-2026: «Actívalo solo para mí»). Sin uno de los dos, apagado. Otro administrador no entra por el de pruebas.
export function envioAbierto(yo: Cajero): "" | "general" | "prueba" {
  const si = (k: string) => (Deno.env.get(k) || "").trim() === "encendido";
  return si("INFOPLUS_FACTURA_ENVIO") ? "general" : esDueno(yo) && si("INFOPLUS_FACTURA_PRUEBA_DUENO") ? "prueba" : "";
}

export const esDueno = (yo: { tipo: string | null; id: string | null }) => yo.tipo === "usuario" && yo.id === DUENO_ID;

export async function quienCobra(caller: any, sb: any): Promise<Cajero> {
  const { data: idn } = await caller.rpc("app_actor_identity");
  const yo = Array.isArray(idn) ? idn[0] : idn, tipo = yo?.actor_type || null, id = yo?.actor_ref_id || null;
  if (tipo === "tecnico" && id) {
    const { data: t } = await sb.from("tecnicos").select("nombre, infoplus_codempleado, sucursal_id").eq("id", id).maybeSingle();
    // La tienda va aparte: si falla, se dice que falta la sucursal y no se pierde el código.
    const { data: suc } = t?.sucursal_id ? await sb.from("sucursales").select("codigo").eq("id", t.sucursal_id).maybeSingle() : { data: null };
    return { tipo, id, cod: String(t?.infoplus_codempleado ?? "").trim(), nombre: String(t?.nombre || "").trim(), loc: LOC[String(suc?.codigo || "")] || "" };
  }
  return { tipo, id, cod: tipo === "usuario" && id === DUENO_ID ? DUENO_COD : "", nombre: tipo === "usuario" && id === DUENO_ID ? "Esterlin" : "Administrador" };
}
