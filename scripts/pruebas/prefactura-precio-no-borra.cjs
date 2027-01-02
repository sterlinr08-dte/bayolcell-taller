// 02-ene-2027 · Cambiar un precio en Prefactura no borra la venta (casilla, otro nivel al agregar y prefactura guardada). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/prefactura-precio-no-borra.cjs
const { chromium } = require('playwright'), fs = require('fs'); let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch();
  await Promise.all([[390, 750], [1280, 720], [1920, 950]].map(async ([W, H]) => {
    const tac = W < 1000, c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: tac, isMobile: tac, serviceWorkers: 'block' }), p = await c.newPage(), E = [], w = (m) => p.waitForTimeout(m); p.on('pageerror', (e) => E.push(e.message.slice(0, 160)));
    await c.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => (/supabase-js/.test(r.request().url()) ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') }) : r.fulfill({ body: '' })));
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`); await w(3000);
    await p.evaluate(() => { sessionUser = { id: 'u1', nombre: 'Prueba', rol: 'admin', _tipo: 'usuario' }; tienePermiso = (x) => x === 'recepcion_ver'; isAdminUser = () => true; document.body.classList.add('logged-in');
      document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none'; document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block';
      cache.infoplusArticulos = Array.from({ length: 5 }, (_, i) => ({ codigo: String(10 + i), descripcion: 'CARGADOR ' + i, precio: 450, niveles: { 1: 450, 2: 400 }, existencias: { 1: 9, 7: 9 } })); _ensureInfoplusArticulos = window._ensureInfoplusArticulos = async () => cache.infoplusArticulos;
      _rpEsSerial = window._rpEsSerial = async () => false; nav('recepcion'); }); await w(900);
    const pon = (adm, num) => p.evaluate(async ([adm, num]) => { isAdminUser = () => !!adm; _rpInit(); await _rpAgregarArticulo(cache.infoplusArticulos[0]); await _rpAgregarArticulo(cache.infoplusArticulos[1]); if (num) { _rpState.codprefactura = num; _rpState.estado = 'sincronizada'; } _rpRenderCart(); _rpRenderResumen(); }, [adm, num]);
    const ve = () => p.evaluate(() => [_rpState.items.length, _rpState.items.map((x) => Number(x.precio)).join('/'), _rpState.codprefactura || null]);
    for (const [q, adm, num] of [['dueño', 1, null], ['empleado', 0, null], ['guardada', 1, '122001']]) {
      await pon(adm, num); await w(250); const i = p.locator('#rxArticulos .pin').first(); await i.evaluate((e) => e.scrollIntoView({ block: 'center' })); await i.click(); await i.fill('600'); if (tac) await p.touchscreen.tap(3, 300); else await p.mouse.click(3, 300); await w(350);
      const r = await ve(); ok(`${W}: ${q}: cambiar el precio y tocar afuera deja la venta entera`, r[0] === 2 && r[1] === '600/450' && r[2] === num, r);
    }
    await pon(1, null); await w(200); const s = p.locator('#v-recepcion .bcrx-scan').first(); await s.evaluate((e) => e.scrollIntoView({ block: 'center' })); await s.click(); await w(600); await p.fill('.bcrx-ppk input', 'cargador 2'); await w(250); await p.locator('.bcrx-ppk-row .pk-nom').first().click(); await w(200); await p.locator('.bcrx-ppk .pk-nv[data-add="2"]').click(); await w(500);
    let r = await ve(); ok(`${W}: agregar con otro nivel de precio deja la venta entera`, r[0] === 3 && r[1] === '450/450/400', r);
    await pon(1, null); await p.evaluate(() => { const n = document.getElementById('rxNivel'); n.value = '2'; n.dispatchEvent(new Event('change', { bubbles: true })); }); await w(300); r = await ve(); ok(`${W}: cambiar el nivel de toda la venta`, r[0] === 2 && r[1] === '400/400', r);
    await pon(1, null); await p.evaluate(() => _rpDescPct(0, '5')); await w(200); r = await ve(); ok(`${W}: el descuento por línea`, r[0] === 2, r);
    ok(W + ': sin errores', !E.length, E); await c.close();
  }));
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
