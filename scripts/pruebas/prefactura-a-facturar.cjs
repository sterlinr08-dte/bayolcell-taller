// 23-dic-2026 · De Prefactura a Facturar y de vuelta, en taller.html real con servidor simulado. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/prefactura-a-facturar.cjs [carpeta-capturas]
const { chromium } = require('playwright'), fs = require('fs'), B = __dirname, SHOTS = process.argv[2] || '', PUERTO = process.env.PUERTO || 8788, TB = process.env.TABLER || '';
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => { const b = await chromium.launch();
  // Con capturas: pantalla de doble densidad (PC con escala de Windows, donde el dueño pidió ver la hoja al 75 %: 54 → 40 px).
  const MIN = 44;
  await Promise.all([[390, 844], [1280, 800], [1440, 900]].map(async ([W, H]) => { const min = SHOTS && W > 1024 ? 40 : MIN;
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SHOTS ? 2 : 1 });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') });
      if (TB && /tabler/.test(u)) { const nom = u.split('?')[0].split('/').pop(), f = /css$/.test(nom) ? TB + '/t.css' : TB + '/fonts/' + nom; if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); } r.fulfill({ body: '' }); });
    const p = await ctx.newPage(), E = [], n = (t) => `${W}: ${t}`, w = (ms) => p.waitForTimeout(ms); p.on('pageerror', (e) => E.push(e.message.slice(0, 160)));
    await p.goto(`http://127.0.0.1:${PUERTO}/taller.html?f=` + Date.now(), { waitUntil: 'load', timeout: 120000 }); await w(3500);
    await p.evaluate(async () => {
      sessionUser = { id: 't1', nombre: 'Yo Prueba', usuario: 'caja', rol: 'tecnico', _tipo: 'tecnico' }; isAdminUser = () => false; window.PUEDE = true;
      const tp = window.tienePermiso; window.tienePermiso = tienePermiso = (x) => x === 'recepcion_ver' ? true : x === 'ventas_facturar' ? window.PUEDE : tp ? tp(x) : false;
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; document.getElementById('appLoader').style.display = 'none';
      document.querySelectorAll('.view.active').forEach((x) => x.classList.remove('active')); document.getElementById('v-recepcion').classList.add('active');
      _rpInit(); const a = document.getElementById('rxAlmacen'); if (![...a.options].some((o) => o.value === '7')) a.add(new Option('Navarrete', '7')); a.value = '7';
      window.LOG = []; window.HAY = 5;
      const f = { invoke: async (fn, o) => { LOG.push([fn, o && o.body]); const c = o && o.body && o.body.codprefactura;
        if (/pendientes/.test(fn)) return { data: { ok: true, tienda: 'Navarrete', prefacturas: [] } };
        if (/enviar/.test(fn)) return { data: { ok: true, enviado: true, codfactura: 'CO00109999', ncf: 'R0200000001' } };
        if (/preparar/.test(fn)) { const pg = o.body.pagos, sd = !!window.FUERA, corto = HAY < 1 && !sd; return { data: { ok: true, listo: !!pg.length && !corto && !sd, sin_dato: sd ? [{ codarticulo: '3301', descripcion: 'PROTECTOR CRISTAL', cantidad: 2, confirmado: false }] : [], falta_pago: !pg.length, falta: sd ? ['existencia'] : [], errores: corto ? ['Sin existencia en Navarrete de Protector Cristal.'] : [], avisos: [], faltan_imeis: [], revision: { estado: 'libre' }, resumen: { codprefactura: c, tienda: 'Navarrete', vendedor: '1', vendedor_nombre: 'ANA PRUEBA', cliente: '1', nivel: 1, total: 700 }, pagos: pg, cuentas: [], lineas: [{ codarticulo: '3301', descripcion: 'PROTECTOR CRISTAL', cantidad: 2, precio: 350, corto: corto ? { hay: 0, otras: 7 } : null }], imeis: [] } }; }
        return { data: { ok: true } }; } };
      Object.defineProperty(supabaseClient, 'functions', { value: f, configurable: true }); window.supabaseClient = supabaseClient;
    });
    const poner = () => p.evaluate(() => { _rpState.items = [{ cod: '3301', desc: 'PROTECTOR CRISTAL', precio: 350, cant: 2, niveles: { 1: 350 } }]; _rpRenderCart(); _rpRenderResumen(); });
    // Guardar real de la capa (limpia la pantalla); solo se simula la respuesta de Info Plus.
    const guardar = async (num) => { await p.evaluate((num) => { _rpCrearPrefactura = window._rpCrearPrefactura = async () => { _rpState.codprefactura = num; _rpState.estado = 'sincronizada'; return true; }; window._rpProblemasFactura = _rpProblemasFactura = () => []; return _rpGuardar(false); }, num); await w(500); };
    const barra = () => p.evaluate(() => { const o = {}; document.querySelectorAll('#v-recepcion .bcpf-bar button').forEach((x) => { const r = x.getBoundingClientRect(); if (x.offsetParent) o[x.className.replace('bb ', '')] = [x.textContent.trim(), Math.round(r.width), Math.round(r.height), Math.round(r.right)]; }); return o; });
    await poner(); await guardar('122389'); let z = await barra(); ok(n('envío apagado: no ofrece Facturar'), !z.bfac && z.bg, z);
    await p.evaluate(() => { window.puedeCajaFactura = () => window.PUEDE; }); // como quedará con el envío encendido
    await poner(); z = await barra(); ok(n('nueva: Guardar, sin Facturar'), z.bg && !z.bfac, z);
    await guardar('122390'); z = await barra(); ok(n('guardada: el botón pasa a «Facturar 122390»'), z.bfac && z.bfac[0] === 'Facturar 122390' && !z.bg && !z.bgi, z); ok(n('mide 44 o más y no se sale'), z.bfac && z.bfac[1] >= min && z.bfac[2] >= min && z.bfac[3] <= W, z);
    if (SHOTS) { await w(3000); await p.screenshot({ path: `${SHOTS}/${W}-pf-guardada.png` }); }
    await p.click('#v-recepcion .bfac'); await w(400);
    ok(n('abre Facturar con esa prefactura cargada'), /122390/.test(await p.locator('#bccfSub').innerText()) && await p.locator('.fx-it').count() === 1 && await p.evaluate(() => LOG.some((x) => /preparar/.test(x[0]) && x[1].codprefactura === '122390')));
    await p.click('.bccf-seg button[data-f="efectivo"]'); await w(500); await p.fill('#bccfRecibido', '1000'); await p.click('#bccfFacturar'); await w(300);
    ok(n('facturada: sale el número'), /CO00109999/.test(await p.locator('.bccf-fin').innerText())); await p.evaluate(() => nav('recepcion')); await w(300); z = await barra();
    ok(n('de vuelta: ya no ofrece Facturar y vuelve Guardar'), !z.bfac && z.bg, z);
    await poner(); await guardar('122391'); await poner(); z = await barra(); ok(n('empezar otra: vuelve Guardar'), z.bg && !z.bfac, z);
    await p.evaluate(() => { cache.recepcionPrefacturas = [{ id: 'x', codprefactura: '122392', estado: 'sincronizada', codlocalidad: '7', codnivelprecio: 1, items: [{ cod: '3301', desc: 'PROTECTOR CRISTAL', precio: 350, cant: 2 }] }]; _rpAplicarCargaPref(cache.recepcionPrefacturas[0]); }); await w(200);
    z = await barra(); ok(n('una guardada abierta: Facturar junto a Guardar'), z['bfac junto'] && z.bg && !z.bgi && Object.values(z).every((x) => x[3] <= W && x[1] >= min && x[2] >= min), z); if (SHOTS) { await w(3000); await p.screenshot({ path: `${SHOTS}/${W}-pf-abierta.png` }); }
    await p.evaluate(() => { HAY = 0; }); await p.click('#v-recepcion .bfac'); await w(400); await p.click('.bccf-seg button[data-f="efectivo"]'); await w(500);
    ok(n('sin existencia: marca la línea y no factura'), /Sin existencia · 7 en otras/.test(await p.locator('.fx-it').innerText()) && await p.locator('#bccfFacturar').isDisabled()); ok(n('la barra de cobrar está a la vista'), await p.evaluate(() => { const r = document.getElementById('bccfFacturar').getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight; })); if (SHOTS) await p.screenshot({ path: `${SHOTS}/${W}-sin-existencia.png` });
    await p.evaluate(() => { FUERA = 1; abrirCajaFactura('122392'); }); await w(300); ok(n('existencia sin confirmar: lo pregunta y no factura'), /Tengo 2/.test(await p.locator('.bccf-rev[aria-label="Existencia sin confirmar"]').innerText()) && await p.locator('#bccfFacturar').isDisabled());
    ok(n('facturada: la prefactura abierta queda cerrada'), await p.evaluate(() => { document.dispatchEvent(new CustomEvent('caja:facturada', { detail: { codprefactura: '122392' } })); return _rpState.estado === 'facturada' && !document.querySelector('.bcpf-bar .bfin').hidden && cache.recepcionPrefacturas[0].estado === 'facturada'; }));
    await p.evaluate(() => nav('recepcion')); await w(300); z = await barra(); ok(n('al volver no ofrece facturarla otra vez'), !z['bfac junto'] && !z.bfac, z);
    await p.evaluate(() => { PUEDE = false; limpiarRecepcion(); _rpInit(); document.getElementById('rxAlmacen').value = '7'; }); await poner(); await guardar('122393'); z = await barra(); ok(n('sin permiso: no sale Facturar'), !z.bfac, z);
    await p.evaluate(() => { PUEDE = true; const a = document.getElementById('rxAlmacen'); if (![...a.options].some((o) => o.value === '1')) a.add(new Option('Santiago', '1')); a.value = '1'; }); await poner(); await guardar('122394'); z = await barra(); ok(n('otra tienda: no sale Facturar'), !z.bfac, z);
    ok(n('sin ancho de más ni errores'), await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth) && !E.length, E); await ctx.close();
  }));
  await b.close(); console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0); })();
