// 27-dic-2026 · Factura usa la ventana «Buscar artículo» de Prefactura. taller.html real; datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/factura-buscador.cjs [carpeta-capturas]   (TABLER=carpeta de iconos)
const { chromium } = require('playwright'), fs = require('fs'), PUERTO = process.env.PUERTO || 8788, SH = process.argv[2] || '', TB = process.env.TABLER || '';
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const ARTS = [
  { codigo: '10', descripcion: 'CARGADOR 20W', marca: 'APPLE', niveles: { 1: 450, 2: 300, 3: 250 }, niveles_min: null, costo: 100, existencias: { 1: 40, 7: 9 } },
  { codigo: '20', descripcion: 'COVER NEGRO', marca: 'SAMSUNG', niveles: { 1: 500 }, niveles_min: null, existencias: { 7: 4 } },
  { codigo: '30', descripcion: 'PANTALLA IPHONE 13', marca: 'APPLE', referencia: 'ORIGINAL', niveles: { 1: 3900, 2: 3500 }, niveles_min: null, existencias: { 1: 6, 4: 2, 7: 0 } },
  { codigo: '40', descripcion: 'IPHONE 13 128GB', marca: 'APPLE', referencia: '128GB', niveles: { 1: 30000, 2: 29000 }, niveles_min: null, existencias: { 7: 1 } },
  { codigo: '1161', descripcion: 'DELIVERY', niveles: { 1: 100, 2: 50 }, niveles_min: null, existencias: {} }];
