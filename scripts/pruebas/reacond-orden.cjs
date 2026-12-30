// 29-dic-2026 · Reacondicionados ordenado por modelo (bc-reacond-orden.*): grupos, columnas alineadas, nada cortado ni encimado.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/reacond-orden.cjs [ancho …]   (SHOTS=carpeta, TABLER=carpeta con t.css)
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const PUERTO = process.env.PUERTO || 8788; const SHOTS = process.env.SHOTS || '', TB = process.env.TABLER || '';
const anchos = process.argv.slice(2).map(Number).filter(Boolean); let fallos = 0;
const c = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FALLO') + ' ' + n + (d !== undefined && !ok ? ' · ' + JSON.stringify(d) : '')); if (!ok) fallos++; };
async function caso(b, W, o) {
  const t = `[${W}${o.vendedor ? ' sin costo' : ''}${o.off ? ' apagada' : ''}]`;
  const ctx = await b.newContext({ viewport: { width: W, height: W < 500 ? 844 : 950 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  if (o.off) await ctx.addInitScript(() => { try { localStorage.setItem('bc_reacond_orden_off', '1'); } catch (e) {} });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://127.0.0.1')) return r.continue();
    if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') });
    if (TB && /tabler/.test(u)) { const f = /css(\?|$)/.test(u) ? TB + '/t.css' : TB + '/fonts/' + u.split('?')[0].split('/').pop(); if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', body: fs.readFileSync(f) }); }
    r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); p.setDefaultTimeout(5000); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto(`http://127.0.0.1:${PUERTO}/taller.html?f=` + Date.now(), { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(2500);
  await p.evaluate(v => {
    sessionUser = { id: 'u', nombre: 'Admin', usuario: 'admin', rol: v ? 'servicio' : 'admin', _tipo: 'usuario' }; isAdminUser = () => !v; tienePermiso = () => true;
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const al = document.getElementById('appLoader'); if (al) al.style.display = 'none';
    window.loadAll = async () => {}; const hace = d => new Date(Date.now() - d * 86400000).toISOString();
    cache.tecnicos = [{ id: 't1', nombre: 'LUIS MIGUEL BRETON', activo: true, tipo_empleado: 'tecnico' }]; cache.lotes = [{ id: 'L', codigo_lote: 'PRUEBA', enviado_reacond: true, fecha_compra: hace(9) }];
    const m = ['CELULAR IPHONE 16 PRO MAX', 'CELULAR IPHONE 11 NORMAL', 'IPHONE 16 PRO MAX 256GB', 'CELULAR SAMSUNG S21 ULTRA', 'CELULAR IPHONE 16 PRO MAX', 'CELULAR IPHONE 11 NORMAL', 'CELULAR IPHONE 16 PRO MAX', 'CELULAR SAMSUNG S21 ULTRA', 'CELULAR IPHONE 16 PRO MAX', 'CELULAR IPHONE 11 NORMAL', 'CELULAR IPHONE 16 PRO MAX', 'CELULAR IPHONE 16 PRO MAX', 'CELULAR IPHONE 16 PRO MAX', 'CELULAR IPHONE 16 PRO MAX'];
    const e = ['pendiente', 'evaluado', 'en_proceso', 'listo_venta', 'espera_pieza', 'vendido', 'listo_revision', 'pendiente', 'listo_venta', 'en_proceso', 'vendido', 'evaluado', 'reparacion_externa', 'pendiente'];
    cache.refurb = m.map((x, i) => ({ id: 'L' + i, lote_id: 'L', modelo: x, capacidad: i % 3 ? '256GB' : '1TB', imei: '3530000000000' + String(i).padStart(2, '0'), estado_evaluacion: e[i], tecnico_asignado_id: i % 2 ? 't1' : null, fecha_asignacion: hace(12), creado_en: hace(13), costo_compra: 10000 + i * 1000.5, color: i % 3 === 1 ? 'Titanio Negro' : null, notas_diagnostico: i === 2 ? 'Face ID no funciona y la pantalla tiene una raya' : '' }));
    cache.tareas = [{ id: 'k1', tipo: 'equipo', ref_id: 'L2', descripcion: 'Pantalla', estado: 'pendiente' }, { id: 'k2', tipo: 'equipo', ref_id: 'L2', descripcion: 'Batería', estado: 'hecha' }];
    cache.piezasReacond = [{ id: 'z', equipo_id: 'L4', pieza_nombre: 'PANTALLA IPHONE 16 PRO MAX', cantidad: 1, estado: 'pendiente' }];
    nav('refurb'); try { cambiarMainTabReacond('lotes'); } catch (x) {}
  }, !!o.vendedor);
  await p.waitForTimeout(1200); await p.evaluate(() => { reacondTabActual = 'todos'; abrirLoteReacond('L'); }); await p.waitForTimeout(800);
  const medir = () => p.evaluate(() => {
    const L = document.getElementById('reacondEquiposLista'), F = [...L.querySelectorAll('.bcf-card')], R = x => x.getBoundingClientRect(), vis = x => x && x.offsetParent && R(x).width > 1;
    const o = { n: F.length, w: [...new Set(F.map(x => Math.round(R(x).width)))], L: Math.round(R(L).width) };
    const cen = (s, der) => [...new Set(F.map(f => f.querySelector(s)).filter(vis).map(e => Math.round(der ? R(e).right : (R(e).left + R(e).right) / 2)))];
    o.col = { estado: cen('.bcf-tag'), tec: cen('.bcf-per'), costo: cen('.rcu-res > div:not(.rcu-pend):not(.rcu-ok) b', 1), gb: cen('.bcf-f>:nth-child(1)'), color: cen('.bcf-color'), dias: cen('.bcf-f>:nth-child(3)'), abrir: cen('.bcf-abrir', 1), imei: [...new Set(F.map(f => Math.round(R(f.querySelector('.bcf-sub')).left)))] };
    const cab = L.querySelector('.rord-cab'); o.cab = {}; if (vis(cab)) ['t', 'p', 'c', 'g', 'k', 'd'].forEach(k => { const e = cab.querySelector('.' + k); if (vis(e)) o.cab[k] = Math.round(k === 'c' ? R(e).right : (R(e).left + R(e).right) / 2); });
    o.g = [...L.querySelectorAll('.rord-g')].map(g => g.innerText.replace(/\s+/g, ' ').trim()); o.num = F.map(f => (f.querySelector('.bcf-sub').textContent.match(/#(\d+)/) || [])[1]).join();
    o.corte = F.filter(f => [...f.querySelectorAll('.bcf-color,.bcf-tag,.rcu-res b,.bcf-sub,.bcf-abrir')].some(e => vis(e) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).length;
    // Encimado: partes de una fila que se pisan
    o.pisa = []; F.forEach((f, i) => { const E = ['.bcf-chk-wrap', '.bcf-media', '.bcf-sub', '.bcf-tag', '.rcu-pend', '.bcf-per', '.rcu-res > div:not(.rcu-pend):not(.rcu-ok) b', '.bcf-f>:nth-child(1)', '.bcf-color', '.bcf-f>:nth-child(3)', '.bcf-acc', '.bcf-chips', '.bcf-nota', '.bcf-pzs'].map(s => [s, f.querySelector(s)]).filter(x => vis(x[1])).map(x => [x[0], R(x[1])]);
      for (let a = 0; a < E.length; a++) for (let b = a + 1; b < E.length; b++) { const x = E[a][1], y = E[b][1]; if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2) o.pisa.push(i + ':' + E[a][0] + '/' + E[b][0]); } });
    o.chico = [...L.querySelectorAll('.bcf-abrir,.bcf-ib,.bcf-color,.bcf-btn-salida')].filter(e => vis(e) && R(e).height < 43.5).length; const d = document.documentElement; o.sw = d.scrollWidth - d.clientWidth; const lim = R(L).right + 1; o.fuera = F.filter(f => R(f).right > lim || [...f.querySelectorAll('*')].some(e => vis(e) && R(e).right > lim)).length;
    const G = [...document.querySelectorAll('#reacondDetalleLote .rcu-grupo')].filter(vis).map(x => Math.round(R(x).top)); o.barra = new Set(G).size; return o; });
  const revisar = (r, s) => {
    c(`${t}${s} filas del mismo ancho y a todo lo ancho`, r.w.length === 1 && Math.abs(r.L - r.w[0]) <= 3, [r.w, r.L]);
    if (W > 900) { c(`${t}${s} cada columna en un solo punto`, Object.values(r.col).every(x => x.length <= 1), r.col);
      const par = { t: 'estado', p: 'tec', c: 'costo', g: 'gb', k: 'color', d: 'dias' }; c(`${t}${s} los títulos caen sobre su columna`, Object.keys(r.cab).length >= 1 && Object.keys(r.cab).every(k => Math.abs(r.cab[k] - r.col[par[k]][0]) <= 2), [r.cab, r.col]); }
    c(`${t}${s} nada cortado, encimado ni fuera`, !r.corte && !r.pisa.length && !r.fuera && r.sw <= 0, [r.corte, r.pisa, r.fuera, r.sw]);
    c(`${t}${s} botones de 44 px`, r.chico === 0, r.chico);
  };
  const r = await medir();
  if (o.off) { c(`${t} apagada: sin grupos y en el orden de siempre`, !r.g.length && r.num === '1,2,3,4,5,6,7,8,9,10', [r.g, r.num]); await ctx.close(); return; }
  c(`${t} agrupa el lote completo por modelo antes de paginar y conserva el #`, r.num === '1,3,5,7,9,11,12,13,14,2', r.num);
  c(`${t} grupo con cantidad${o.vendedor ? ' y SIN costo' : ' y costo total'}`, r.g.length === 2 && /16 PRO MAX ?9/.test(r.g[0]) && /11 NORMAL ?3/.test(r.g[1]) && (o.vendedor ? !/RD\$/.test(r.g.join()) : /156,033\.00$/.test(r.g[0])), r.g);
  revisar(r, ''); if (SHOTS) { await p.evaluate(() => document.querySelector('#reacondDetalleLote .rcu-cab').scrollIntoView({ block: 'start' })); await p.screenshot({ path: `${SHOTS}/orden-${W}${o.vendedor ? '-sc' : ''}.png` }); }
  if (W >= 1700) c(`${t} botones del lote en una sola línea`, r.barra === 1, r.barra);
  // Página 2, búsqueda, selección y ficha al costado
  const f = await p.evaluate(async () => { const o = {}, e = ms => new Promise(r => setTimeout(r, ms)), num = () => [...document.querySelectorAll('#reacondEquiposLista .bcf-sub')].map(x => x.textContent.match(/#(\d+)/)[1]).join();
    const k = document.querySelector('#reacondEquiposLista .bcf-chk'); k.click(); await e(60); o.sel = _reacondSel.has('L0'); k.click();
    const b = document.getElementById('reacondBusq'); b.value = '11 normal'; renderDetalleLoteReacond(); o.busca = num(); o.g1 = document.querySelectorAll('.rord-g').length; b.value = ''; renderDetalleLoteReacond();
    const s = [...document.querySelectorAll('#reacondEquiposPagination button')].filter(x => /›|sig|chevron-right/i.test(x.innerHTML + x.title))[0] || [...document.querySelectorAll('#reacondEquiposPagination button')].pop(); if (s) s.click(); await e(150); o.p2 = num(); o.cab = document.querySelectorAll('.rord-cab').length; const a = document.querySelector('#reacondEquiposPagination button'); if (a) a.click(); await e(150); return o; });
  c(`${t} marcar, buscar y pasar de página`, f.sel && f.busca === '2,6,10' && f.g1 === 1 && f.p2 === '6,10,4,8' && f.cab === 1, f);
  await p.locator('#reacondEquiposLista .bcf-sub').first().click(); await p.waitForTimeout(450);
  c(`${t} tocar la fila abre la ficha`, await p.evaluate(() => window.BayolReacondCostado && BayolReacondCostado.abierto() === 'L0'));
  if (W >= 1100) revisar(await medir(), ' con ficha'); if (SHOTS) await p.screenshot({ path: `${SHOTS}/orden-${W}${o.vendedor ? '-sc' : ''}-ficha.png` });
  c(`${t} sin errores de JS`, !errs.length, errs); await ctx.close();
}
(async () => { const b = await chromium.launch();
  const casos = (anchos.length ? anchos : [390, 768, 905, 1024, 1100, 1120, 1240, 1280, 1360, 1440, 1500, 1510, 1700, 1905]).map(W => [W, {}]); if (!anchos.length || anchos.includes(1280)) casos.push([1280, { off: true }], [1280, { vendedor: true }], [390, { vendedor: true }]);
  for (const [W, o] of casos) await caso(b, W, o);
  await b.close(); console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK'); process.exit(fallos ? 1 : 0); })();
