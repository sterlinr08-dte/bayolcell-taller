// 29-dic-2026 · Lecturas sueltas de Info Plus (SOLO LECTURA), sin nada más, para usarlas sin cargar la factura completa.
type Leer = (ruta: "Prefactura" | "factura", fi: string, ff: string) => Promise<any[]>;
export const sumarDias = (f: string, n: number) => new Date(Date.parse(f + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export function lectorConsulta(base: string, clave: string): Leer {
  return async (ruta, fi, ff) => {
    const r = await fetch(`https://apicliente.infoplusplatinum.com/api/${ruta}?basedatos=${encodeURIComponent(base)}&clave=${encodeURIComponent(clave)}&fechainicial=${fi}&fechafinal=${ff}`, { signal: AbortSignal.timeout(20000) });
    const j: any = await r.json();
    // Info Plus contesta 200 con «Input string was not…» cuando falla: solo vale una lista de datos.
    if (!r.ok || !Array.isArray(j?.data) || (j.status && j.status !== 200)) throw new Error("Info Plus no devolvió datos");
    return j.data;
  };
}
export const lectorFactura = (api: string, tk: string): ((cod: string) => Promise<any | null>) => async (cod) => {
  const r = await fetch(`${api}Factura?codfactura=${encodeURIComponent(cod)}&obtenerfactura=true`, { headers: { Authorization: "Bearer " + tk }, signal: AbortSignal.timeout(10000) });
  const j: any = await r.json();
  const f = Array.isArray(j?.Data) ? j.Data[0] : j?.Data;
  if (r.ok && f?.codfactura) return f;
  // La que no existe contesta HTTP 200 con {Status:400, "Factura no válida", Data:[]} (leído el 24-dic-2026). Otra cosa es una falla.
  if (r.ok && Array.isArray(j?.Data) && !j.Data.length && /factura no v[aá]lida/i.test(String(j?.Message ?? ""))) return null;
  throw new Error("Info Plus no devolvió la factura");
};
