// 09-dic-2026 · «Compra con presupuesto» y «Liquidar lo parado» (bc-compra-liquidar.js). Datos de prueba, no toca Info Plus.
// Uso: node scripts/pruebas/servidor.cjs & ; node scripts/pruebas/compra-liquidar.cjs [carpeta-capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const CAP = process.argv[2] || '';
(async () => { const b = await chromium.launch(); let fallos = 0;
 const ok = (c, t, x) => { console.log((c ? 'PASS ' : 'FAIL ') + t + (c ? '' : ' · ' + JSON.stringify(x))); if (!c) fallos++; };
 const ITEMS = [
   { producto_id: '1085', descripcion: 'PANTALLA IPHONE 11', loc: 1, vendidos: 63, stock: 3, necesita: 63, faltan: 60, costo: 782.48, sobra_en: { '4': 17, '5': 30, '7': 8 } },
   { producto_id: '1085', descripcion: 'PANTALLA IPHONE 11', loc: 7, vendidos: 20, stock: 0, necesita: 20, faltan: 20, costo: 782.48, sobra_en: { '4': 17, '5': 30 } },
   { producto_id: '900', descripcion: 'COVER SIN COSTO', loc: 4, vendidos: 15, stock: 0, necesita: 15, faltan: 15, costo: 0, sobra_en: {} },
   { producto_id: '2000', descripcion: 'CELULAR CARO', loc: 1, vendidos: 10, stock: 0, necesita: 10, faltan: 10, costo: 20000, sobra_en: {} },
   { producto_id: '300', descripcion: 'CABLE BARATO', loc: 4, vendidos: 5, stock: 1, necesita: 5, faltan: 4, costo: 100, sobra_en: {} }
 ];
 const LIQ = { dias: 90, total: 3, valor_costo: 160000, sin_costo: 1, items: [
   { codigo: '2302', descripcion: 'TELEVISOR SMARTV', costo: 18000, precio: 20000, minimo: null, stock: 6, donde: { '4': 1, '7': 5 }, ultima_venta: '2026-04-28', dias_parado: 225, desc_pct: 20, precio_oferta: 18000, ya_al_costo: false },
   { codigo: '2306', descripcion: 'AIRE VIVAMAX', costo: 18821.43, precio: 27500, minimo: 25000, stock: 5, donde: { '1': 5 }, ultima_venta: null, dias_parado: null, desc_pct: 30, precio_oferta: 19250, ya_al_costo: false },
   { codigo: '77', descripcion: 'COVER ROTO', costo: 500, precio: 450, minimo: null, stock: 3, donde: { '1': 3 }, ultima_venta: '2026-01-02', dias_parado: 341, desc_pct: 20, precio_oferta: 500, ya_al_costo: true }] };
 for (const vp of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
   const ctx = await b.newContext({ viewport: vp });
   await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
   const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
   await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3000);
   if (vp.width === 1280) {
     const r = await p.evaluate((ITEMS) => {
       const R = BcCompraLiquidar.repartir;
       const cero = R(ITEMS, 0), poco = R(ITEMS, 50), mil = R(ITEMS, 1000), grande = R(ITEMS, 1e7);
       const pasesPorAlm = {}; grande.pases.forEach(x => { const k = x.producto_id + '@' + x.de; pasesPorAlm[k] = (pasesPorAlm[k] || 0) + x.unidades; });
       const sum = (rr) => rr.lineas.reduce((s, l) => s + l.subtotal, 0);
       return { cero, poco, mil, grande, pasesPorAlm, s1000: sum(mil), sG: sum(grande) };
     }, ITEMS);
     ok(r.cero.gastado === 0 && r.cero.lineas.length === 0 && r.cero.pases.length > 0, 'presupuesto 0: no compra nada, pero sí dice qué pasar entre tiendas', r.cero);
     ok(r.poco.gastado === 0 && r.poco.lineas.length === 0, 'presupuesto menor que la unidad más barata (RD$ 50 < 100): no compra', r.poco);
     ok(r.mil.gastado <= 1000 && Math.abs(r.s1000 - r.mil.gastado) < 0.01, 'nunca se pasa del presupuesto (RD$ 1,000)', r.mil);
     ok(r.grande.sinCosto.length === 1 && r.grande.sinCosto[0].producto_id === '900' && !r.grande.lineas.some(l => l.producto_id === '900'), 'los artículos sin costo van aparte y no se compran', r.grande.sinCosto);
     ok(r.pasesPorAlm['1085@5'] <= 30 && r.pasesPorAlm['1085@4'] <= 17 && (r.pasesPorAlm['1085@7'] || 0) <= 8, 'lo que sobra en una tienda no se reparte dos veces entre las que lo piden', r.pasesPorAlm);
     const p1085 = r.grande.pases.filter(x => x.producto_id === '1085').reduce((s, x) => s + x.unidades, 0);
     const c1085 = r.grande.lineas.filter(l => l.producto_id === '1085').reduce((s, l) => s + l.comprar, 0);
     ok(p1085 + c1085 === 80 && p1085 === 55, 'pantalla iPhone 11: faltan 80 entre Santiago y Navarrete → 55 se pasan (17 Moca + 30 2do Nivel + 8 Navarrete) y 25 se compran', { p1085, c1085 });
     ok(r.mil.lineas[0] && r.mil.lineas[0].producto_id === '1085' && r.mil.lineas[0].comprar === 1, 'prioridad: lo que más se vende primero (con RD$ 1,000 alcanza 1 pantalla)', r.mil.lineas);
     ok(r.mil.lineas.some(l => l.producto_id === '300') && !r.mil.lineas.some(l => l.producto_id === '2000'), 'si lo caro no cabe, sigue con lo que cabe (cable sí, celular de RD$ 20,000 no)', r.mil.lineas);
     ok(r.grande.noAlcanzo === 0 && Math.abs(r.sG - (25 * 782.48 + 10 * 20000 + 4 * 100)) < 0.01, 'con presupuesto de sobra se compra todo lo que falta', { g: r.grande.gastado, n: r.grande.noAlcanzo });
   }
   // Pantalla: las dos tarjetas con datos de prueba.
   await p.evaluate(({ ITEMS, LIQ }) => {
     window.__LIQ = LIQ; try { localStorage.setItem('bc_compra_presupuesto', '50000'); localStorage.removeItem('bc_ofertas_puestas'); } catch (e) {}
     const rpc0 = supabaseClient.rpc.bind(supabaseClient);
     supabaseClient.rpc = (n, a) => n === 'stats_compra_presupuesto' ? Promise.resolve({ data: { items: ITEMS }, error: null })
       : n === 'stats_liquidar_parado' ? Promise.resolve({ data: JSON.parse(JSON.stringify(window.__LIQ)), error: null }) : rpc0(n, a);
     window.isAdminUser = () => true; window._ensureInfoplusArticulos = async () => [];
     cache.infoplusArticulos = [{ codigo: '2306', descripcion: 'AIRE VIVAMAX', precio: 27500, costo: 18821.43, niveles: { '1': 27500 }, niveles_min: { '1': 25000 }, existencias: { '1': 5 } }];
     document.body.innerHTML = '<div id="app" style="padding:16px; max-width:1100px; margin:auto;"><div id="bcCompraPresupuesto"></div><div id="bcLiquidarParado"></div></div>';
     BcCompraLiquidar.pintar();
   }, { ITEMS, LIQ });
   await p.waitForTimeout(600);
   const m = await p.evaluate(() => {
     const t = [...document.querySelectorAll('#bcCompraPresupuesto button, #bcLiquidarParado button')].map(x => { const r = x.getBoundingClientRect(); return [x.textContent.trim(), Math.round(r.width), Math.round(r.height)]; });
     const i = document.getElementById('bcCompraMonto'); const ri = i.getBoundingClientRect();
     return { botones: t, input: [Math.round(ri.height), getComputedStyle(i).fontSize], texto: document.body.innerText, scrollX: document.documentElement.scrollWidth - innerWidth };
   });
   ok(m.botones.length >= 4 && m.botones.every(x => x[1] >= 44 && x[2] >= 44), vp.width + ' px: todos los botones miden 44 × 44 o más', m.botones);
   ok(m.input[0] >= 48 && m.input[1] === '16px', vp.width + ' px: campo del presupuesto de 48 px con letra de 16 px', m.input);
   ok(/Pedir al suplidor/.test(m.texto) && /Pasar entre tiendas/.test(m.texto) && /Navarrete/.test(m.texto) && /2do Nivel/.test(m.texto), vp.width + ' px: muestra pedir al suplidor y pasar entre tiendas', '');
   ok(/Sin ventas desde ene-2025/.test(m.texto) && /Ya está al costo o por debajo/.test(m.texto) && m.botones.filter(x => x[0] === 'Poner oferta').length === 2, vp.width + ' px: liquidar muestra la oferta y no ofrece bajar lo que ya está al costo', '');
   if (CAP) await p.screenshot({ path: CAP + '/compra-liquidar-' + vp.width + '.png', fullPage: true });
   if (vp.width === 1280) {
     await p.evaluate(() => BcCompraLiquidar.ponerOferta('2306')); await p.waitForTimeout(200);
     const f = await p.evaluate(() => ({ pr: document.getElementById('pc_1_precio') && document.getElementById('pc_1_precio').value, mi: document.getElementById('pc_1_minimo') && document.getElementById('pc_1_minimo').value, nota: (document.querySelector('#modalEditarPrecios') || {}).innerText || '' }));
     ok(f.pr === '19250' && f.mi === '19250' && /Oferta sugerida/.test(f.nota), '«Poner oferta» abre el editor de precios con la oferta escrita (precio y mínimo, nunca bajo el costo) y no guarda solo', f);
     if (CAP) await p.screenshot({ path: CAP + '/compra-liquidar-oferta.png' });
     const g = await p.evaluate(async () => {
       cache.infoplusArticulos[0].niveles = { '1': 19250 }; window.__LIQ.items[1].precio = 19250;
       document.getElementById('modalEditarPrecios').remove(); await new Promise(s => setTimeout(s, 900));
       return { txt: document.getElementById('bcLiquidarParado').innerText, botones: [...document.querySelectorAll('#bcLiquidarParado button')].filter(b => /Poner oferta/.test(b.textContent)).length };
     });
     ok(/Oferta puesta el/.test(g.txt) && g.botones === 1, 'después de guardar: la fila dice «Oferta puesta» y no sugiere otra rebaja sobre el precio ya rebajado', g);
   }
   ok(await p.evaluate(() => [...document.querySelectorAll('.bc-cl-tabla tbody td')].every(td => td.hasAttribute('data-label'))), vp.width + ' px: cada dato de las tablas lleva su nombre (para el celular)', '');
   ok(errs.length === 0, vp.width + ' px: sin errores de JavaScript', errs);
   await ctx.close();
 }
 await b.close(); console.log(fallos ? fallos + ' FALLA(S)' : 'TODO OK'); process.exit(fallos ? 1 : 0);
})();
