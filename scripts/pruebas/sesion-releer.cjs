// 05-dic-2026 · Al abrir con una sesión guardada, se vuelven a leer la ficha, el rol y los permisos del empleado
// (caso Alejandro: CRM «No tiene ninguna línea» por la sucursal vieja guardada en el teléfono).
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/sesion-releer.cjs
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname;
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
async function abrir(b, fila, guardada, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  await ctx.addInitScript(([fila, guardada, lento]) => {
    localStorage.setItem('bayol_session', JSON.stringify(guardada));
    let bd; Object.defineProperty(window, '__BD', { configurable: true, get() { return bd; }, set(v) {
      bd = v; bd.tablas.tecnicos = fila ? [fila] : []; bd.tablas.roles_taller = [{ id: 'r1', permisos: { crm_ver: true, nuevo: true } }];
      if (lento) { const orig = v; } } });
    window.__lento = lento;
  }, [fila, guardada, !!opt.lento]);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  const r = await p.evaluate(() => ({ su: typeof sessionUser !== 'undefined' ? sessionUser : null, ls: JSON.parse(localStorage.getItem('bayol_session') || 'null') }));
  await ctx.close(); return { r, errs };
}
(async () => { const b = await chromium.launch();
  const guardada = { id: 't9', nombre: 'Alejandro', _tipo: 'tecnico', rol_id: 'r1', sucursal_id: 'NAVARRETE-VIEJA', activo: true, _permisos: {} };
  // 1) La base tiene la sucursal nueva: la sesión se actualiza sola.
  let x = await abrir(b, { id: 't9', nombre: 'Alejandro', rol_id: 'r1', sucursal_id: 'MOCA-NUEVA', activo: true }, guardada);
  ok(x.r.su && x.r.su.sucursal_id === 'MOCA-NUEVA' && x.r.ls.sucursal_id === 'MOCA-NUEVA', 'al abrir toma la sucursal nueva de la base (y la guarda)');
  ok(x.r.su && x.r.su._permisos && x.r.su._permisos.nuevo === true, 'vuelve a leer los permisos del rol');
  ok(x.errs.length === 0, 'sin errores de JS ' + x.errs.slice(0, 2).join(' | '));
  // 2) Cuenta desactivada: cierra la sesión.
  x = await abrir(b, { id: 't9', nombre: 'Alejandro', rol_id: 'r1', sucursal_id: 'MOCA-NUEVA', activo: false }, guardada);
  ok(!x.r.ls, 'cuenta desactivada: borra la sesión guardada');
  // 3) La ficha ya no existe: también cierra.
  x = await abrir(b, null, guardada);
  ok(!x.r.ls, 'empleado borrado: borra la sesión guardada');
  await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
