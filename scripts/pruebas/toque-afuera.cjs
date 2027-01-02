// 02-ene-2027 · Tocar «afuera» después de agregar un artículo no vacía la venta (Prefactura y Factura). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/toque-afuera.cjs [1 = ventanas y doble toque | 2 = precio, cliente, guardar e IMEI]
const { chromium } = require('playwright'), fs = require('fs'); const PARTE = process.argv[2] || ''; let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch();
  await Promise.all([[390, 750], [820, 1100], [1280, 720], [1366, 650], [1920, 950]].map(async ([W, H]) => {
    const tac = W < 1000, c = await b.newContext({ viewport: { width: W, height: H }, hasTouch: tac, isMobile: tac, serviceWorkers: 'block' }), p = await c.newPage(), E = [], n = (t) => `${W}: ${t}`, w = (m) => p.waitForTimeout(m); p.on('pageerror', (e) => E.push((e.stack || e.message).split('\n').slice(0, 3).join(' ').replace(/http\S+\//g, '').slice(0, 260)));
    await c.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => (/supabase-js/.test(r.request().url()) ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') }) : r.fulfill({ body: '' })));
    await p.addInitScript(() => { window.CLICS = []; window.addEventListener('click', (e) => { if (e.detail > 0) CLICS.push(e.timeStamp); }, true); });
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`); await w(3000);
    await p.evaluate(() => { sessionUser = { id: 'u1', nombre: 'Prueba', rol: 'admin', _tipo: 'usuario' }; window.puedeCajaFactura = () => true; isAdminUser = () => true; tienePermiso = () => true; document.body.classList.add('logged-in');
      document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none'; document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block';
      cache.infoplusArticulos = Array.from({ length: 30 }, (_, i) => ({ codigo: String(10 + i), descripcion: 'CARGADOR ' + i, precio: 450, niveles: { 1: 450 }, existencias: { 1: 9, 7: 9 } })); _ensureInfoplusArticulos = window._ensureInfoplusArticulos = async () => cache.infoplusArticulos;
      _rpEsSerial = window._rpEsSerial = async () => !!window.SERIE; supabaseClient.functions.invoke = async (f) => ({ data: f === 'infoplus-clientes' ? { ok: true, nivel: 2 } : { ok: false, error: 'Prueba' } }); });
    const toca = (x, y) => (tac ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)), medio = async (l) => { const q = await l.boundingBox(); return [q.x + q.width / 2, q.y + q.height / 2]; };
    const lineas = (v) => p.evaluate((v) => (v === 'recepcion' ? document.querySelectorAll('#rxArticulos .bcpf-it').length : document.querySelectorAll('#facturarContenido .fx-pr[data-p]').length), v);
    if (PARTE !== '2') for (const [v, abre, can] of [['recepcion', '#v-recepcion .bcrx-scan', '#v-recepcion .bcan'], ['facturar', '.fx-busca .bccf-campo', '#bccfCancelar']]) {
      await p.evaluate((v) => nav(v), v); await w(1100);
      const agrega = async (i) => { const l = p.locator(abre).first(); await l.evaluate((e) => e.scrollIntoView({ block: 'center' })); await w(100); await toca(...await medio(l)); await w(550); const a = p.locator('.bcrx-ppk .pk-add').nth(i || 0), q = await medio(a); await toca(...q); return q; };
      const tx = () => p.locator(can).innerText();
      await agrega(); await w(900); const q = await medio(p.locator(can)); ok(n(v + ': el artículo queda puesto'), await lineas(v) === 1, await lineas(v));
      await toca(...q); await w(300); ok(n(v + ': tocar Cancelar justo después de la ventana no borra'), await lineas(v) === 1 && await tx() === '¿Cancelar?', [await lineas(v), await tx()]);
      await w(400); await toca(...q); await w(300); ok(n(v + ': el segundo toque sí cancela'), await lineas(v) === 0 && await tx() === 'Deshacer', [await lineas(v), await tx()]);
      await w(550); await toca(...q); await w(400); ok(n(v + ': Deshacer devuelve el artículo'), await lineas(v) === 1, await lineas(v));
      if (!tac) { const l = p.locator(abre).first(); await l.evaluate((e) => e.scrollIntoView({ block: 'center' })); await w(100); await toca(...await medio(l)); await w(600); const k = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(), v = document.querySelector('.bcrx-ppk').getBoundingClientRect(); for (let y = r.top + 2; y < r.bottom - 2; y += 3) for (let x = r.left + 2; x < r.right - 2; x += 3) if (x < v.left - 2 || x > v.right + 2 || y < v.top - 2 || y > v.bottom + 2) return [x, y]; return null; }, can);
        if (k) { await p.mouse.dblclick(...k, { delay: 15 }); await w(300); ok(n(v + ': doble clic afuera cierra la ventana y no borra'), await lineas(v) === 1 && await p.evaluate(() => !document.querySelector('.bcrx-ppk')), await lineas(v)); } await w(700); await toca(3, 300); await w(100); }
      await toca(...q); await w(300); ok(n(v + ': sin ventana de por medio, cancela a la primera'), await lineas(v) === 0, await lineas(v));
      let malos = [], lentos = 0; for (let i = 0; i < 6; i++) { await w(120); const z = await p.evaluate((i) => { const e = document.querySelectorAll('.bcrx-ppk .pk-add')[i]; return !e; }, i); if (!z) await p.keyboard.press('Escape');
        const l = p.locator(abre).first(); await l.evaluate((e) => e.scrollIntoView({ block: 'center' })); await w(80); await toca(...await medio(l)); await w(500); const g = await p.evaluate((i) => { const e = document.querySelectorAll('.bcrx-ppk .pk-add')[i]; if (!e) return 0; const r = e.getBoundingClientRect(); return r.bottom < innerHeight - 4 ? [r.left + r.width / 2, r.top + r.height / 2] : 0; }, i);
        if (!g) { await p.keyboard.press('Escape'); continue; } if (tac) { await toca(...g); await w(90); await toca(...g); } else await p.mouse.dblclick(...g, { delay: 15 }); await w(500);
        const r = [await lineas(v), await p.evaluate(() => !!document.querySelector('.bcrx-ppk'))]; const entre = await p.evaluate(() => CLICS.slice(-1)[0] - CLICS.slice(-2)[0]); if (entre > 550) lentos++; else if (r[0] !== 1 || r[1]) malos.push([i, r, entre]);
        if (r[0]) { await p.keyboard.press('Escape'); await w(80); await p.evaluate((s) => document.querySelector(s).click(), can); if (await lineas(v)) await w(650), await p.evaluate((s) => document.querySelector(s).click(), can); await w(60); } }
      ok(n(v + ': un doble toque en el precio agrega una sola vez'), !malos.length, malos); if (lentos) console.log(n(v + ': ' + lentos + ' toques salieron muy separados y no cuentan'));
    }
    if (PARTE !== '1') {
    await p.evaluate(() => { window.SERIE = true; nav('recepcion'); }); await w(900);
    { const l = p.locator('#v-recepcion .bcrx-scan').first(); await l.evaluate((e) => e.scrollIntoView({ block: 'center' })); await toca(...await medio(l)); await w(550); await toca(...await medio(p.locator('.bcrx-ppk .pk-add').first())); await w(900);
      ok(n('equipo: sale la ventana del IMEI'), await p.evaluate(() => !!document.getElementById('bcpfImv'))); const q = await medio(p.locator('#v-recepcion .bcan')); await toca(4, 4); await w(600); await toca(...q); await w(300);
      ok(n('equipo: al cerrar el IMEI, el toque siguiente en Cancelar no borra'), await lineas('recepcion') === 1, await lineas('recepcion')); }
    // Cambiar el precio y tocar afuera (lo que le pasó al dueño): la venta sigue entera, también en una prefactura guardada y con un empleado.
    await p.evaluate(() => { window.SERIE = false; document.getElementById('bcpfImv')?.remove(); }); for (const [q, adm, num] of [['dueño', 1, null], ['empleado', 0, null], ['guardada', 1, '122001']]) {
      await p.evaluate(async ([adm, num]) => { isAdminUser = () => !!adm; _rpInit(); await _rpAgregarArticulo(cache.infoplusArticulos[0]); await _rpAgregarArticulo(cache.infoplusArticulos[1]); if (num) { _rpState.codprefactura = num; _rpState.estado = 'sincronizada'; _rpRenderCart(); _rpRenderResumen(); } }, [adm, num]); await w(250);
      const i = p.locator('#rxArticulos .pin').first(); await i.evaluate((e) => e.scrollIntoView({ block: 'center' })); await i.click(); await i.fill('600'); await toca(3, 300); await w(350);
      const r = await p.evaluate(() => [_rpState.items.length, Number(_rpState.items[0] && _rpState.items[0].precio), _rpState.codprefactura || null]); ok(n(q + ': cambiar el precio y tocar afuera no borra nada'), r[0] === 2 && r[1] === 600 && r[2] === num, r); }
    // Elegir cliente cierra su ventana: el toque siguiente en Cancelar pregunta; un doble toque en Cancelar no lo salta; repintar no borra la pregunta.
    await p.evaluate(async () => { isAdminUser = () => true; _rpInit(); await _rpAgregarArticulo(cache.infoplusArticulos[0]); cache.infoplusClientes = [{ codcliente: '900', nombre: 'CLIENTE DE PRUEBA' }]; _ensureInfoplusClientes = window._ensureInfoplusClientes = async () => cache.infoplusClientes; _rpBuscarCliente(); }); await w(400);
    await toca(...await medio(p.locator('#rpCliLista > div', { hasText: 'DE PRUEBA' }))); await w(900); const kc = await medio(p.locator('#v-recepcion .bcan')); await toca(...kc); await w(tac ? 40 : 60); await toca(...kc); await w(150);
    const gap = await p.evaluate(() => CLICS.slice(-1)[0] - CLICS.slice(-2)[0]); if (gap < 550) ok(n('después de elegir cliente, un doble toque en Cancelar solo pregunta'), await lineas('recepcion') === 1, await lineas('recepcion'));
    await p.evaluate(() => { _rpRenderCart(); _rpRenderResumen(); }); ok(n('la pregunta sigue aunque la pantalla se repinte'), gap >= 550 || await p.locator('#v-recepcion .bcan').innerText() === '¿Cancelar?', [await p.locator('#v-recepcion .bcan').innerText(), await p.evaluate(([x, y]) => document.elementFromPoint(x, y).outerHTML.slice(0, 120), kc)]);
    await w(4100); ok(n('sin respuesta, vuelve a «Cancelar»'), gap >= 550 || await p.locator('#v-recepcion .bcan').innerText() === 'Cancelar');
    // Mientras se guarda no entra otro artículo (se perdía al limpiar).
    const gd = await p.evaluate(async () => { _rpInit(); await _rpAgregarArticulo(cache.infoplusArticulos[0]); _rpGuardando = true; const r = await window._rpAgregarArticulo(cache.infoplusArticulos[1]); _rpGuardando = false; return [r, _rpState.items.length]; }); ok(n('mientras se guarda no entra otro artículo'), gd[0] === false && gd[1] === 1, gd);
    // Factura: el IMEI se cierra con su ventana y el toque siguiente en Cancelar pregunta.
    await p.evaluate(() => nav('facturar')); await w(900); const fv = await p.evaluate(() => { const v = document.getElementById('bccfImv'); if (!v) return 0; v.hidden = false; return 1; });
    if (fv) { await p.evaluate(() => document.querySelectorAll('#bccfCancelar').forEach((b) => b.hidden)); await p.evaluate(() => { const v = document.getElementById('bccfImv'); (v.querySelector('[data-cierra]') || v).click(); }); await w(300); ok(n('Factura: la ventana del IMEI cerrada avisa'), await p.evaluate(() => document.getElementById('bccfImv').hidden && bcMov.recien() === true), await p.evaluate(() => document.getElementById('bccfImv').outerHTML.slice(0, 200))); }
    }
    ok(n('sin errores'), !E.length, E); await c.close();
  }));
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