for (let i = 0; i < 70; i++) ARTS.push({ codigo: String(500 + i), descripcion: 'BATERIA MODELO ' + i, marca: 'SAMSUNG', niveles: { 1: 700 + i }, niveles_min: null, existencias: { 7: 3 } });
const IMEI = '350000000000777', PRE = { 122305: [['10', 'CARGADOR 20W', 480]] };
(async () => {
  const { aplicarCarro } = await import('../../supabase/functions/_shared/factura-carro.ts');
  const revisar = (b, admin) => { const regla = admin ? 'libre' : 'subir';
    const base = b.codprefactura ? PRE[b.codprefactura].map(([codarticulo, descripcion, precio]) => ({ codarticulo, descripcion, precio, cantidad: 1 })) : [], arts = new Map(ARTS.map((a) => [a.codigo, a]));
    const r = b.carro ? aplicarCarro(base, 1, b.carro, { regla, arts, directa: !!b.directa }) : { lineas: base, errores: [], registro: [], nivel: 1 }, total = r.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
    return { ok: true, regla, envio: 'general', listo: false, falta_pago: true, falta: [], errores: r.errores, avisos: [], sin_dato: [], faltan_imeis: [], revision: { estado: 'libre' }, imeis: b.imeis || [], resumen: { codprefactura: b.codprefactura || '', tienda: 'Navarrete', vendedor: '1', vendedor_nombre: 'YOSMEIRY PRUEBA', cliente: '1', nivel: r.nivel, subtotal: total, descuento: 0, total },
      lineas: r.lineas.map((l) => ({ codarticulo: String(l.codarticulo), descripcion: l.descripcion, cantidad: l.cantidad, precio: l.precio, niveles: (arts.get(String(l.codarticulo)) || {}).niveles })), pagos: b.pagos || [], cuentas: [], cajero: 'YOSMEIRY PRUEBA', caja: 'Caja Navarrete' }; };
  const b = await chromium.launch();
  const una = async (W, H, admin) => {
    const n = (t) => `${W}${admin ? ' admin' : ''}: ${t}`, ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: W < 900, deviceScaleFactor: SH ? 2 : 1 });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') });
      if (TB && /tabler/.test(u)) { const nom = u.split('?')[0].split('/').pop(), f = /css$/.test(nom) ? TB + '/t.css' : TB + '/fonts/' + nom; if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); } r.fulfill({ body: '' }); });
    const p = await ctx.newPage(), E = []; p.on('pageerror', (e) => E.push(e.message.slice(0, 160))); await p.exposeFunction('__revisar', revisar);
    await p.goto(`http://127.0.0.1:${PUERTO}/taller.html`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(2000);
    await p.evaluate(({ ARTS, admin, IMEI }) => { sessionUser = { id: 't1', nombre: 'Yosmeiry Prueba', rol: admin ? 'admin' : 'caja', _tipo: admin ? 'usuario' : 'tecnico' }; isAdminUser = () => admin; window.tienePermiso = tienePermiso = (x) => ['ventas_facturar', 'recepcion_ver'].includes(x);
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      window.LOG = []; window.BD = JSON.parse(JSON.stringify(ARTS)); window.toast = toast = () => {}; window.confirmar = confirmar = async () => true; const hoy = new Date().toLocaleDateString('en-CA');
      const f = { invoke: async (fn, o) => { const b = JSON.parse(JSON.stringify(o.body)); LOG.push([fn, b]);
        if (/pendientes/.test(fn)) return { data: { ok: true, tienda: 'Navarrete', prefacturas: [{ codprefactura: '122305', fecha: hoy, hora: '10:20', total: 480, cliente: '', vendedor: 'MARIA PRUEBA', articulo: 'CARGADOR', articulos: 1, revisar: '' }] } };
        if (/facturas-taller/.test(fn)) return { data: { ok: true, facturas: [] } };
        if (/imei-almacen/.test(fn)) return { data: b.imei === IMEI ? { ok: true, codigo: '40', descripcion: 'IPHONE 13' } : { ok: true, encontrado: false } };
        return { data: await __revisar(b, admin) }; } };
      Object.defineProperty(supabaseClient, 'functions', { value: f, configurable: true }); const de = supabaseClient.from.bind(supabaseClient);
      supabaseClient.from = (t) => { if (t !== 'infoplus_articulos') return de(t); let r = BD; const q = { select: () => q, eq: (_c, v) => { r = BD.filter((a) => a.codigo === String(v)); return q; }, ilike: () => q, order: () => q, range: (a, z) => Promise.resolve({ data: BD.slice(a, z + 1) }), limit: () => window.CAIDA ? Promise.reject(new Error('red')) : Promise.resolve({ data: r }), then: (a, z) => Promise.resolve({ data: r }).then(a, z) }; return q; };
      window.supabaseClient = supabaseClient; cache.infoplusArticulos = JSON.parse(JSON.stringify(ARTS)); applyAccessControls(); nav('facturar'); }, { ARTS, admin: !!admin, IMEI });
    await p.waitForTimeout(500);
    const w = (ms) => p.waitForTimeout(ms), V = '#v-facturar .bcrx-ppk', hay = () => p.locator(V).count(), abre = async () => { await p.click('#bccfArt'); await w(350); }, bus = async (t) => { await p.fill(V + ' input', t); await w(350); };
    const carro = () => p.locator('#bccfCuerpo input[data-p]').evaluateAll((l) => l.map((x) => Number(x.value.replace(/,/g, '')))), cuerpo = () => p.locator('#bccfCuerpo').innerText(), foto = (x) => SH && p.screenshot({ path: `${SH}/${W}${admin ? '-admin' : ''}-${x}.png` });
    const ult = () => p.evaluate(() => JSON.stringify(LOG.filter((x) => /preparar/.test(x[0])).pop()[1]));
    const fila = (t) => p.locator(V + ' .bcrx-ppk-row', { hasText: t }).first();
    // Abrir y medidas
    ok(n('cerrada al entrar'), !await hay()); await abre(); ok(n('tocar el campo la abre con el foco en su buscador'), await hay() === 1 && await p.evaluate(() => document.activeElement.matches('#v-facturar .bcrx-ppk input')));
    ok(n('«Mostrando 60 de…» y fichas'), /Mostrando 60 de 75/.test(await p.innerText(V)) && await p.locator(V + ' .bcrx-ppk-chip').count() === 6); await foto('1-abierta');
    const m = await p.evaluate(() => { const d = document.querySelector('#v-facturar .bcrx-ppk'), r = d.getBoundingClientRect(), t = [...d.querySelectorAll('button')].filter((x) => x.offsetParent), alto = (x) => { const q = x.getBoundingClientRect(); return q.height; };
      const ce = document.elementFromPoint(innerWidth / 2, innerHeight - 20), i = d.querySelector('input');
      return { chicos: t.filter((x) => alto(x) < 43.5 && !x.matches('.bcrx-ppk-x')).map((x) => x.className + alto(x)), x: alto(d.querySelector('.bcrx-ppk-x')), inp: alto(i), let: parseFloat(getComputedStyle(i).fontSize), dentro: r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1, tapa: !!(ce && ce.closest('.bcrx-ppk-slot, #v-facturar .bcrx-ppk-slot')), desb: d.querySelector('.bcrx-ppk-list').scrollWidth - d.querySelector('.bcrx-ppk-list').clientWidth }; });
    ok(n('botones de 44, campo de 48 con letra 16'), !m.chicos.length && m.inp >= 47.5 && m.let >= 16, m); ok(n('cabe entera y tapa la barra de cobrar'), m.dentro && m.tapa && m.desb <= 1, m);
    // Buscar y agregar
    await bus('aifon 13'); ok(n('entiende «aifon»'), /IPHONE 13/.test(await p.innerText(V)) && /Entendido/.test(await p.innerText(V))); await foto('2-busca');
    const f3 = fila('PANTALLA IPHONE'); ok(n('en 0: dice dónde hay y se deja agregar'), /Navarrete: 0 · 8 en otras/i.test(await f3.innerText()) && !await f3.locator('.pk-add').isDisabled(), await f3.innerText());
    await bus('cargador'); ok(n('precio del nivel de la venta'), /450\.00/.test(await fila('CARGADOR').locator('.pk-add').innerText())); await fila('CARGADOR').locator('.pk-add').click(); await w(800);
    ok(n('agregar: entra la línea y se cierra'), !await hay() && (await carro()).join() === '450', await carro()); if (W >= 1024) ok(n('PC: el foco vuelve al campo para seguir escaneando'), await p.evaluate(() => document.activeElement.id === 'bccfArt'));
    await abre(); await bus('cargador'); ok(n('marca ×1 y nada de «prefactura»'), /×1/.test(await fila('CARGADOR').innerText()) && !/prefactura/i.test(await p.locator(V).evaluate((e) => e.outerHTML))); await fila('CARGADOR').locator('.pk-nom').click(); await w(400); const det = await p.innerText(V + ' .bcrx-ppk-det'); ok(n('detalle: En factura ×1, precios y existencia'), /En factura ×1/.test(det) && /Navarrete/.test(det) && /300/.test(det), det); await foto('3-detalle');
    ok(n('detalle: solo se agrega con el nivel de la venta'), await p.locator(V + ' .pk-nv[data-add]').count() === 1 && await p.locator(V + ' .pk-nv-2').isDisabled()); ok(n('costo solo para el administrador'), /Costo/.test(det) === !!admin, det);
    await p.click(V + ' .pk-nv[data-add]'); await w(800); ok(n('otro igual suma cantidad'), (await carro()).length === 1 && /"cant(idad)?":2/.test(await ult()), await ult());
    // Precio nuevo en Info Plus después de abrir la pantalla
    await p.evaluate(() => { BD.find((a) => a.codigo === '20').niveles = { 1: 550 }; }); await abre(); await bus('cover'); await fila('COVER').locator('.pk-add').click(); await w(800); ok(n('se relee al agregar: entra con el precio de ahora'), (await carro()).join() === '450,550', await carro());
    await p.evaluate(() => { CAIDA = 1; }); await abre(); await bus('bateria modelo 5'); await p.keyboard.press('Enter'); await w(800); ok(n('si la lectura falla, entra con lo que se ve'), (await carro()).length === 3, await carro()); await p.evaluate(() => { CAIDA = 0; });
    // IMEI y códigos
    await abre(); await bus(IMEI); await w(500); ok(n('IMEI: sale su artículo'), /IPHONE 13 128GB/.test(await p.innerText(V))); ok(n('IMEI: pregunta por Navarrete'), await p.evaluate(() => LOG.filter((x) => /imei-almacen/.test(x[0])).pop()[1].codalmacen) === '7'); await p.locator(V + ' .pk-add').first().click(); await w(900);
    ok(n('IMEI: queda en la factura'), (await ult()).includes(IMEI)); const c0 = (await carro()).length;
    await abre(); await p.fill(V + ' input', '13'); await p.keyboard.press('Enter'); await w(600); ok(n('un código que no existe no mete otro artículo'), (await carro()).length === c0 && await hay() === 1); await p.fill(V + ' input', '30'); await p.keyboard.press('Enter'); await w(800); ok(n('código y Enter: agrega ese'), (await carro()).length === c0 + 1 && /PANTALLA IPHONE/i.test(await cuerpo()));
    // Lector sobre el campo, sin ventana
    await p.fill('#bccfArt', '20'); await p.press('#bccfArt', 'Enter'); await w(700); ok(n('el lector sigue entrando por el campo sin abrir nada'), !await hay() && (await carro()).length === c0 + 1);
    // Escribir una letra abre y no se pierde nada
    await p.evaluate(() => document.getElementById('bccfArt').focus()); await p.keyboard.type('cover'); await w(350); ok(n('al escribir letras se abre con lo escrito'), await hay() === 1 && await p.inputValue(V + ' input') === 'cover' && await p.inputValue('#bccfArt') === '', await p.evaluate(() => [...document.querySelectorAll('#v-facturar input[type=search],#bccfArt')].map((x) => x.value)));
    await p.keyboard.press('Escape'); await w(200); ok(n('Escape la cierra y no toca la factura'), !await hay() && (await carro()).length === c0 + 1);
    await abre(); await p.click(V + ' .bcrx-ppk-x'); await w(200); ok(n('✕ la cierra'), !await hay()); await abre(); ok(n('al volver a abrir empieza limpia'), await p.inputValue(V + ' input') === ''); await p.click(V + ' .bcrx-ppk-chip[data-chip="pantalla"]'); await w(300); ok(n('ficha filtra'), await p.locator(V + ' .bcrx-ppk-row').count() === 1); await p.keyboard.press('Escape');
    if (W >= 1024) { await p.keyboard.press('F2'); await w(300); ok(n('F2 la abre'), await hay() === 1); const k = await carro(); await p.keyboard.press('F10'); await p.keyboard.press('F9'); await w(300); ok(n('con la ventana abierta F9 y F10 no hacen nada'), (await carro()).join() === k.join() && await hay() === 1); await p.mouse.click(5, H - 5); await w(200); ok(n('tocar fuera la cierra'), !await hay()); }
    // Nivel y prefactura jalada
    if (admin) { await p.click('#v-facturar [data-niv="2"]'); await w(700); await abre(); await bus('pantalla'); ok(n('Por mayor: precio y azul'), /3,500\.00/.test(await fila('PANTALLA').innerText()) && await p.locator(V + ' .pk-n2.pk-add').count() === 1); await p.keyboard.press('Escape'); }
    await p.click('#bccfNueva'); await w(400); ok(n('factura limpia'), !(await carro()).length); await p.click('#bccfJalar'); await w(300); await p.click('.bccf-pe[data-p="122305"]'); await w(500); await p.locator('#bccfCuerpo [data-x]').first().click(); await w(700); await abre(); await bus('cargador');
    ok(n('quitado de la prefactura: muestra el precio que traía'), /480\.00/.test(await fila('CARGADOR').locator('.pk-add').innerText()), await fila('CARGADOR').innerText()); await fila('CARGADOR').locator('.pk-add').click(); await w(800); ok(n('y entra con ese'), (await carro()).join() === '480', await carro());
    await abre(); await p.click(V + ' .bcrx-ppk-cat'); await w(500); ok(n('Catálogo completo abre'), await p.locator('#modalBuscadorArt').count() === 1 && !await hay()); await p.evaluate(() => _artBuscElegir('20')); await w(700); ok(n('y agrega a la factura'), (await carro()).join() === '480,550' || (await carro()).join() === '480,500', await carro());
    // Prefactura sigue con la suya
    ok(n('la ventana de Prefactura no se mezcló'), await p.evaluate(() => document.querySelectorAll('#v-facturar .bcrx-ppk-slot').length === 1 && !document.querySelector('#v-recepcion .bcrx-ppk')));
    ok(n('sin errores'), !E.length, E); await ctx.close(); };
  await Promise.all([una(390, 844), una(1280, 800), una(1280, 800, true)]); await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
