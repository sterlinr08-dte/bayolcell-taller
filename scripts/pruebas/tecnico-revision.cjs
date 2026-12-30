// Técnico (30-dic-2026): la casilla vuelve a su lugar si se cancela la nota, y «Enviar a revisión» queda a la vista.
// Uso: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/tecnico-revision.cjs [carpeta-capturas]   (TABLER=carpeta de iconos, opcional)
const { chromium } = require('playwright'); const fs = require('fs');
const STUB = __dirname + '/supabase-stub.js', OUT = process.argv[2], TB = process.env.TABLER; let mal = 0;
const ok = (n, v, d) => { if (!v) mal++; console.log((v ? 'PASS ' : 'FALLA ') + n + (v || d === undefined ? '' : ' → ' + JSON.stringify(d))); };
(async () => { const b = await chromium.launch(); await Promise.all([390, 1280].map(async W => {
  const ctx = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2 });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://127.0.0.1')) return r.continue(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(STUB, 'utf8') });
    if (TB && /tabler/.test(u)) { const f = /css(\?|$)/.test(u) ? TB + '/t.css' : TB + '/fonts/' + u.split('?')[0].split('/').pop(); if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); }
    r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  await ctx.addInitScript(() => { window.BC_PTEC = false; }); // aquí se prueba la ventana anterior y las órdenes; la nueva, en tecnico-panel.cjs
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:' + (process.env.PUERTO || 8788) + '/taller.html'); await p.waitForTimeout(3000);
  await p.evaluate(async () => {
    const T = 'tec1', E = window.__E = 'eq1'; sessionUser = { id: T, nombre: 'Pedro Prueba', usuario: 'pedro', rol: 'tecnico', _tipo: 'tecnico', tipo_empleado: 'tecnico' };
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; document.getElementById('appLoader').style.display = 'none';
    const BD = window.__D = { equipos_refurbish: [{ id: E, lote_id: 'l1', modelo: 'IPHONE 11 64GB', marca: 'APPLE', imei: '350000000000001', estado_evaluacion: 'en_proceso', tecnico_asignado_id: T }], tareas_trabajo: [{ id: 'a', tipo: 'equipo', ref_id: E, descripcion: 'Cambiar pantalla', tecnico_id: T, estado: 'pendiente' }, { id: 'b', tipo: 'equipo', ref_id: E, descripcion: 'Cambiar batería', tecnico_id: T, estado: 'hecha' }], equipo_piezas_pedidas: [], equipo_fallas: [], equipo_devoluciones: [], equipo_historial: [] };
    window.__falla = false; window.__esc = [];
    supabaseClient.from = t => { let op = 'select', dat, fil = []; const q = { select() { return q; }, order() { return q; }, limit() { return q; }, eq(k, v) { fil.push([k, v]); return q; }, in() { return q; },
      update(d) { op = 'update'; dat = d; return q; }, insert(d) { op = 'insert'; dat = d; return q; },
      then(a, z) { return new Promise(r => setTimeout(r, 60)).then(() => { const F = (BD[t] = BD[t] || []).filter(x => fil.every(([k, v]) => x[k] === v)); if (op !== 'select') { window.__esc.push(t + '.' + op); if (window.__falla) return { data: null, error: { message: 'sin red' } }; if (op === 'update') F.forEach(x => Object.assign(x, dat)); else BD[t].push(...[].concat(dat)); } return { data: JSON.parse(JSON.stringify(F)), error: null }; }).then(a, z); } }; return q; };
    window.loadAll = async () => { cache.refurb = JSON.parse(JSON.stringify(BD.equipos_refurbish)); cache.tareas = JSON.parse(JSON.stringify(BD.tareas_trabajo)); cache.piezasReacond = JSON.parse(JSON.stringify(BD.equipo_piezas_pedidas)); };
    cache.tecnicos = [{ id: T, nombre: 'Pedro Prueba', activo: true, tipo_empleado: 'tecnico' }]; await loadAll();
    window.__nota = null; window.__si = false; window.__preg = []; window.pedirTexto = async () => window.__nota; window.confirmar = async m => { window.__preg.push(m); return window.__si; };
    await abrirPanelProceso(E);
  });
  const caja = p.locator('#modalPanelProceso input[type=checkbox]').first(), boton = p.locator('#modalPanelProceso button', { hasText: 'Enviar a revisión' }), n = x => W + ': ' + x, val = f => p.evaluate(f);
  ok(n('con una falla pendiente no sale el botón'), await boton.count() === 0);
  await caja.click(); await p.waitForTimeout(200);
  ok(n('cancelar la nota desmarca la casilla'), !(await caja.isChecked())); ok(n('cancelar la nota no guarda'), await val(() => window.__esc.length === 0));
  await val(() => { window.__nota = ''; window.__falla = true; }); await caja.click(); await p.waitForTimeout(400);
  ok(n('si no se guarda, la casilla se desmarca'), !(await caja.isChecked()));
  await val(() => { window.__falla = false; window.__esc = []; }); await caja.click(); await p.waitForTimeout(900);
  ok(n('la falla queda hecha'), await val(() => window.__D.tareas_trabajo[0].estado === 'hecha')); ok(n('pregunta por enviar a revisión'), await val(() => /revisión/.test(window.__preg[0] || '')), await val(() => window.__preg));
  ok(n('al decir que no, el equipo sigue igual'), await val(() => window.__D.equipos_refurbish[0].estado_evaluacion === 'en_proceso'));
  ok(n('el botón queda a la vista'), await boton.count() === 1 && await boton.isVisible());
  if (await boton.count()) { const m = await boton.boundingBox(); ok(n('botón de 54 px'), m.height >= 54, m); await boton.scrollIntoViewIfNeeded(); if (OUT) await p.screenshot({ path: OUT + '/revision-' + W + '.png' }); }
  await val(() => { window.__falla = true; }); await caja.click(); await p.waitForTimeout(400); ok(n('si no se reabre, sigue marcada'), await caja.isChecked());
  await val(async () => { window.__falla = false; window.__D.equipo_piezas_pedidas = [{ id: 'z', equipo_id: 'eq1', pieza_nombre: 'Pantalla', cantidad: 1, estado: 'entregada', agregada_por_tecnico: true }]; await loadAll(); await abrirPanelProceso('eq1'); });
  ok(n('con una pieza pendiente avisa y no deja enviar'), await val(() => _reacondTienePiezasPendientes(cache.piezasReacond)) && await boton.count() === 0 && /Falta recibir una pieza/.test(await p.locator('#modalPanelProceso').innerText()));
  await val(async () => { window.__D.equipo_piezas_pedidas = []; sessionUser.id = 'otro'; await loadAll(); await abrirPanelProceso('eq1'); }); ok(n('a otro técnico no le sale'), await boton.count() === 0);
  await val(async () => { sessionUser.id = 'tec1'; window.__esc = []; await abrirPanelProceso('eq1'); }); 
  await val(() => { const o = window.abrirPanelProceso; window.abrirPanelProceso = async id => { await new Promise(r => setTimeout(r, 700)); return o(id); }; }); // red lenta al redibujar
  await boton.dblclick(); await p.waitForTimeout(450); await p.evaluate(() => { const x = [...document.querySelectorAll('#modalPanelProceso button')].find(b => /Enviar a revisión/.test(b.textContent)); if (x) x.click(); }); await p.waitForTimeout(1300);
  ok(n('el botón lo manda a revisión'), await val(() => window.__D.equipos_refurbish[0].estado_evaluacion === 'listo_revision')); ok(n('doble toque y otro toque con la red lenta: una sola vez en el historial'), await val(() => window.__D.equipo_historial.length === 1), await val(() => window.__esc));
  ok(n('ya enviado, el botón desaparece'), await boton.count() === 0); 
  // Órdenes de clientes: misma casilla
  await val(() => { window.__esc = []; window.__nota = null; const d = document.createElement('div'); d.id = 'zOrden'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#fff'; d.innerHTML = construirSeccionTareas('orden', 'o1', [{ id: 'to', tipo: 'orden', ref_id: 'o1', descripcion: 'Pantalla', tecnico_id: 'tec1', estado: 'pendiente' }], false, false); document.body.appendChild(d); });
  const co = p.locator('#zOrden input[type=checkbox]'); await co.click(); await p.waitForTimeout(200); ok(n('orden: cancelar la nota desmarca y no guarda'), !(await co.isChecked()) && await val(() => window.__esc.length === 0)); ok(n('orden: no ofrece enviar a revisión'), !/Enviar a revisión/.test(await p.locator('#zOrden').innerText()));
  ok(n('sin errores'), !errs.length, errs);
})); await b.close(); console.log(mal ? mal + ' FALLAS' : 'TODO BIEN'); process.exit(mal ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
