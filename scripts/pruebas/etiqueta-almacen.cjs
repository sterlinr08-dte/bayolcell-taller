// 05-dic-2026 · Etiquetas de almacén (módulo 3 del programa de Moca): piezas de Info Plus + ubicación escrita. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/etiqueta-almacen.cjs [capturas]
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
    document.querySelectorAll('.view').forEach(x => x.classList.remove('active')); document.getElementById('v-etiquetas').classList.add('active');
    sessionUser = { id: 't9', nombre: 'Empleada Moca', rol: 'tecnico', _tipo: 'tecnico', sucursal_id: 's4', _permisos: { imprimir_diag: true } };
    cache.sucursalesEmp = [{ id: 's4', nombre: 'Moca' }]; cache.tecnicos = [{ id: 't9', sucursal_id: 's4' }];
    cache.infoplusArticulos = [
      { codigo: '2559', descripcion: 'PANTALLA SAMSUNG A15 4G CON BISEL', precio: 3200, existencias: { '4': 2 } },
      { codigo: '1665', descripcion: 'BATERIA IPHONE 11', precio: 1050, existencias: { '4': 5, '1': 3 } },
      { codigo: '9001', descripcion: 'PANTALLA OTRA SUCURSAL', precio: 1, existencias: { '1': 4 } },
      { codigo: '3070', descripcion: 'CELULAR IPHONE 16 PLUS 128GB', precio: 52000, existencias: { '4': 1 } },
      { codigo: '7777', descripcion: 'BATERIA AGOTADA', precio: 1, existencias: { '4': 0 } }];
    _ensureInfoplusArticulos = async () => {};
    try { localStorage.removeItem('bc_ealm_ub_4_1665'); localStorage.removeItem('bc_ealm_ub_4_2559'); } catch (e) {}
    window.__wins = []; window.open = () => { const win = { document: { _h: '', write(x) { this._h += x; }, close() {} }, print() { win.impreso = true; }, focus() {} }; window.__wins.push(win); return win; };
  });
  await p.waitForTimeout(1200);
  const btn = await p.evaluate(() => { const x = document.getElementById('bceaBtn'); return x && x.getBoundingClientRect().height; });
  ok(btn >= 44, `${nombre}: botón «Etiquetas de almacén» en Etiquetas (${Math.round(btn)} px)`);
  await p.click('#bceaBtn'); await p.waitForSelector('#bceaModal label.it', { timeout: 8000 });
  const r = await p.evaluate(() => { const m = document.getElementById('bceaModal');
    return { sel: !!m.querySelector('#bceaAlm'), t: m.innerText, filas: [...m.querySelectorAll('label.it')].map(x => ({ t: x.innerText.replace(/\s+/g, ' '), h: x.getBoundingClientRect().height })),
      ub: [...m.querySelectorAll('input.ub')].map(x => [x.getBoundingClientRect().height, parseFloat(getComputedStyle(x).fontSize)]), sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(!r.sel && /Moca/.test(r.t), `${nombre}: la empleada ve solo su almacén (Moca)`);
  ok(r.filas.length === 2 && /Bateria Iphone 11/.test(r.filas[0].t) && /Pantalla Samsung A15/.test(r.filas[1].t), `${nombre}: solo piezas con existencia en Moca, sin celulares ni agotadas, en orden · ${r.filas.map(f => f.t).join(' | ')}`);
  ok(r.filas.every(f => f.h >= 44) && r.ub.every(x => x[0] >= 48 && x[1] >= 16) && r.sw <= r.vw + 1, `${nombre}: filas ≥ 44 px, ubicación 48 px / 16 px, sin desborde`);
  await p.evaluate(() => { const g = document.querySelector('#bceaModal [data-ub="2559"]'); g.value = 'Gaveta 3 - B'; g.dispatchEvent(new Event('change')); });
  const s1 = await p.evaluate(() => ({ marcado: document.querySelector('#bceaModal input[data-cod="2559"]').checked, guard: localStorage.getItem('bc_ealm_ub_4_2559'), prev: (document.querySelector('#bceaModal .prev') || {}).innerText || '', btn: document.querySelector('#bceaModal [data-a="imprimir"]').innerText }));
  ok(s1.marcado && s1.guard === 'Gaveta 3 - B' && /Gaveta 3 - B/.test(s1.prev) && /Pantalla Samsung A15/.test(s1.prev) && /Cód\. 2559/.test(s1.prev) && /Pantallas/.test(s1.prev) && !/📱/.test(s1.prev), `${nombre}: escribir la ubicación la marca, la recuerda y la vista previa sale como la de Moca`);
  if (OUT) await p.locator('#bceaModal .caja').screenshot({ path: `${OUT}/etiqueta-almacen-${nombre}.png` }).catch(() => {});
  await p.evaluate(() => { const c = document.querySelector('#bceaModal input[data-cod="1665"]'); c.checked = true; c.dispatchEvent(new Event('change')); });
  await p.click('#bceaModal [data-a="imprimir"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => window.__wins.length === 0), `${nombre}: no imprime si una marcada no tiene ubicación`);
  await p.evaluate(() => { const g = document.querySelector('#bceaModal [data-ub="1665"]'); g.value = 'Estante 1'; g.dispatchEvent(new Event('change')); });
  await p.click('#bceaModal [data-a="imprimir"]'); await p.waitForTimeout(500);
  const h1 = await p.evaluate(() => window.__wins[0] && window.__wins[0].document._h);
  ok(h1 && (h1.match(/class="bcea-lbl"/g) || []).length === 2 && /Estante 1/.test(h1) && /Gaveta 3 - B/.test(h1) && /size:57mm 32mm/.test(h1), `${nombre}: imprime 2 etiquetas de 2.25×1.25"`);
  await p.click('#bceaModal [data-a="cerrar"]'); await p.click('#bceaBtn'); await p.waitForSelector('#bceaModal label.it', { timeout: 8000 });
  ok(await p.evaluate(() => document.querySelector('#bceaModal [data-ub="2559"]').value === 'Gaveta 3 - B'), `${nombre}: al volver a abrir recuerda la ubicación`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
