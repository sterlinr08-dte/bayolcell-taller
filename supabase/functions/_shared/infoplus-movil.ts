// Entrada a la API móvil de Info Plus con la cuenta de los secretos. Aparte, para usarla sin cargar el armado de la factura.
export const API = "https://api.infoplusplatinum.com/api/";
export async function loginInfoPlus(): Promise<string> {
  const U = (Deno.env.get("INFOPLUS_MOVIL_USUARIO") || "").trim(), P = (Deno.env.get("INFOPLUS_MOVIL_CLAVE") || "").trim();
  if (!U || !P) return "";
  const [user, dom] = U.split("@");
  const r = await fetch(API + "Login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Username: user, Password: P, Domain: dom || "" }) });
  const j: any = await r.json().catch(() => null);
  return String((Array.isArray(j?.Data) ? j.Data[0] : j?.Data)?.jwt || "");
}
