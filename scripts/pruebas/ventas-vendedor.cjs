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
          { factura: 'CNF2', fecha: '2026-12-04', codempleado: '697', codlocalidad: 4, categoria: 'PIEZAS', venta: -500, costo: -200 } ].concat(window.__conCO ? [
          { factura: 'CO100', fecha: '2026-12-02', codempleado: '697', codlocalidad: 1, categoria: 'PIEZAS', venta: 10000, costo: 6000 },
          { factura: 'CR200', fecha: '2026-12-02', codempleado: '697', codlocalidad: 1, categoria: 'PIEZAS', venta: 7000, costo: 4000 },
          { factura: 'CNCO100', fecha: '2026-12-03', codempleado: '697', codlocalidad: 1, categoria: 'PIEZAS', venta: -1000, costo: -600 },
          { factura: 'CO300', fecha: '2026-12-03', codempleado: '748', codlocalidad: 1, categoria: 'MOBILES', venta: 5000, costo: 4000 } ] : []), error: null }; }
      if (fn === 'meta_vendedoras_hoy') return { data: window.__sinMetas ? [] : [
          { codlocalidad: 1, codempleado: '697', nombre: null, telefono: null, quincena: '1 al 15', meta: 60000, vendido: 38500, avance: 0.6417, ayer: 4200, quedan: 9, necesita_hoy: 2389 },
          { codlocalidad: 1, codempleado: '748', nombre: 'MICHELLE FELIPE BAEZ', telefono: '8091112222', quincena: '1 al 15', meta: 20000, vendido: 21000, avance: 1.05, ayer: 0, quedan: 9, necesita_hoy: 0 } ], error: null };
      return { data: [], error: null };   // el resto de Punto de equilibrio: vacío
    };
    const tabla = (t) => { const q = { _t: t, select() { return q; }, not() { return q; }, eq() { return q; },
      maybeSingle: async () => ({ data: t === 'vendedoras_comision' && window.__pct != null ? { pct: window.__pct } : null, error: null }), single: async () => ({ data: null, error: null }), in() { return q; }, gte() { return q; }, lt() { return q; }, lte() { return q; }, like() { return q; }, order() { return q; }, limit() { return q; }, upsert(v) { window.__upd.push({ t, v }); return Promise.resolve({ error: null }); },
      update(v) { window.__upd.push({ t, v }); return { eq: async () => ({ error: null }) }; },
      then(res) { return Promise.resolve({ data: t === 'tecnicos' ? [{ nombre: 'MICHELL FELIPE BAEZ', infoplus_codempleado: '748', activo: true }] : [], error: null }).then(res); } }; return q; };
    supabaseClient.from = tabla;
    supabaseClient.functions = { invoke: async (fn, o) => { window.__inv = { fn, body: o && o.body }; if (fn === 'infoplus-ingresos') return { data: { ok: true, cobros: window.__conCO ? [
      { recibo: 'I1', fecha: '2026-12-02', vendedora: '697', cobradora: '748', monto: 3000 }, { recibo: 'I2', fecha: '2026-12-03', vendedora: '748', cobradora: '748', monto: 2000 }] : [] }, error: null };
      return { data: { ok: true, resultados: [] }, error: null }; } };
    window.confirmar = async () => true;
  });
  await p.waitForTimeout(2200);
  await p.evaluate(async () => { const w = (ms) => new Promise(r => setTimeout(r, ms)); try { nav('contabilidad'); } catch (e) {} await w(400); contaTab('equilibrio'); await w(1500); });
  ok(await p.evaluate(() => [...document.querySelectorAll('#pe_contenido .pe-tab')].some(b => b.textContent.trim() === 'Vendedoras') && !document.getElementById('menu-ventasVend')), `${nombre}: «Vendedoras» es una pestaña de Punto de equilibrio y ya no está en el menú`);
  // fechas de los períodos (5-dic-2026 es sábado)
  const rg = await p.evaluate(() => { const f = new Date(2026, 11, 5); const r = bcVentasVend.rango; return [r('hoy', f), r('semana', f), r('mes', f), r('mesant', f)].map(x => x.join('/')); });
  ok(rg[0] === '2026-12-05/2026-12-05' && rg[1] === '2026-11-30/2026-12-05' && rg[2] === '2026-12-01/2026-12-05' && rg[3] === '2026-11-01/2026-11-30', `${nombre}: períodos hoy/semana/mes/mes pasado ${rg.join(' ')}`);
  await p.evaluate(() => BayolEquilibrio.tab('vendedoras')); await p.waitForTimeout(600);
  const v = await p.evaluate(() => { const c = document.getElementById('bcVvCont'); return { t: c.innerText, fn: window.__fn, body: window.__bodies[0], act: !!document.querySelector('#pe_contenido .pe-tab.on') && document.querySelector('#pe_contenido .pe-tab.on').textContent.trim() === 'Vendedoras',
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
  if (OUT) await p.locator('#conta-equilibrio').screenshot({ path: `${OUT}/ventas-${nombre}.png` }).catch(() => {});
  await p.click('tr.vv-fila[data-v="697"]'); await p.waitForTimeout(150);
  const det = await p.evaluate(() => (document.querySelector('#bcVvCont tr.vv-det') || {}).innerText || '');
  ok(/Por categoría/.test(det) && /MOBILES/.test(det) && /5,000/.test(det) && /Santiago/i.test(det) && /Moca/i.test(det) && /3,250/.test(det), `${nombre}: al tocar Esther sale por categoría, sucursal y promedio`);
  if (OUT && nombre === 'pc') await p.locator('#conta-equilibrio').screenshot({ path: `${OUT}/ventas-pc-detalle.png` }).catch(() => {});
  const fac = await p.evaluate(() => [...document.querySelectorAll('#bcVvCont .vv-fac tbody tr')].map(x => x.innerText.replace(/\s+/g, ' ')));
  ok(fac.length === 3 && /F2 devolución/.test(fac[0]) && /(−|-)RD\$ ?500|RD\$ ?-500/.test(fac[0]) && /^F2 02\/12\/2026 Moca/.test(fac[1]) && /^F1 01\/12\/2026 Santiago (Mobiles, Piezas|Piezas, Mobiles) RD\$ ?6,000\.00/.test(fac[2]) && /1,400\.00/.test(fac[2]), `${nombre}: lista de facturas de Esther (devolución arriba, F1 con 2 categorías) · ${fac.join(' | ')}`);
  ok(await p.evaluate(() => /Facturas · 2/.test(document.querySelector('#bcVvCont tr.vv-det').innerText)), `${nombre}: «Facturas · 2» (sin contar la devolución)`);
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
  ok(/Metas de la quincena · 1 al 15/.test(mt) && /Esther Reyes/i.test(mt) && /64%/.test(mt) && /Cumplida/.test(mt) && /105%/.test(mt), `${nombre}: metas de la quincena (Esther 64 %; Michelle cumplida)`);
  await p.click('[data-meta="4"]'); await p.waitForTimeout(600);
  ok(await p.evaluate(() => { const on = document.querySelector('#pe_contenido .pe-tab.on'); return on && on.textContent.trim() === 'Moca' && !!document.querySelector('#conta-equilibrio .pe-meta-f input'); }), `${nombre}: «Poner metas · Moca» lleva a la pestaña Moca con el campo de la meta`);
  await p.evaluate(() => BayolEquilibrio.tab('vendedoras')); await p.waitForTimeout(500);
  ok(!/Aviso diario|Enviar prueba/.test(mt), `${nombre}: sin envío de WhatsApp en la pantalla (lo hace Muse)`);
  if (OUT) await p.locator('#conta-equilibrio').screenshot({ path: `${OUT}/ventas-${nombre}-metas.png` }).catch(() => {});
  // comisión: contado (CO) − devoluciones de contado (CNCO) + cobros de la vendedora que vendió; % manual
  await p.evaluate(() => { window.__conCO = true; }); await p.click('[data-per="mes"]'); await p.waitForTimeout(500);
  const cm = await p.evaluate(() => { const t = document.getElementById('bcVvCont').innerText; const sec = document.querySelector('#bcVvCont table.vv-com'); return { t, filas: sec ? [...sec.querySelectorAll('tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')) : [] }; });
  ok(/Comisión · diciembre de 2026/i.test(cm.t) && /Ponga el % del mes/.test(cm.t) && cm.filas.length === 2 && /Esther Reyes RD\$ ?10,000\.00 −RD\$ ?1,000\.00 RD\$ ?3,000\.00 \(1\) RD\$ ?12,000\.00 —/i.test(cm.filas[0]), `${nombre}: comisión sin %: Esther 10,000 − 1,000 + 3,000 = 12,000 (el crédito CR no cuenta) · ${cm.filas.join(" | ") || cm.t.slice(cm.t.indexOf("Comisión"), cm.t.indexOf("Comisión") + 600).replace(/\s+/g, " ")}`);
  ok(/Michell Felipe Baez RD\$ ?5,000\.00 — RD\$ ?2,000\.00 \(1\) RD\$ ?7,000\.00/i.test(cm.filas[1] || ''), `${nombre}: Michell 5,000 + 2,000 de cobro = 7,000`);
  await p.fill('#bcVvPct', '2'); await p.click('[data-a="pctGuardar"]'); await p.waitForTimeout(300);
  const cm2 = await p.evaluate(() => { const sec = document.querySelector('#bcVvCont table.vv-com'); return { filas: [...sec.querySelectorAll('tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), pie: sec.querySelector('tfoot').innerText.replace(/\s+/g, ' '), up: window.__upd.find(u => u.t === 'vendedoras_comision') }; });
  ok(cm2.up && cm2.up.v.pct === 2 && /-12-01$/.test(cm2.up.v.mes) && /RD\$ ?240\.00$/.test(cm2.filas[0]) && /RD\$ ?140\.00$/.test(cm2.filas[1]) && /RD\$ ?380\.00$/.test(cm2.pie), `${nombre}: con 2 %: Esther 240, Michell 140, total 380 (guardado por mes)`);
  if (OUT && nombre === 'pc') await p.locator('#conta-equilibrio').screenshot({ path: `${OUT}/ventas-pc-comision.png` }).catch(() => {});
  await p.evaluate(() => { window.__conCO = false; });
  await p.evaluate(() => { window.__sinMetas = true; }); await p.click('[data-per="mes"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => /Sin metas este mes/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: sin metas dice «Sin metas este mes»`);
  await p.evaluate(() => { window.__falla = true; }); await p.click('[data-per="hoy"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => /No se pudo cargar/.test(document.getElementById('bcVvCont').innerText) && /Reintentar/.test(document.getElementById('bcVvCont').innerText) && !/RD\$ ?0\.00/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: si falla dice «No se pudo cargar · Reintentar», no RD$ 0`);
  await p.evaluate(() => { isAdminUser = () => false; window.esDueno = () => false; window.tienePermiso = () => false; bcVentasVend.pintar(); });
  ok(await p.evaluate(() => /Sin permiso/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: sin permiso de Contabilidad no muestra datos`);
  await p.evaluate(() => { window.tienePermiso = (k) => k === 'contabilidad_ver'; bcVentasVend.pintar(); });
  ok(await p.evaluate(() => !/Sin permiso/.test(document.getElementById('bcVvCont').innerText)), `${nombre}: con permiso de Contabilidad (sin ser admin) sí la ve`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
