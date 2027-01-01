// 01-ene-2027 · Estado Mensual, estado de la contadora y Celulares por modelo. Datos inventados; la base de mentira corta en
// 1,000 filas como el servidor. Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/conta-estados.cjs [capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname, OUT = process.argv[2] || '';
let fail = 0; const ok = (c, t) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['pc', 1280, 900], ['movil', 390, 844], ['chico', 360, 740]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route(u => !/127\.0\.0\.1/.test(u.href), r => { const u = r.request().url();
    if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') });
    if (/tabler-icons.*\.css/.test(u) && process.env.TABLER && fs.existsSync(process.env.TABLER + '/tabler-icons.min.css')) return r.fulfill({ contentType: 'text/css', body: fs.readFileSync(process.env.TABLER + '/tabler-icons.min.css') });
    const f = /tabler-icons\.(woff2?|ttf)/.exec(u); if (f && process.env.TABLER) for (const d of ['/', '/fonts/']) { const x = process.env.TABLER + d + f[0]; if (fs.existsSync(x)) return r.fulfill({ body: fs.readFileSync(x) }); }
    return r.fulfill({ body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html?f=` + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => {
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
    sessionUser = { id: 'a1', nombre: 'Prueba', rol: 'admin', _tipo: 'admin', _permisos: {} }; window.isAdminUser = () => true; window.esDueno = () => !window.__noDueno; window.print = () => {};
    const V = []; let n = 0; const add = (f, l, v, c, cat, prod) => V.push({ id: String(++n).padStart(6, '0'), factura_id: f, codlocalidad: l, monto_venta: v, monto_costo: c, cantidad: 1, categoria: cat || 'PIEZAS', producto_id: prod === undefined ? '10' : prod, fecha: '2026-12-05' });
    for (let i = 0; i < 1500; i++) add('CO' + i, 1, 100, 60, 'MOBILES', 'A1');   // 150,000 / 90,000: pasa de 1,000 filas
    add('CR1', 4, 50000, 30000); add('CN00000009', 7, 20000, 15000, 'MOBILES', 'B2'); add('CO9001', 7, 30000, 20000);
    add('CNCO0001', 1, 10000, 6000, 'MOBILES', null);
    const F = (c, g) => ({ mes: '2026-12-01', codlocalidad: c, gastos: g.map(x => ({ concepto: x[0], monto: x[1] })), variables: c ? { garantias_pct: 1, tarjeta_pct: 0, tarjeta_parte: 0 } : { base: 'anterior' }, reparto: 'iguales', reparto_pct: {} });
    const T = { infoplus_ventas: V, conta_equilibrio: [F(0, [['Contadora', 9000]]), F(1, [['Alquiler', 20000], ['Luz', 4000]]), F(4, [['Alquiler', 10000]]), F(7, [['Alquiler', 8000]])],
      conta_movimientos: [{ id: 'm9', tipo: 'gasto', fecha: '2026-12-09', categoria: 'PagoQuitado', sucursal: 'Santiago', monto: 888, estado: 'descartado', renglon_equilibrio: 'Agua' }, { id: 'm1', tipo: 'gasto', fecha: '2026-12-07', categoria: 'Agua', sucursal: 'Santiago', monto: 1000, estado: 'confirmado', renglon_equilibrio: 'Agua' }, { id: 'm2', tipo: 'gasto', fecha: '2026-12-08', categoria: 'Flete', sucursal: 'Santiago', monto: 777, estado: 'por_confirmar' }],
      conta_asientos: [{ id: '1', numero: 1, fecha: '2026-12-01', sucursal: 'Navarrete', descripcion: 'x', referencia: 'APERTURA' }], conta_asiento_lineas: [{ id: '1', asiento_id: '1', cuenta_codigo: '110301', debe: 5, haber: 0 }] };
    window.__T = T;
    supabaseClient.from = t => { let r = (T[t] || []).slice(), a = 0, z = 999, uno = false; const q = {
      select() { return q; }, order() { return q; }, like() { return q; }, not() { return q; }, or() { return q; }, limit() { return q; }, lte() { return q; }, is() { return q; },
      neq(k, v) { r = r.filter(x => String(x[k]) !== String(v)); return q; }, eq(k, v) { r = r.filter(x => String(x[k]) === String(v)); return q; }, in(k, v) { r = r.filter(x => v.includes(x[k])); return q; },
      gte(k, v) { r = r.filter(x => x[k] >= v); return q; }, lt(k, v) { r = r.filter(x => x[k] < v); return q; }, range(d, h) { a = d; z = Math.min(h, d + 999); return q; }, maybeSingle() { uno = true; return q; }, single() { uno = true; return q; },
      then(res, rej) { return Promise.resolve(window.__falla === t ? { data: null, error: { message: 'fallo simulado' } } : { data: uno ? (r[0] || null) : r.slice(a, z + 1), error: null }).then(res, rej); } }; return q; };
    supabaseClient.rpc = async (fn, x) => { if (fn !== 'estado_mensual_cat') return { data: [], error: null };
      const s = V.filter(r => r.fecha >= x.p_ini && r.fecha < x.p_fin && (x.p_localidad == null || r.codlocalidad === x.p_localidad)), g = r => /^CN/.test(r.factura_id) ? -1 : 1;
      return { data: [{ categoria: 'X', venta: s.reduce((k, r) => k + g(r) * r.monto_venta, 0), costo: s.reduce((k, r) => k + g(r) * r.monto_costo, 0) }], error: null }; };
    supabaseClient.functions = { invoke: async () => ({ data: null, error: { message: 'x' } }) };
  });
  const ver = async (suc) => { await p.evaluate(async s => { document.getElementById('em_mes').value = '2026-12'; document.getElementById('em_sucursal').value = s; await renderEstadoMensual(); }, suc); await p.waitForTimeout(150); return p.evaluate(() => document.getElementById('em_contenido').innerText.replace(/\s+/g, ' ')); };
  await p.evaluate(async () => { try { nav('contabilidad'); } catch (e) {} await new Promise(r => setTimeout(r, 500)); contaTab('mensual'); });
  let t = await ver('');
  ok(/200,000\.00/.test(t) && /119,000\.00/.test(t), nombre + ': ventas y costo de las tres tiendas');
  ok(/Total Gastos RD\$ ?52,000\.00/.test(t) && /UTILIDAD NETA RD\$ ?29,000\.00/.test(t) && /resta además RD\$ ?2,000\.00/.test(t), nombre + ': gastos del equilibrio + pago confirmado = 52,000; utilidad 29,000; garantías aparte');
  ok(/Combinado \(Santiago, Moca y Navarrete\)/.test(t) && !/por ENCIMA|Vender para NO perder/.test(t) && !/[\u{1F300}-\u{1FAFF}✅⚠️]/u.test(t.replace(/[©®]/g, '')), nombre + ': nombra las tres, sin el equilibrio aparte ni emojis');
  ok(!/PagoQuitado/.test(t), nombre + ': lo quitado no aparece'); ok(/Flete · por confirmar/.test(t), nombre + ': lo que falta confirmar se ve y no suma');
  if (OUT) await p.screenshot({ path: `${OUT}/mensual-${nombre}.png` });
  const m = await p.evaluate(() => ({ h: [...document.querySelectorAll('#em_contenido .btn')].map(x => x.getBoundingClientRect().height), s: document.documentElement.scrollWidth, v: innerWidth }));
  ok(m.h.length === 3 && m.h.every(x => x >= 44) && m.s <= m.v + 1, nombre + ': botones ≥ 44 px y sin desborde');
  t = await ver('Navarrete'); ok(/10,000\.00/.test(t) && /Contadora \(su parte\) RD\$ ?3,000\.00/.test(t) && /PÉRDIDA NETA/.test(t), nombre + ': Navarrete sola, con su parte de los comunes');
  await p.evaluate(() => { window.__falla = 'conta_equilibrio'; }); t = await ver(''); ok(/No se pudo cargar/.test(t) && !/UTILIDAD/.test(t), nombre + ': si falla la lectura no enseña ceros');
  await p.evaluate(() => { window.__falla = ''; window.__noDueno = true; }); t = await ver(''); ok(!/Faltante de inventario/.test(t), nombre + ': la merma, solo el dueño'); await p.evaluate(() => { window.__noDueno = false; });
  const c = await p.evaluate(async () => { contaTab('estados'); document.getElementById('ef_mes').value = '2026-12'; document.getElementById('ef_sucursal').value = ''; await renderEstadoResultadosCPA(); return { d: _erCpa, t: document.getElementById('ef_contenido').innerText.replace(/\s+/g, ' ') }; });
  ok(c.d.contado === 180000 && c.d.credito === 50000 && c.d.otras === 0 && c.d.devoluciones === 30000 && c.d.costoPerp === 119000, nombre + ': contadora: 1,500 facturas completas y devoluciones con la misma regla de la base');
  ok(c.d.totalGastos === 52000 && /29,000\.00/.test(c.t), nombre + ': contadora: misma utilidad que el Estado Mensual');
  if (OUT) await p.screenshot({ path: `${OUT}/contadora-${nombre}.png` });
  const k = await p.evaluate(async () => { document.getElementById('em_sucursal').value = ''; await abrirReporteCelularesModelo(); const l = _celModeloData.lista; document.getElementById('modalCelModelo').remove(); return { u: l.reduce((s, x) => s + x.cant, 0), v: l.reduce((s, x) => s + x.venta, 0), d: l.some(x => /DEVOLUCIONES/.test(x.desc)) }; });
  ok(k.u === 1498 && k.v === 120000 && k.d, nombre + ': celulares por modelo: completo, con la devolución restada');
  const L = await p.evaluate(async () => (await _contaCargarLibro())[0].a.referencia); ok(L === 'APERTURA', nombre + ': el libro reconoce la apertura');
  const S = await p.evaluate(() => ['em_sucursal', 'ef_sucursal', 'mef_sucursal', 'rgto_sucursal'].every(i => [...document.getElementById(i).options].some(o => o.value === 'Navarrete'))); ok(S, nombre + ': Navarrete en las cuatro listas');
  ok(!errs.length, nombre + ': sin errores ' + errs.join(' | ')); await ctx.close();
 }
 await b.close(); console.log(fail ? fail + ' FALLAS' : 'Todo bien'); process.exit(fail ? 1 : 0); })();
