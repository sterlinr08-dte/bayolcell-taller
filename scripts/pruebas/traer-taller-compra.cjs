// 02-dic-2026 · «Traer del almacén Taller»: cada equipo dice de qué compra vino (dueño: «aquí se puede poner de qué
// compra viene ese equipo»). Datos inventados. Correr: node scripts/pruebas/servidor.cjs &  y luego
// node scripts/pruebas/traer-taller-compra.cjs [carpeta de capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['movil', 390, 844], ['pc', 1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  await p.evaluate(() => {
    sessionUser = { id: 'a1', nombre: 'Admin', rol: 'admin', _tipo: 'admin', _permisos: {} };
    try { isAdminUser = () => true; } catch (e) {}
    cache.refurb = []; cache.lotes = [];
    const ITEMS = [
      { imei: '352590370787065', codigo: '1125', descripcion: 'CELULAR IPHONE 12 NORMAL' },
      { imei: '356714086192388', codigo: '2478', descripcion: 'CELULAR IPHONE 8G PLUS' },
      { imei: '350000000000001', codigo: '2733', descripcion: 'CELULAR IPHONE 11 PRO' }];   // sin compra registrada
    const SER = [
      { imei: '352590370787065', proveedor: 'YVES BAYOL', factura: 'C00001583', fecha: '2025-04-11', costo: 11768.0001 },
      { imei: '356714086192388', proveedor: 'CONTADO', factura: 'C00001937', fecha: '2026-07-07', costo: 3000 }];
    window.__ser = 0;
    supabaseClient.functions = { invoke: async () => ({ data: { ok: true, items: ITEMS }, error: null }) };
    const real = supabaseClient.from.bind(supabaseClient);
    supabaseClient.from = (t) => {
      if (t === 'equipos_refurbish') return { select() { return { in() { return Promise.resolve({ data: [], error: null }); } }; } };
      if (t === 'infoplus_seriales') return { select() { return { in(k, ids) { window.__ser++; return window.__fallaSer ? Promise.reject(new Error('caída')) : Promise.resolve({ data: SER.filter(x => ids.includes(x.imei)), error: null }); } }; } };
      return real(t);
    };
    const ARTS = { '1125': { codigo: '1125', descripcion: 'CELULAR IPHONE 12 NORMAL', costo: 11643, marca: 'APPLE' }, '2478': { codigo: '2478', descripcion: 'CELULAR IPHONE 8G PLUS', costo: 5238.41, marca: 'APPLE' }, '2733': { codigo: '2733', descripcion: 'CELULAR IPHONE 11 PRO', costo: 10735.22, marca: 'APPLE' } };
    _ensureInfoplusArticulos = async () => {}; _findInfoplusArt = c => ARTS[String(c)] || null;
  });
  await p.evaluate(() => traerDelTaller()); await p.waitForSelector('#modalGenerico .trtFila', { timeout: 10000 });
  const r = await p.evaluate(() => { const m = document.getElementById('modalGenerico');
    const filas = [...m.querySelectorAll('.trtFila')].map(f => ({ t: f.innerText.replace(/\s+/g, ' ').trim(), h: f.getBoundingClientRect().height, cfs: parseFloat(getComputedStyle(f.querySelector('.trtCompra')).fontSize), der: f.querySelector('.trtCompra').getBoundingClientRect().right, cajaDer: f.parentElement.getBoundingClientRect().right }));
    const bq = document.getElementById('trtBuscar').getBoundingClientRect();
    return { filas, ser: window.__ser, ph: document.getElementById('trtBuscar').placeholder, bqH: bq.height, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(r.filas.length === 3, `${nombre}: salen los 3 equipos`);
  ok(/Compra C00001583 · YVES BAYOL · 11\/04\/2025 · costó RD\$ ?11,768\.00/.test(r.filas[0].t), `${nombre}: equipo 1 con su compra, proveedor, fecha y costo → ${r.filas[0].t.slice(-70)}`);
  ok(/Costo RD\$ ?11,643\.00/.test(r.filas[0].t), `${nombre}: sigue saliendo el costo actual del artículo`);
  ok(/Compra C00001937 · CONTADO · 07\/07\/2026 · costó RD\$ ?3,000\.00/.test(r.filas[1].t), `${nombre}: equipo 2 con su compra`);
  ok(/Compra: no aparece en las compras de Info Plus/.test(r.filas[2].t), `${nombre}: equipo sin compra lo dice claro`);
  ok(r.ser === 1, `${nombre}: una sola consulta de compras (${r.ser})`);
  ok(r.filas.every(f => f.h >= 44 && f.cfs >= 13), `${nombre}: filas ≥ 44 px y letra de la compra ≥ 13 px (${r.filas.map(f => Math.round(f.h) + '/' + f.cfs).join(', ')})`);
  ok(r.filas.every(f => f.der <= f.cajaDer + 1) && r.sw <= r.vw + 1, `${nombre}: la línea de la compra no se sale`);
  ok(/compra/.test(r.ph) && r.bqH >= 48, `${nombre}: el buscador avisa que busca por compra y mide ${Math.round(r.bqH)} px`);
  await p.fill('#trtBuscar', 'C00001937'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => [...document.querySelectorAll('#modalGenerico .trtFila')].filter(f => !f.hidden).length) === 1, `${nombre}: buscar por número de compra deja 1`);
  await p.fill('#trtBuscar', 'yves'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => [...document.querySelectorAll('#modalGenerico .trtFila')].filter(f => !f.hidden).length) === 1, `${nombre}: buscar por proveedor deja 1`);
  await p.fill('#trtBuscar', ''); await p.waitForTimeout(150);
  if (OUT) await p.locator('#modalGenerico').screenshot({ path: `${OUT}/traer-taller-compra-${nombre}.png` }).catch(() => {});
  // Si la consulta de compras falla, la lista sale igual (sin la compra).
  await p.evaluate(() => { window.__fallaSer = true; document.getElementById('modalGenerico').remove(); return traerDelTaller(); }); await p.waitForSelector('#modalGenerico .trtFila', { timeout: 10000 });
  const n2 = await p.evaluate(() => ({ n: document.querySelectorAll('#modalGenerico .trtFila').length, t: document.querySelector('#modalGenerico .trtFila').innerText }));
  ok(n2.n === 3 && /no aparece en las compras/.test(n2.t), `${nombre}: si falla la consulta de compras, la lista sale igual`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0); })();
