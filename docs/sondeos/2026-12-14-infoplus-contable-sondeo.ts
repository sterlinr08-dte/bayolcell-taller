// Sondeo temporal 14-dic-2026 (dueño: «probar los enlaces contables de InfoPlus»). SOLO LECTURA (GET).
// · Solo 9 rutas permitidas, una por llamada. Caduca sola (410) a las 17:30 UTC del 14-dic-2026.
// · Devuelve solo resúmenes: cantidad de filas, nombres de campos, sumas de números, fechas mínima y máxima, y
//   (opcional) sumas agrupadas por un campo. Nunca filas completas ni la clave. Se retira al terminar.
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });
const RUTAS = ['transaccioncontable', 'catalogocuentas', 'saldosybalances', 'cuentabanco', 'transaccionbanco', 'balancebanco', 'nomina', 'cxp', 'pagoproveedor'];
const SIN_FECHA = ['catalogocuentas', 'cuentabanco', 'balancebanco', 'cxp'];
Deno.serve(async (req) => {
  if (Date.now() > Date.parse('2026-12-14T17:30:00Z')) return json({ ok: false, error: 'caducado' }, 410);
  if (req.headers.get('x-sondeo') !== '<token de un solo uso, no guardado>') return json({ ok: false }, 403);
  const BASE = (Deno.env.get('INFOPLUS_BASE') || 'bayol').trim(), CLAVE = (Deno.env.get('INFOPLUS_CLAVE') || '').trim();
  const b = await req.json().catch(() => ({}));
  const ruta = String(b.ruta || '');
  if (!RUTAS.includes(ruta)) return json({ ok: false, error: 'ruta no permitida' }, 400);
  const fi = /^\d{4}-\d{2}-\d{2}$/.test(b.fi) ? b.fi : '2026-11-01', ff = /^\d{4}-\d{2}-\d{2}$/.test(b.ff) ? b.ff : '2026-11-30';
  const conFecha = !SIN_FECHA.includes(ruta) || b.conFecha === true;
  const url = `https://apicliente.infoplusplatinum.com/api/${ruta}?basedatos=${encodeURIComponent(BASE)}&clave=${encodeURIComponent(CLAVE)}` + (conFecha ? `&fechainicial=${fi}&fechafinal=${ff}` : '');
  const t0 = Date.now();
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 140000);
    const r = await fetch(url, { signal: ctl.signal }); clearTimeout(tm);
    const txt = await r.text(); let j: any = null; try { j = JSON.parse(txt); } catch (_e) {}
    const rows: any[] = Array.isArray(j) ? j : Array.isArray(j?.data) ? j.data : Array.isArray(j?.Data) ? j.Data : [];
    const campos = rows.length ? Object.keys(rows[0]) : [];
    const sumas: Record<string, number> = {}; const fechas: Record<string, [string, string]> = {};
    for (const x of rows) for (const [k, v] of Object.entries(x || {})) {
      if (typeof v === 'number') sumas[k] = Math.round(((sumas[k] || 0) + v) * 100) / 100;
      else if (typeof v === 'string' && /fecha/i.test(k) && /^\d{4}-\d{2}-\d{2}/.test(v)) { const d = v.slice(0, 10); const f = fechas[k]; fechas[k] = f ? [d < f[0] ? d : f[0], d > f[1] ? d : f[1]] : [d, d]; }
    }
    let grupos: any = undefined;
    if (b.agrupar && typeof b.agrupar.por === 'string') {
      const g: Record<string, { n: number; s: Record<string, number> }> = {};
      const sum: string[] = Array.isArray(b.agrupar.sumar) ? b.agrupar.sumar : [];
      for (const x of rows) { const k = String(x?.[b.agrupar.por] ?? ''); g[k] = g[k] || { n: 0, s: {} }; g[k].n++; for (const c of sum) g[k].s[c] = Math.round(((g[k].s[c] || 0) + (Number(x?.[c]) || 0)) * 100) / 100; }
      grupos = Object.entries(g).slice(0, 200);
    }
    return json({ ok: true, ruta, fi: conFecha ? fi : null, ff: conFecha ? ff : null, http: r.status, ms: Date.now() - t0, filas: rows.length, campos, sumas, fechas, grupos,
      nota: String(j && !Array.isArray(j) ? (j.message || j.mensaje || j.error || '') : (j ? '' : txt)).replaceAll(CLAVE, '***').slice(0, 160) });
  } catch (e) { return json({ ok: false, ruta, error: String(e).replaceAll(CLAVE, '***').slice(0, 120), ms: Date.now() - t0 }); }
});
