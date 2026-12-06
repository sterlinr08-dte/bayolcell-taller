// 06-dic-2026 · Ventas por vendedora: cruce de fechas (dueño). Noviembre lento (RD$9,000) y diciembre rápido (RD$2,000):
// al terminar las dos consultas, la pantalla y el impreso deben seguir en diciembre con RD$2,000.
// Repite con la consulta vieja fallando: el error no debe borrar ni tocar diciembre. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/vv-cruce-fechas.cjs
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname;
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['pc', 1280, 900], ['movil', 390, 844]]) {
  for (const [viejaFalla, lento] of [[false, '11'], [true, '11'], [false, '12'], [true, '12']].filter(([, l]) => !process.env.SOLO_LENTO || l === process.env.SOLO_LENTO)) {
   const caso = `${nombre}${lento === '12' ? ' · diciembre lento' : ''}${viejaFalla ? ' · noviembre falla' : ''}`;
   const ctx = await b.newContext({ viewport: { width: w, height: h } });
   await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
   const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
   await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
   await p.evaluate(([viejaFalla, lento]) => {
     document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
     sessionUser = { id: 'a1', nombre: 'Admin', rol: 'admin', _tipo: 'admin', _permisos: {} }; try { isAdminUser = () => true; } catch (e) {}
     const espera = (ms) => new Promise(r => setTimeout(r, ms));
     window.__pedidos = [];
     supabaseClient.rpc = async (fn, a) => {
       if (fn === 'ventas_vendedora_detalle') {
         window.__pedidos.push(a.p_ini);
         if (/^2026-11/.test(a.p_ini)) { await espera(lento === '11' ? 1800 : 150); if (viejaFalla) return { data: null, error: { message: 'falló noviembre' } };
           return { data: [{ factura: 'CO900', fecha: '2026-11-10', codempleado: '697', codlocalidad: 1, categoria: 'PIEZAS', venta: 9000, costo: 5000 }], error: null }; }
         await espera(lento === '12' && window.__arrancado ? 1800 : 150);
         return { data: [{ factura: 'CO200', fecha: '2026-12-02', codempleado: '697', codlocalidad: 1, categoria: 'PIEZAS', venta: 2000, costo: 1200 }], error: null };
       }
       return { data: [], error: null };
     };
     const q = { select() { return q; }, not() { return q; }, eq() { return q; }, maybeSingle: async () => ({ data: null, error: null }), then(r) { return Promise.resolve({ data: [], error: null }).then(r); } };
     supabaseClient.from = () => q;
     supabaseClient.functions = { invoke: async (fn, o) => ({ data: { ok: true, cobros: [] }, error: null }) };
     window.__wins = []; window.open = () => { const win = { document: { _h: '', write(x) { this._h += x; }, close() {} }, print() {}, focus() {} }; window.__wins.push(win); return win; };
   }, [viejaFalla, lento]);
   await p.evaluate(async () => { const w = (ms) => new Promise(r => setTimeout(r, ms)); try { nav('contabilidad'); } catch (e) {} await w(400); contaTab('equilibrio'); await w(1500); BayolEquilibrio.tab('vendedoras'); await w(800); window.__arrancado = true; });
   // noviembre (lento) y enseguida diciembre (rápido)
   await p.click('[data-per="mesant"]'); await p.waitForTimeout(50);
   const durante = await p.evaluate(() => document.querySelector('#bcVvCont [data-a="imprimir"]').disabled);
   await p.click('[data-per="mes"]'); await p.waitForTimeout(500);
   const dic = await p.evaluate(() => ({ t: document.getElementById('bcVvCont').innerText, imp: document.querySelector('#bcVvCont [data-a="imprimir"]').disabled, carg: bcVentasVend._st.cargando }));
   ok(durante, `${caso}: «Imprimir» apagado mientras carga`);
   if (lento === '11') ok(/01\/12\/2026/.test(dic.t) && /2,000\.00/.test(dic.t) && !/9,000/.test(dic.t), `${caso}: diciembre llega primero con RD$2,000`);
   else ok(!/9,000/.test(dic.t) && !/No se pudo cargar/.test(dic.t) && dic.carg === true && dic.imp === true, `${caso}: noviembre ya contestó y diciembre no: sin 9,000, sin error, sigue «Cargando» e «Imprimir» apagado`);
   await p.waitForTimeout(2300);   // termina la consulta vieja de noviembre
   const fin = await p.evaluate(() => { const c = document.getElementById('bcVvCont'); return { t: c.innerText, imp: c.querySelector('[data-a="imprimir"]').disabled, pedidos: window.__pedidos, st: bcVentasVend._st }; });
   const ult = fin.pedidos.slice(-2);
   ok(ult.length === 2 && /^2026-11/.test(ult[0]) && /^2026-12/.test(ult[1]), `${caso}: se pidió noviembre y enseguida diciembre (${fin.pedidos.join(', ')})`);
   ok(/Info Plus · 01\/12\/2026/.test(fin.t) && /2,000\.00/.test(fin.t) && !/9,000/.test(fin.t) && !/01\/11\/2026/.test(fin.t), `${caso}: después de llegar noviembre, la pantalla sigue en diciembre con RD$2,000`);
   ok(!/No se pudo cargar/.test(fin.t) && !fin.st.cargando && !fin.st.error && fin.st.datos && fin.st.datos.desde.slice(0, 7) === '2026-12', `${caso}: sin error, sin «Cargando» y los datos guardados son de diciembre`);
   ok(!fin.imp, `${caso}: «Imprimir» encendido (cifras del período elegido)`);
   await p.click('#bcVvCont [data-a="imprimir"]'); await p.waitForTimeout(300);
   const imp = await p.evaluate(() => window.__wins[0] && window.__wins[0].document._h);
   ok(imp && /01\/12\/2026/.test(imp) && /2,000/.test(imp) && !/9,000/.test(imp) && !/01\/11\/2026/.test(imp), `${caso}: el impreso dice diciembre y RD$2,000`);
   ok(errs.length === 0, `${caso}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
   await ctx.close();
  }
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
