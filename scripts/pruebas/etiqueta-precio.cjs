// 04-dic-2026 · Etiquetas de precio desde Info Plus (módulo 2 copiado del programa de Moca). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/etiqueta-precio.cjs [capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['movil', 390, 844], ['pc', 1280, 900]]) {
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
      { codigo: '3070', descripcion: 'CELULAR IPHONE 16 PLUS  128GB', precio: 52000, existencias: { '4': 1 } },
      { codigo: '2481', descripcion: 'CELULAR IPHONE 13 PRO MAX', precio: 31500, existencias: { '4': 1 } },
      { codigo: '1912', descripcion: 'CELULAR TECNO GO 3', precio: 0, existencias: { '4': 1 } }];
    _ensureInfoplusArticulos = async () => {};
    window.__alm = null;
    supabaseClient.functions = { invoke: async (fn, o) => { window.__alm = o.body.codalmacen; return { data: { ok: true, items: [
      { imei: '352726620378822', codigo: '3070' }, { imei: '356985721377556', codigo: '2481' }, { imei: '357649324732497', codigo: '1912' } ] }, error: null }; } };
    window.__wins = []; window.open = () => { const win = { document: { _h: '', write(x) { this._h += x; }, close() {} }, print() { win.impreso = true; }, focus() {} }; window.__wins.push(win); return win; };
  });
  const btn = await p.evaluate(() => { const x = document.getElementById('bcepBtn'); return x && x.getBoundingClientRect().height; });
  ok(btn >= 44, `${nombre}: botón «Etiquetas de precio» en Etiquetas (${Math.round(btn)} px)`);
  await p.click('#bcepBtn'); await p.waitForSelector('#bcepModal label.it', { timeout: 8000 });
  const r = await p.evaluate(() => { const m = document.getElementById('bcepModal');
    return { alm: window.__alm, sel: !!m.querySelector('#bcepAlm'), t: m.innerText, filas: [...m.querySelectorAll('label.it')].map(x => ({ t: x.innerText.replace(/\s+/g, ' '), h: x.getBoundingClientRect().height, dis: x.querySelector('input').disabled })),
      fs: parseFloat(getComputedStyle(m.querySelector('#bcepBusq')).fontSize), bh: m.querySelector('#bcepBusq').getBoundingClientRect().height, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(r.alm === '4' && !r.sel && /Moca/.test(r.t), `${nombre}: la empleada ve solo su almacén (Moca, 4)`);
  ok(r.filas.length === 3 && r.filas.every(f => f.h >= 44), `${nombre}: 3 celulares, filas ≥ 44 px`);
  ok(r.filas.some(f => /IPHONE 16 PLUS/.test(f.t) && /RD\$52,000/.test(f.t)), `${nombre}: modelo sin «CELULAR» y precio de Info Plus`);
  ok(r.filas.find(f => /TECNO/.test(f.t)).dis && /sin precio/.test(r.filas.find(f => /TECNO/.test(f.t)).t), `${nombre}: sin precio no se puede marcar`);
  ok(r.fs >= 16 && r.bh >= 48 && r.sw <= r.vw + 1, `${nombre}: buscador ${r.bh}px/${r.fs}px, ancho ${r.sw}/${r.vw}`);
  ok(await p.evaluate(() => document.querySelector('#bcepModal [data-gb="352726620378822"]').value === '128GB'), `${nombre}: GB sacado de la descripción (128GB)`);
  await p.evaluate(() => { const c = document.querySelector('#bcepModal input[data-imei="352726620378822"]'); c.checked = true; c.dispatchEvent(new Event('change')); });
  await p.evaluate(() => { const c = document.querySelector('#bcepModal input[data-imei="356985721377556"]'); c.checked = true; c.dispatchEvent(new Event('change')); });
  await p.evaluate(() => { const g = document.querySelector('#bcepModal [data-gb="356985721377556"]'); g.value = '256gb'; g.dispatchEvent(new Event('change')); });
  const pb = await p.evaluate(() => { const b = document.querySelector('#bcepModal [data-a="imprimir"]'); return { t: b.innerText, h: b.getBoundingClientRect().height, d: b.disabled }; });
  ok(/Imprimir 2 etiquetas/.test(pb.t) && pb.h >= 54 && !pb.d, `${nombre}: botón principal «Imprimir 2 etiquetas» ${Math.round(pb.h)} px`);
  if (OUT) await p.locator('#bcepModal .caja').screenshot({ path: `${OUT}/etiqueta-precio-ventana-${nombre}.png` }).catch(() => {});
  await p.click('#bcepModal [data-a="imprimir"]'); await p.waitForTimeout(500);
  const hj = await p.evaluate(() => { const w = window.__wins[0]; return { h: w.document._h, imp: !!w.impreso }; });
  ok((hj.h.match(/class="bcep-lbl"/g) || []).length === 2 && hj.imp, `${nombre}: 2 etiquetas al imprimir`);
  ok(/size:57mm 32mm/.test(hj.h) && /IPHONE 16 PLUS/.test(hj.h) && /RD\$52,000/.test(hj.h) && /IMEI 352726620378822/.test(hj.h), `${nombre}: etiqueta 57×32 mm con modelo, precio e IMEI`);
  ok(/256GB/.test(hj.h) && /IPHONE 13 PRO MAX/.test(hj.h), `${nombre}: GB corregido a mano sale en la etiqueta`);
  if (OUT && nombre === 'pc') fs.writeFileSync(`${OUT}/etiquetas.html`, hj.h);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
