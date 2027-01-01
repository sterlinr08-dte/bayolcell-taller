// 01-ene-2027 · «en prefactura permita prefacturar con existencia en 0 pero facturar no». Datos inventados; nada sale a Info Plus.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/prefactura-existencia-cero.cjs [carpeta-capturas]
const { chromium } = require('playwright'), fs = require('fs'), SH = process.argv[2] || '', TB = process.env.TABLER || '';
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch();
  await Promise.all([[390, 844], [1280, 860]].map(async ([W, H]) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SH ? 2 : 1 });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') });
      if (TB && /tabler/.test(u)) { const nom = u.split('?')[0].split('/').pop(), f = /css$/.test(nom) ? TB + '/t.css' : TB + '/fonts/' + nom; if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); } r.fulfill({ body: '' }); });
    const p = await ctx.newPage(), E = [], w = (n) => p.waitForTimeout(n), n = (t) => W + ': ' + t; p.on('pageerror', (e) => E.push(e.message.slice(0, 160)));
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`, { waitUntil: 'load', timeout: 40000 }); await w(1800);
    await p.evaluate(() => {
      sessionUser = { id: 'u1', nombre: 'Prueba', rol: 'caja', _tipo: 'tecnico' }; window.tienePermiso = tienePermiso = (x) => x === 'recepcion_ver';
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      window.LOG = []; window.TO = []; const ot = toast; window.toast = toast = (m, t) => { TO.push(String(m)); ot(m, t); }; window.toastError = toastError = (m) => TO.push('ERR ' + m);
      cache.infoplusArticulos = [
        { codigo: '30', descripcion: 'PANTALLA IPHONE 13 ORIGINAL', marca: 'APPLE', precio: 3900, niveles: { 1: 3900, 2: 3500 }, existencias: { 1: 0, 7: 5 } },
        { codigo: '31', descripcion: 'PANTALLA IPHONE 12', marca: 'APPLE', precio: 2900, niveles: { 1: 2900 }, existencias: { 1: 0 } },
        { codigo: '32', descripcion: 'PANTALLA IPHONE 11', marca: 'APPLE', precio: 1900, niveles: { 1: 1900 }, existencias: { 1: 2 } },
        { codigo: '40', descripcion: 'CELULAR IPHONE 13 128GB', marca: 'APPLE', precio: 30000, niveles: { 1: 30000 }, existencias: { 1: 0 } }];
      const inv = async (fn, o) => { const c = (o && o.body) || {}; LOG.push([fn, c]); if (fn === 'infoplus-existencia-art') return { data: { ok: true, existencias: cache.infoplusArticulos.find((a) => a.codigo === String(c.codarticulo)).existencias } };
        if (fn === 'infoplus-imei-almacen') return { data: { ok: true, serial: String(c.codarticulo) === '40' } }; if (fn === 'infoplus-prefactura-crear') return { data: { ok: true, status: 200, data: { codprefactura: 999001 } } }; return { data: null }; };
      supabaseClient.functions.invoke = inv; try { localStorage.removeItem('bc_rp_serial'); } catch (e) {} nav('recepcion');
    }); await w(1000); await p.evaluate(() => { if (!_rpState) _rpInit(); document.getElementById('rxAlmacen').value = '1'; });
    const fila = (c) => p.locator('.bcrx-ppk-row', { has: p.locator('.pk-cod', { hasText: new RegExp('^' + c + '$') }) }), cant = () => p.evaluate(() => _rpState.items.map((x) => x.cod + '×' + x.cant).join()), probs = () => p.evaluate(() => _rpProblemasFactura());
    const abre = async () => { await p.evaluate(() => document.querySelector('#v-recepcion .bcrx-scan').click()); await w(350); await p.locator('.bcrx-ppk input').first().fill('iphone'); await w(600); };
    await abre(); const f = await fila('30').innerText();
    ok(n('en 0 dice dónde hay y el botón lleva el precio, encendido'), /: 0 · 5 en otras/.test(f) && /3,900\.00/.test(f) && await fila('30').locator('.pk-add').isEnabled(), f);
    ok(n('en 0 en todas: «Sin stock» y se puede'), /Sin stock/i.test(await fila('31').innerText()) && await fila('31').locator('.pk-add').isEnabled());
    ok(n('celular en 0: sigue apagado'), await fila('40').locator('.pk-add').isDisabled());
    await fila('30').locator('.pk-nom').click(); await w(300); ok(n('detalle: nivel del cliente encendido'), await p.locator('.bcrx-ppk-det .pk-nv[data-add="1"]').isEnabled()); if (SH) await p.screenshot({ path: `${SH}/buscar-${W}.png` });
    await p.locator('.bcrx-ppk-det .pk-nv[data-add="1"]').click(); await w(900);
    ok(n('entra con aviso'), await cant() === '30×1' && (await p.evaluate(() => TO)).some((t) => t === 'Sin existencia: no se podrá facturar'), await p.evaluate(() => TO));
    const av = p.locator('#rxArticulos .bcpf-stk.cero'); ok(n('la línea lo dice'), /Sin existencia: no se podrá facturar/.test(await av.innerText())); ok(n('nada frena el guardado'), !(await probs()).length, await probs());
    await p.evaluate(() => _rpCant(0, 3)); ok(n('en 0 deja pedir 3'), await cant() === '30×3' && !(await probs()).length, await cant());
    await abre(); await fila('30').locator('.pk-add').click(); await w(500); ok(n('agregar otra vez suma'), await cant() === '30×4', await cant());
    if (SH) { await av.scrollIntoViewIfNeeded(); await w(3200); await p.screenshot({ path: `${SH}/linea-${W}.png` }); }
    await abre(); await fila('32').locator('.pk-add').click(); await w(600); await p.evaluate(() => _rpCant(1, 9)); ok(n('con 2 en existencia sigue sin pasar de 2'), await cant() === '30×4,32×2', await cant());
    await p.evaluate(() => { _rpState.items[1].cant = 5; }); ok(n('pedir 5 habiendo 2 sigue frenado'), (await probs()).length === 1, await probs()); await p.evaluate(() => { _rpState.items[1].cant = 2; });
    await p.evaluate(() => { _rpState.soloPrefactura = true; const v = document.getElementById('rxVendedor'); if (v) { v.add(new Option('Prueba', '1')); v.value = '1'; } _rpGuardar(false); }); await w(1500); if (SH) await p.screenshot({ path: `${SH}/guarda-${W}.png` });
    const env = await p.evaluate(() => LOG.filter((x) => x[0] === 'infoplus-prefactura-crear').map((x) => JSON.stringify(x[1]))); ok(n('Guardar la manda a Info Plus una vez, con el artículo en 0'), env.length === 1 && /"30"|:30\b/.test(env[0]), [env, await p.evaluate(() => TO.slice(-4))]);
    await p.evaluate(() => { _rpState.items = [{ cod: '40', desc: 'CELULAR', serial: true, imeis: [], cant: 0, precio: 1 }]; }); ok(n('celular sin IMEI sigue frenado'), /IMEI/.test((await probs()).join()));
    ok(n('sin desborde ni errores'), !E.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), E); await ctx.close();
  }));
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
