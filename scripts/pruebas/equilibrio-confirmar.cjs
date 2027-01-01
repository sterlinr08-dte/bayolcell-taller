/* Punto de equilibrio · «Por confirmar» y gastos fijos (dueño, 01-ene-2027, opción B). DATOS INVENTADOS; base de mentira en la página.
 * Servidor: node scripts/pruebas/servidor.cjs. Uso: TABLER=<carpeta> node scripts/pruebas/equilibrio-confirmar.cjs [carpeta de capturas] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), O = process.argv[2]; let mal = 0;
const ok = (v, t, d) => { console.log((v ? 'PASS ' : 'FAIL ') + t + (v || d === undefined ? '' : ' ' + JSON.stringify(d))); if (!v) mal++; };
(async () => {
  const b = await chromium.launch();
  await Promise.all([360, 390, 1280].map(async (W) => {
    const c = await b.newContext({ viewport: { width: W, height: 844 }, isMobile: W < 1000, hasTouch: W < 1000, serviceWorkers: 'block' }), p = await c.newPage(), E = []; p.on('pageerror', (e) => E.push(e.message));
    await c.route((u) => !/127\.0\.0\.1/.test(u.href), (r) => { const u = r.request().url(), T = process.env.TABLER;
      if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(__dirname, 'supabase-stub.js'), 'utf8') });
      if (T && /tabler-icons\.min\.css/.test(u)) return r.fulfill({ contentType: 'text/css', body: fs.readFileSync(T + '/t.css') });
      if (T && /tabler-icons\.woff2/.test(u)) return r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(T + '/fonts/tabler-icons.woff2') }); return r.fulfill({ body: '' }); });
    await p.clock.install({ time: new Date('2027-01-06T10:00:00-04:00') }); await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`); await p.clock.runFor(4000);
    const w = async (n) => { for (let i = 0; i < 4; i++) { await p.clock.runFor((n || 800) / 4); await p.waitForTimeout(15); } };
    await p.evaluate(() => {
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      sessionUser = { id: 'a1', nombre: 'Prueba', rol: 'admin', _tipo: 'admin', _permisos: {} }; window.isAdminUser = () => true; window.esDueno = () => true; localStorage.setItem('bc_pe_demora_off', '1');
      const F = (m, c, g) => ({ mes: m + '-01', codlocalidad: c, actualizado_en: 'v1', gastos: g.map((x) => Object.assign({ concepto: x[0], monto: x[1] }, x[2] || {})), variables: c ? { garantias_pct: 0, tarjeta_pct: 0, tarjeta_parte: 0 } : { base: 'anterior' }, reparto: 'venta', reparto_pct: {} });
      const M = (id, f, m, s, r, e, x) => Object.assign({ id, tipo: 'gasto', fecha: f, monto: m, sucursal: s, renglon_equilibrio: r, estado: e, anotado_por: 'Duet', mes_corresponde: null, referencia: 'R' + id, comprobante: null, proveedor_nombre: null }, x || {});
      // Diciembre quedó sin alquiler ni contadora: el monto fijo sale de noviembre.
      window.DB = { conta_equilibrio: [F('2026-11', 0, [['Contadora', 10000]]), F('2026-11', 1, [['ALQUILER', 40000], ['Luz (Edenorte)', 9000]]), F('2026-11', 4, [['Alquiler', 20000]]),
        F('2026-12', 0, [['Contadora', ''], ['Info Plus', 4500], ['Supabase y hosting', 1500, { fijo: false }]]), F('2026-12', 1, [['Alquiler', ''], ['Luz (Edenorte)', 8500], ['Nómina de la tienda (sueldos)', 80000]]), F('2026-12', 4, [['Alquiler', 21000], ['Internet y teléfono', 2500]]), F('2026-12', 7, [['Alquiler', 15000]])],
        conta_movimientos: [M('1', '2027-01-05', 6350, 'Santiago', 'Luz (Edenorte)', 'por_confirmar', { proveedor_nombre: 'EDENORTE', comprobante: '2027-01/a.jpg' }), M('2', '2027-01-06', 2895, 'Moca', 'Internet y teléfono', 'por_confirmar'), M('3', '2027-01-06', 2895, 'Moca', 'Internet y teléfono', 'por_confirmar', { referencia: 'R3' })] };
      window.LOG = [];
      supabaseClient.from = (t) => { let r = (DB[t] || []).slice(), up = null; const q = new Proxy({}, { get: (_, k) => k === 'then' ? (a, z) => Promise.resolve().then(() => { if (up) { LOG.push(['update', up, r.map((y) => y.id)]); if (window.FALLA_MOV) return { data: null, error: { message: 'x' } }; r.forEach((y) => Object.assign(y, up)); } return { data: JSON.parse(JSON.stringify(r)), error: null }; }).then(a, z) : (...x) => {
        if (k === 'update') up = x[0]; if (k === 'eq') r = r.filter((y) => String(y[x[0]]) === String(x[1])); if (k === 'in') r = r.filter((y) => x[1].map(String).includes(String(y[x[0]])));
        if (k === 'or') { const m = /eq\.(\d{4}-\d{2})/.exec(x[0])[1]; r = r.filter((y) => (y.mes_corresponde || y.fecha).slice(0, 7) === m); } return q; } }); return q; };
      supabaseClient.rpc = async (n, x) => {
        if (n === 'conta_equilibrio_guardar_captura') { LOG.push(['guardar']); if (window.FALLA_EQ) return { data: null, error: { message: 'x' } }; const mes = x.p_mes; DB.conta_equilibrio = DB.conta_equilibrio.filter((f) => f.mes !== mes); x.p_filas.forEach((f) => DB.conta_equilibrio.push(Object.assign(JSON.parse(JSON.stringify(f)), { actualizado_en: 'v' + LOG.length, gastos: f.gastos.map((g) => g.captura ? Object.assign(JSON.parse(JSON.stringify(g)), { captura: Object.assign({}, g.captura, { guardado_en: 'srv' }) }) : g) }))); return { data: DB.conta_equilibrio.filter((f) => f.mes === mes), error: null }; }
        const v = n === 'estado_mensual_cat' && x.p_ini < '2027'; return { data: v ? [{ venta: 500000, costo: 350000 }] : n === 'facturas_por_tienda' && x.p_ini < '2027' ? [1, 4, 7].map((k) => ({ codlocalidad: k, facturas: 90 })) : [], error: null }; };
      nav('contabilidad'); });
    await w(1000); await p.evaluate(() => contaTab('equilibrio')); await w(3500);
    const S = () => p.evaluate(() => { const s = document.querySelector('.pe-pc'); return s ? { t: s.innerText.replace(/\s+/g, ' '), n: s.querySelectorAll('li').length, b: (s.querySelector('.pe-pc-t') || {}).innerText || '' } : null; }), GA = () => p.evaluate(() => BayolEquilibrio.calcular());
    const fijos = async (c) => (await GA()).tiendas.find((x) => x.t.cod === c).gf, gastos = (c) => p.evaluate((c) => (DB.conta_equilibrio.find((f) => f.mes === '2027-01-01' && f.codlocalidad === c) || { gastos: [] }).gastos, c);
    const toca = async (sel) => { await p.locator(sel).first().click(); await w(); }, fila = (t) => `.pe-pc li:has-text("${t}")`;
    let s = await S();
    ok(s && s.n === 8 && /ALQUILER Santiago · fijo RD\$ 40,000\.00/.test(s.t) && /Contadora Común · fijo RD\$ 10,000\.00/.test(s.t) && /Alquiler Moca · fijo RD\$ 21,000\.00/.test(s.t), W + ': fijos con el último monto, aunque diciembre quedara en blanco', s);
    ok(!/Supabase/.test(s.t) && !/Nómina/.test(s.t) && !/8,500/.test(s.t), W + ': ni nómina, ni lo marcado «no es fijo», ni la luz como fija', s);
    ok(/Confirmar 6 · RD\$ 96,850\.00/.test(s.b) && (s.t.match(/Hay otro igual/g) || []).length === 2, W + ': los dos iguales se avisan y no entran en «Confirmar»', s);
    const a0 = await fijos(1); ok((await p.evaluate(() => LOG.length)) === 0, W + ': abrir no escribe nada');
    const m = await p.evaluate(() => ({ x: document.documentElement.scrollWidth > innerWidth, chico: [...document.querySelectorAll('.pe-pc button')].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length, alto: document.querySelector('.pe-pc-t').getBoundingClientRect().height, sale: [...document.querySelectorAll('.pe-pc *')].some((e) => e.getBoundingClientRect().right > innerWidth) }));
    ok(!m.x && !m.chico && m.alto >= 54 && !m.sale, W + ': botones de 44 o más, principal 54, nada se sale', m);
    if (O) { await p.evaluate(() => document.querySelector('.pe-pc').scrollIntoView({ block: 'center' })); await p.locator('.pe-pc').screenshot({ path: `${O}/confirmar-${W}.png` }); }
    // Pago: un toque, y deshacer.
    await p.evaluate(() => { const b = document.querySelector('[aria-label^="Confirmar Luz"]'); b.click(); b.click(); }); await w();
    ok((await p.evaluate(() => DB.conta_movimientos[0].estado)) === 'confirmado' && (await p.evaluate(() => LOG.filter((x) => x[0] === 'update').length)) === 1, W + ': doble toque confirma el pago una sola vez');
    ok((await fijos(1)) === a0 - 8500 + 6350, W + ': el pago real reemplaza el estimado', [a0, await fijos(1)]);
    await toca('.pe-pc-h button'); ok((await p.evaluate(() => DB.conta_movimientos[0].estado)) === 'por_confirmar' && (await fijos(1)) === a0, W + ': Deshacer lo devuelve');
    // Fijo con otro monto.
    await toca(fila('ALQUILER') + ' .pe-pc-n'); await p.locator(fila('ALQUILER') + ' input').fill('42000'); await p.locator(fila('ALQUILER') + ' input').blur(); await w();
    if (O) await p.locator('.pe-pc').screenshot({ path: `${O}/confirmar-abierto-${W}.png` });
    await toca(fila('ALQUILER') + ' .pe-pc-k'); let g = (await gastos(1)).filter((x) => /alquiler/i.test(x.concepto));
    ok(g.length === 1 && g[0].monto === 42000 && g[0].fijo === true && g[0].captura.estado === 'confirmado' && !(await p.evaluate(() => BayolEquilibrio._estado().sucio)), W + ': el fijo queda guardado en su renglón, sin duplicarlo', g);
    ok((await fijos(1)) === a0 + 42000, W + ': suma una sola vez', await fijos(1));
    await toca('.pe-pc-h button'); g = (await gastos(1)).filter((x) => /alquiler/i.test(x.concepto)); ok(g.every((x) => x.monto === '') && (await fijos(1)) === a0, W + ': Deshacer limpia el renglón', g);
    // Fallos: nada queda a medias.
    await p.evaluate(() => { window.FALLA_EQ = 1; }); await toca('.pe-pc-t'); ok((await p.evaluate(() => DB.conta_movimientos[0].estado)) === 'por_confirmar' && (await fijos(1)) === a0 && (await S()).n === 8, W + ': si no guarda los fijos, no toca los pagos');
    await p.evaluate(() => { window.FALLA_EQ = 0; }); await p.evaluate(() => { BayolEquilibrio._estado().sucio = true; }); await toca('.pe-pc-k'); ok((await S()).n === 8, W + ': con cambios sin guardar, primero pide guardar'); await p.evaluate(() => { BayolEquilibrio._estado().sucio = false; });
    // Todos.
    await toca('.pe-pc-t'); s = await S(); ok(s.n === 2 && /6 confirmados/.test(s.t) && s.b === '', W + ': confirma los 6 y deja los dos iguales', s);
    // Llega el pago real del alquiler: manda el pago, no se cuenta doble.
    const antes = await fijos(4); await p.evaluate(() => DB.conta_movimientos.push({ id: '9', tipo: 'gasto', fecha: '2027-01-06', monto: 21500, sucursal: 'Moca', renglon_equilibrio: 'Alquiler', estado: 'confirmado', anotado_por: 'Duet', referencia: 'R9' }));
    await p.evaluate(() => BayolEquilibrio.recargar()); await w(3500); ok((await fijos(4)) === antes + 500, W + ': el pago real reemplaza al fijo, no se suma encima', [antes, await fijos(4)]);
    // El pago trae otro nombre del mismo gasto: reemplaza lo anotado, no se suma.
    const com = async () => (await GA()).tiendas.reduce((t, x) => t + x.gc, 0), c0 = await com(); await p.evaluate(() => DB.conta_movimientos.push({ id: '10', tipo: 'gasto', fecha: '2027-01-06', monto: 10500, sucursal: 'General', renglon_equilibrio: 'Pago al contador (N)', estado: 'confirmado', anotado_por: 'Duet', referencia: 'R10' }));
    await p.evaluate(() => BayolEquilibrio.recargar()); await w(3500); ok(Math.abs((await com()) - c0 - 500) < 0.01, W + ': «Pago al contador» reemplaza a «Contadora», no se cuenta doble', [c0, await com()]);
    // Quitar uno de los iguales.
    await toca(fila('Internet') + ' .pe-pc-n'); await toca(fila('Internet') + ' .no'); s = await S(); ok(s.n === 1 && !/Hay otro igual/.test(s.t) && (await p.evaluate(() => DB.conta_movimientos.filter((x) => x.estado === 'descartado').length)) === 1, W + ': Quitar no borra, solo descarta', s);
    // Marcar un gasto cualquiera como fijo.
    await p.evaluate(() => BayolEquilibrio.tab(1)); await w(); const fj = p.locator('.pc-gasto:has(input[value="Luz (Edenorte)"]) [title="Fijo cada mes"]'); ok((await fj.count()) === 0, W + ': un renglón que sale de pagos no lleva el botón de fijo');
    const ag = p.locator('.pc-gasto:has(input[value="ALQUILER"]) [title="Fijo cada mes"], .pc-gasto:has(input[value="Alquiler"]) [title="Fijo cada mes"]').first(); ok((await ag.getAttribute('aria-pressed')) === 'true', W + ': el alquiler sale marcado como fijo');
    const bx = await ag.boundingBox(); ok(bx.width >= 44 && bx.height >= 44 && bx.x + bx.width <= W && !(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), W + ': botón de fijo cabe', bx);
    if (O) { await ag.evaluate((e) => e.scrollIntoView({ block: 'center' })); await p.screenshot({ path: `${O}/fijo-${W}.png` }); }
    // Mes cerrado: no propone fijos.
    await p.evaluate(() => BayolEquilibrio.tab('general')); await p.evaluate(() => BayolEquilibrio.mes('2026-12')); await w(3500); s = await S(); ok(!s, W + ': diciembre no propone fijos', s);
    ok(!E.length, W + ': sin errores', E); await c.close();
  }));
  await b.close(); console.log(mal ? mal + ' FALLAS' : 'Todo bien'); process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(1); });
