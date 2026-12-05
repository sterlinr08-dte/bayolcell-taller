// 05-dic-2026 · Ventas por vendedora (capa bc-ventas-vendedor.js): copia de Info Plus, metas de la quincena y aviso. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/ventas-vendedor.cjs [capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['pc', 1280, 900], ['movil', 390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  await p.evaluate(() => {
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
    sessionUser = { id: 'a1', nombre: 'Admin', rol: 'admin', _tipo: 'admin', _permisos: {} }; try { isAdminUser = () => true; } catch (e) {}
    window.__bodies = []; window.__upd = [];
    // RPC y tablas falsas (datos inventados). F2 de Esther se devolvió (CN) por 500, en Moca, piezas.
    supabaseClient.rpc = async (fn, a) => {
      if (fn === 'ventas_vendedora_detalle') { window.__fn = fn; window.__bodies.push({ desde: a.p_ini, hasta: a.p_fin }); if (window.__falla) return { data: null, error: { message: 'x' } };
        return { data: [
          { factura: 'F1', fecha: '2026-12-01', codempleado: '697', codlocalidad: 1, categoria: 'PIEZAS', venta: 1000, costo: 600 },
          { factura: 'F1', fecha: '2026-12-01', codempleado: '697', codlocalidad: 1, categoria: 'MOBILES', venta: 5000, costo: 4000 },
          { factura: 'F2', fecha: '2026-12-02', codempleado: '697', codlocalidad: 4, categoria: 'PIEZAS', venta: 500, costo: 200 },
          { factura: 'F3', fecha: '2026-12-03', codempleado: '748', codlocalidad: 1, categoria: 'PIEZAS', venta: 2000, costo: 1000 },
          { factura: 'CNF2', fecha: '2026-12-04', codempleado: '697', codlocalidad: 4, categoria: 'PIEZAS', venta: -500, costo: -200 } ], error: null }; }
      if (fn === 'meta_vendedoras_hoy') return { data: window.__sinMetas ? [] : [
          { codlocalidad: 1, codempleado: '697', nombre: null, telefono: null, quincena: '1 al 15', meta: 60000, vendido: 38500, avance: 0.6417, ayer: 4200, quedan: 9, necesita_hoy: 2389 },
          { codlocalidad: 1, codempleado: '748', nombre: 'MICHELLE FELIPE BAEZ', telefono: '8091112222', quincena: '1 al 15', meta: 20000, vendido: 21000, avance: 1.05, ayer: 0, quedan: 9, necesita_hoy: 0 } ], error: null };
      return { data: null, error: { message: 'rpc desconocida' } };
    };
    const tabla = (t) => { const q = { _t: t, select() { return q; }, not() { return q; }, eq() { return q; },
      maybeSingle: async () => ({ data: t === 'metas_aviso_config' ? { activo: false, telefono_prueba: '' } : null, error: null }),
      update(v) { window.__upd.push({ t, v }); return { eq: async () => ({ error: null }) }; },
      then(res) { return Promise.resolve({ data: t === 'tecnicos' ? [{ nombre: 'MICHELL FELIPE BAEZ', infoplus_codempleado: '748', activo: true }] : [], error: null }).then(res); } }; return q; };
    supabaseClient.from = tabla;
    supabaseClient.functions = { invoke: async (fn, o) => { window.__inv = { fn, body: o && o.body }; return { data: { ok: true, resultados: [{ estado: 'enviado' }, { estado: 'enviado' }] }, error: null }; } };
    window.confirmar = async () => true;
  });
  await p.waitForTimeout(2200);
  ok(await p.evaluate(() => { const b = document.getElementById('menu-ventasVend'); return b && getComputedStyle(b).display !== 'none' && !!document.getElementById('v-ventasVend'); }), `${nombre}: menú y pantalla montados para el admin`);
  // fechas de los períodos (5-dic-2026 es sábado)
  const rg = await p.evaluate(() => { const f = new Date(2026, 11, 5); const r = bcVentasVend.rango; return [r('hoy', f), r('semana', f), r('mes', f), r('mesant', f)].map(x => x.join('/')); });
  ok(rg[0] === '2026-12-05/2026-12-05' && rg[1] === '2026-11-30/2026-12-05' && rg[2] === '2026-12-01/2026-12-05' && rg[3] === '2026-11-01/2026-11-30', `${nombre}: períodos hoy/semana/mes/mes pasado ${rg.join(' ')}`);
  await p.evaluate(() => document.getElementById('menu-ventasVend').click()); await p.waitForTimeout(500);
  const v = await p.evaluate(() => { const c = document.getElementById('bcVvCont'); return { t: c.innerText, fn: window.__fn, body: window.__bodies[0], act: document.getElementById('v-ventasVend').classList.contains('active'),
    filas: [...c.querySelectorAll('tr.vv-fila')].map(x => x.innerText.replace(/\s+/g, ' ')), pie: (c.querySelector('tfoot') || {}).innerText || '',
    hs: [...c.querySelectorAll('[data-per],[data-a],tr.vv-fila')].map(x => x.getBoundingClientRect().height), ins: [...c.querySelectorAll('.vv-in')].map(x => [x.getBoundingClientRect().height, parseFloat(getComputedStyle(x).fontSize)]),
    sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(v.act && v.fn === 'ventas_vendedora_detalle' && /^\d{4}-\d{2}-01$/.test(v.body.desde), `${nombre}: abre «Este mes» y lee la copia de ventas desde el día 1`);
  ok(v.filas.length === 2 && /ESTHER REYES/i.test(v.filas[0]) && /6,500\.00/.test(v.filas[0]) && /−RD\$ ?500\.00/.test(v.filas[0]) && /6,000\.00/.test(v.filas[0]) && /1,400\.00/.test(v.filas[0]), `${nombre}: Esther venta 6,500 − 500 = 6,000, ganancia 1,400 · ${v.filas[0]}`);
  ok(/Michell Felipe Baez/i.test(v.filas[1]) && /2,000\.00/.test(v.filas[1]) && /1,000\.00/.test(v.filas[1]), `${nombre}: Michell 2,000 y ganancia 1,000`);
  ok(!/Yeilin/i.test(v.t), `${nombre}: la cajera no sale como vendedora`);
  ok(/8,000\.00/.test(v.pie) && /2,400\.00/.test(v.pie) && /30%/.test(v.pie) && /\b3\b/.test(v.pie), `${nombre}: total neto 8,000, ganancia 2,400, 30%, 3 facturas · ${v.pie.replace(/\s+/g, ' ')}`);
  ok(v.hs.every(x => x >= 44) && v.ins.every(x => x[0] >= 48 && x[1] >= 16), `${nombre}: toques ≥ 44 px y campos 48 px / 16 px`);
  ok(v.sw <= v.vw + 1, `${nombre}: la página no se desborda (la tabla se desliza dentro de su caja)`);
  if (OUT) await p.locator('#v-ventasVend').screenshot({ path: `${OUT}/ventas-${nombre}.png` }).catch(() => {});
  await p.click('tr.vv-fila[data-v="697"]'); await p.waitForTimeout(150);
  const det = await p.evaluate(() => (document.querySelector('#bcVvCont tr.vv-det') || {}).innerText || '');
  ok(/Por categoría/.test(det) && /MOBILES/.test(det) && /5,000/.test(det) && /Santiago/i.test(det) && /Moca/i.test(det) && /3,250/.test(det), `${nombre}: al tocar Esther sale por categoría, sucursal y promedio`);
  if (OUT && nombre === 'pc') await p.locator('#v-ventasVend').screenshot({ path: `${OUT}/ventas-pc-detalle.png` }).catch(() => {});
  await p.selectOption('#bcVvSuc', '1'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => { const f = [...document.querySelectorAll('#bcVvCont tr.vv-fila')].map(x => x.innerText); const pie = document.querySelector('#bcVvCont tfoot').innerText; return /6,000\.00/.test(f[0]) && !/−RD/.test(f[0]) && /8,000\.00/.test(pie); }), `${nombre}: filtro Santiago (la devolución era de Moca, no se resta)`);
  await p.selectOption('#bcVvSuc', ''); await p.selectOption('#bcVvCat', 'PIEZAS'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => { const c = document.getElementById('bcVvCont'); const f = [...c.querySelectorAll('tr.vv-fila')].map(x => x.innerText); return f.length === 2 && /2,000\.00/.test(f[0]) && /1,000\.00/.test(f[1]) && /−RD\$ ?500/.test(f[1]); }), `${nombre}: filtro por categoría (piezas) resta también la devolución de piezas`);
  await p.selectOption('#bcVvCat', '');
  await p.click('[data-per="mesant"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => { const b = window.__bodies[window.__bodies.length - 1]; return /-01$/.test(b.desde) && b.desde < b.hasta && document.querySelector('[data-per="mesant"]').getAttribute('aria-pressed') === 'true'; }), `${nombre}: «Mes pasado» vuelve a pedir con sus fechas`);
  await p.fill('#bcVvDesde', '2026-09-01'); await p.fill('#bcVvHasta', '2026-12-31'); await p.click('[data-a="fechas"]'); await p.waitForTimeout(200);
  const n1 = await p.evaluate(() => window.__bodies.length);
  await p.fill('#bcVvDesde', '2026-11-10'); await p.fill('#bcVvHasta', '2026-11-20'); await p.click('[data-a="fechas"]'); await p.waitForTimeout(300);
  ok(await p.evaluate((n) => window.__bodies.length === n + 1 && window.__bodies[n].desde === '2026-11-10' && window.__bodies[n].hasta === '2026-11-20', n1), `${nombre}: fechas a mano (más de 3 meses se rechaza, 10–20 nov se pide)`);
  await p.evaluate(() => { window.__w = null; window.open = () => { const win = { document: { _h: '', write(x) { this._h += x; }, close() {} } }; window.__w = win; return win; }; document.querySelector('#bcVvCont [data-a="imprimir"]').click(); });
  ok(await p.evaluate(() => /Ventas por vendedora/.test(window.__w.document._h) && /Esther Reyes/.test(window.__w.document._h) && /8,000/.test(window.__w.document._h)), `${nombre}: imprimir`);
  // metas y aviso
  await p.click('[data-per="mes"]'); await p.waitForTimeout(400);
  const mt = await p.evaluate(() => document.getElementById('bcVvCont').innerText);
  ok(/Metas de la quincena · 1 al 15/.test(mt) && /Esther Reyes/i.test(mt) && /64%/.test(mt) && /Sin teléfono/.test(mt) && /Cumplida/.test(mt) && /105%/.test(mt), `${nombre}: metas de la quincena (Esther 64 %, sin teléfono; Michelle cumplida)`);
  ok(/Aviso diario/.test(mt) && /Apagado/.test(mt), `${nombre}: aviso diario se ve apagado`);
  if (OUT) await p.locator('#v-ventasVend').screenshot({ path: `${OUT}/ventas-${nombre}-metas.png` }).catch(() => {});
  await p.fill('#bcVvTel', '809-555-1234'); await p.click('[data-a="telGuardar"]'); await p.waitForTimeout(200);
  await p.click('[data-a="prueba"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__upd.some(u => u.t === 'metas_aviso_config' && u.v.telefono_prueba === '8095551234') && window.__inv && window.__inv.fn === 'metas-vendedoras-aviso' && window.__inv.body.modo === 'prueba' && /2 pruebas enviadas/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: guardar teléfono de prueba y «Enviar prueba» (modo prueba)`);
  await p.click('[data-a="activar"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__upd.some(u => u.t === 'metas_aviso_config' && u.v.activo === true) && /Activo/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: «Activar» pide confirmación y lo enciende`);
  await p.evaluate(() => { window.__sinMetas = true; }); await p.click('[data-per="mes"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => /Sin metas este mes/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: sin metas dice «Sin metas este mes»`);
  await p.evaluate(() => { window.__falla = true; }); await p.click('[data-per="hoy"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => /No se pudo cargar/.test(document.getElementById('bcVvCont').innerText) && /Reintentar/.test(document.getElementById('bcVvCont').innerText) && !/RD\$ ?0\.00/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: si falla dice «No se pudo cargar · Reintentar», no RD$ 0`);
  await p.evaluate(() => { isAdminUser = () => false; }); await p.waitForTimeout(2300);
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('menu-ventasVend')).display === 'none'), `${nombre}: sin admin el menú se oculta`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
