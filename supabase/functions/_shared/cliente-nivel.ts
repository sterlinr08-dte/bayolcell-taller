// 24-dic-2026 · Nivel de precio de un cliente (dueño: «el cliente creado infoplus ya trae si es cliente al por mayor, o final o extremo»).
// Lo tiene solo la API móvil: Cliente?filtro=<código>&ultimoCreado= (vacío). Comprobado ese día con 10 clientes; los otros valores de
// `ultimoCreado` no traen nada. SOLO LECTURA. Si no se puede leer o el cliente no aparece, lanza: nunca se supone un nivel.
// Info Plus tiene además el 5, «RUTA - POR MAYOR»: los artículos no traen precio de ese nivel, así que se cobra como Por mayor.
export async function nivelCliente(api: string, tk: string, cod: string): Promise<number> {
  const r = await fetch(`${api}Cliente?filtro=${encodeURIComponent(cod)}&ultimoCreado=`, { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(10000) });
  const j: any = await r.json(), c = (Array.isArray(j?.Data) ? j.Data : []).find((x: any) => String(x?.codcliente ?? "").trim() === cod);
  const n = Number(c?.codnivelprecio);
  if (r.ok && n === 5) return 2;
  if (!r.ok || !(n === 1 || n === 2 || n === 3)) throw new Error(r.ok && Array.isArray(j?.Data) && Number(j?.Status) === 200 ? "sin nivel" : "nivel del cliente");   // «sin nivel»: contestó bien y la ficha no lo trae
  return n;
}
