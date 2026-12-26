// 26-dic-2026 · Lectura que insiste: 2 intentos, cada uno con entrada nueva a Info Plus y tope de 4.5 s (menos de 10 s en total).
// 0 = no contestó. -1 = contestó y el dato no existe (error «sin nivel»): repetir no sirve.
// Solo para lecturas (GET). Nunca usarla para crear facturas ni prefacturas: se duplicarían. Se prueba en scripts/pruebas/reintentar.mjs.
export async function leerConReintentos(leer: () => Promise<number>, tope = 4500, esperas = [0, 500]): Promise<number> {
  for (const ms of esperas) {
    if (ms) await new Promise((r) => setTimeout(r, ms));
    let t: ReturnType<typeof setTimeout> | undefined;
    try { return await Promise.race([leer(), new Promise<never>((_r, no) => { t = setTimeout(() => no(new Error('tope')), tope); })]); }
    catch (e) { if ((e as Error)?.message === 'sin nivel') return -1; } finally { clearTimeout(t); }
  }
  return 0;
}
