// 24-dic-2026 · Tres fallas de la pantalla Factura: cabecera montada en el celular, venta que se pierde a los 10 s y precio que baja al
// quitar y agregar. taller.html real; el precio lo decide la función del servidor de verdad (_shared/factura-carro.ts). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/factura-tres-fallas.cjs [carpeta-capturas]   (TABLER=carpeta de iconos)
const { chromium, webkit } = require('playwright'), fs = require('fs'), PUERTO = process.env.PUERTO || 8788, SH = process.argv[2] || '', TB = process.env.TABLER || '';
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const PRE = { 122383: [['10', 'CARGADOR 20W', 450], ['10', 'CARGADOR 20W', 350]], 122305: [['10', 'CARGADOR 20W', 450]], 122300: [['1161', 'DELIVERY', 200]] };
const ARTS = [{ codigo: '10', descripcion: 'CARGADOR 20W', niveles: { 1: 300, 2: 200 }, niveles_min: null, existencias: { 7: 9 } }, { codigo: '20', descripcion: 'COVER NEGRO', niveles: { 1: 500 }, niveles_min: null, existencias: { 7: 9 } }, { codigo: '1161', descripcion: 'DELIVERY', niveles: { 1: 100 }, existencias: {} }];
(async () => {
  const { aplicarCarro } = await import('../../supabase/functions/_shared/factura-carro.ts');
  const revisar = (b) => {
    const base = b.codprefactura ? PRE[b.codprefactura].map(([codarticulo, descripcion, precio]) => ({ codarticulo, descripcion, precio, cantidad: 1 })) : [], arts = new Map(ARTS.map((a) => [a.codigo, a]));
    const r = b.carro ? aplicarCarro(base, 1, b.carro, { regla: 'subir', arts, directa: !!b.directa }) : { lineas: base, errores: [], registro: [], nivel: 1 };
    const total = r.lineas.reduce((s, l) => s + l.precio * l.cantidad, 0), pg = b.pagos || [], suma = pg.reduce((s, x) => s + x.monto, 0), errores = r.errores.slice(); if (pg.length && Math.abs(suma - total) > 0.01) errores.push('No cuadra');
    return { ok: true, regla: 'subir', envio: 'general', listo: !!pg.length && !errores.length, falta_pago: !pg.length, falta: [], errores, avisos: [], sin_dato: [], faltan_imeis: [], revision: { estado: 'libre' }, imeis: [], resumen: { codprefactura: b.codprefactura || '', tienda: 'Navarrete', vendedor: '1', vendedor_nombre: 'YOSMEIRY PRUEBA', cliente: '1', nivel: r.nivel, subtotal: total, descuento: 0, total },
      lineas: r.lineas.map((l) => ({ codarticulo: String(l.codarticulo), descripcion: l.descripcion, cantidad: l.cantidad, precio: l.precio, niveles: (arts.get(String(l.codarticulo)) || {}).niveles })), pagos: pg, cuentas: [{ id: '1111', etiqueta: 'BHD ···1111' }], cajero: 'YOSMEIRY PRUEBA', caja: 'Caja Navarrete' };
  };
  const abrir = async (b, W, H, quieto) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SH ? 2 : 1, hasTouch: W < 600, reducedMotion: quieto ? 'reduce' : 'no-preference' });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') });
      if (TB && /tabler/.test(u)) { const nom = u.split('?')[0].split('/').pop(), f = /css$/.test(nom) ? TB + '/t.css' : TB + '/fonts/' + nom; if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); } r.fulfill({ body: '' }); });
    const p = await ctx.newPage(); p.E = []; p.on('pageerror', (e) => p.E.push(e.message.slice(0, 160))); await p.exposeFunction('__revisar', revisar);
    await p.goto(`http://127.0.0.1:${PUERTO}/taller.html`, { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(2000);
    await p.evaluate((ARTS) => { sessionUser = { id: 't1', nombre: 'Yosmeiry Prueba', rol: 'caja', _tipo: 'tecnico' }; isAdminUser = () => false; window.tienePermiso = tienePermiso = (x) => ['ventas_facturar', 'recepcion_ver'].includes(x);
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      window.LOG = []; window.T = []; window.CONF = []; window.toast = toast = (m, t) => T.push([m, t]); window.confirmar = confirmar = async (m) => { CONF.push(m); return window.DICE !== false; }; const hoy = new Date().toLocaleDateString('en-CA');
      const falla = (o) => ({ data: null, error: { context: { json: async () => o } } });
      const f = { invoke: async (fn, o) => { const b = JSON.parse(JSON.stringify(o.body)); LOG.push([fn, b]);
        if (/pendientes/.test(fn)) return { data: { ok: true, tienda: 'Navarrete', prefacturas: ['122383', '122305', '122300'].map((c) => ({ codprefactura: c, fecha: hoy, hora: '10:20', total: 450, cliente: '', vendedor: 'MARIA PRUEBA', articulo: 'CARGADOR', articulos: 1, revisar: '' })) } };
        if (/facturas-taller/.test(fn)) return { data: b.accion === 'resolver' ? { ok: true, existe: !!window.SALE, quedan: 0, resueltas: window.SALE ? [{ codprefactura: b.codprefactura, codfactura: 'CO00101777', ncf: 'R0200099999' }] : [] } : { ok: true, facturas: [] } };
        if (/enviar/.test(fn)) { const c = window.ENVIA || {}; if (c.ms) await new Promise((r) => setTimeout(r, c.ms)); if (c.r === 'ya') return falla({ ok: false, error: 'Ya se facturó o se está facturando.' }); if (c.r === 'pierde') return { data: null, error: {} }; if (c.r === 'ref' && !b.confirmar_referencia) return falla({ ok: false, confirmar: 'referencia', error: 'La referencia 4455 ya se usó en otra factura.' }); if (c.r === 'no') return falla({ ok: false, error: 'Info Plus no la aceptó. Avise al administrador.' }); return { data: { ok: true, enviado: true, codfactura: 'CO00109999', ncf: 'R0200000001' } }; }
        if (window.LENTO) await new Promise((r) => setTimeout(r, LENTO)); return { data: await __revisar(b) }; } };
      Object.defineProperty(supabaseClient, 'functions', { value: f, configurable: true }); const de = supabaseClient.from.bind(supabaseClient);
      supabaseClient.from = (t) => { if (t !== 'infoplus_articulos') return de(t); let r = ARTS; const q = { select: () => q, eq: (_c, v) => { r = ARTS.filter((a) => a.codigo === String(v)); return q; }, ilike: () => q, limit: () => Promise.resolve({ data: r }), then: (a, z) => Promise.resolve({ data: r }).then(a, z) }; return q; };
      window._findInfoplusArt = (c) => ARTS.find((a) => a.codigo === String(c)) || null; try { _findInfoplusArt = window._findInfoplusArt; } catch (_e) { } window.supabaseClient = supabaseClient; window.__bccfTope = 500; window.__bccfSeguir = 300; window.__bccfEsperas = [60, 60, 60, 60]; applyAccessControls(); nav('facturar'); }, ARTS);
    await p.waitForTimeout(500); return p;
  };
  const w = (p, ms) => p.waitForTimeout(ms), art = async (p, c) => { await p.fill('#bccfArt', c); await p.press('#bccfArt', 'Enter'); await w(p, 700); };
  const jala = async (p, c) => { await p.click('#bccfJalar'); await w(p, 250); await p.click(`.bccf-pe[data-p="${c}"]`); await w(p, 450); };
  const quita = async (p, i) => { await p.locator('#bccfCuerpo [data-x]').nth(i).click(); await w(p, 750); };
  const precios = (p) => p.locator('#bccfCuerpo input[data-p]').evaluateAll((l) => l.map((x) => Number(x.value.replace(/,/g, '')))), cuerpo = (p) => p.locator('#bccfCuerpo').innerText();
  const pone = async (p, i, v) => { const c = p.locator('#bccfCuerpo input[data-p]').nth(i); await c.fill(String(v)); await c.press('Enter'); await w(p, 750); };

  // ---- 1. Cabecera ----
  const cabecera = async (mot, nom) => { const b = await mot.launch(); await Promise.all([[360, 740], [390, 844], [430, 932], [500, 900], [640, 900], [1280, 800]].map(async ([W, H]) => {
    const p = await abrir(b, W, H), n = (t) => `${nom} ${W}: ${t}`;
    for (const k of ['', '122305']) { if (k) await jala(p, k);
      const m = await p.evaluate(() => { const r = ['bccfJalar', 'bccfVerH', 'bccfNueva'].map((i) => { const e = document.getElementById(i), q = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const c = g.getBoundingClientRect(); return { i, x: q.left, d: q.right, y: q.top, b: q.bottom, alto: q.height, cx: c.left, cd: c.right }; }); const h = document.querySelector('.fx-dh').getBoundingClientRect();
        return { r, ancho: document.documentElement.scrollWidth <= innerWidth, h: [h.left, h.right] }; });
      const pisa = m.r.some((a, i) => m.r.some((c, k2) => k2 > i && a.x < c.d - .5 && c.x < a.d - .5 && a.y < c.b - .5 && c.y < a.b - .5)), sale = m.r.some((a) => a.cx < a.x - .5 || a.cd > a.d + .5 || a.x < m.h[0] - .5 || a.d > m.h[1] + .5);
      ok(n((k ? 'con prefactura' : 'sin prefactura') + ': botones sin montarse, con su texto dentro y de 44'), !pisa && !sale && m.ancho && m.r.every((a) => a.alto >= 44), m);
      if (W < 600) ok(n((k ? 'con prefactura' : 'sin prefactura') + ': los tres en una fila'), new Set(m.r.map((a) => Math.round(a.y))).size === 1, m.r);
      if (SH && nom === 'chromium') await p.screenshot({ path: `${SH}/${W}-cabecera${k ? '-pref' : ''}.png` }); }
    ok(n('sin errores'), !p.E.length, p.E); await p.context().close(); })); await b.close(); };

  // ---- 3. Precio que traía ----
  const precio = async (b) => { const p = await abrir(b, 390, 844);
    await jala(p, '122305'); await quita(p, 0); await art(p, '10'); ok('precio: quitar y agregar vuelve con el que traía', (await precios(p)).join() === '450' && !/no puede bajar/.test(await cuerpo(p)), await precios(p));
    await pone(p, 0, 300); ok('precio: no deja bajarlo a la lista', (await precios(p)).join() === '450' && await p.evaluate(() => /Mín\. RD\$ 450\.00/.test((document.querySelector('.fx-it .bcm-dice') || {}).textContent || '')), [await precios(p), await p.evaluate(() => T)]);
    await art(p, '10'); await pone(p, 0, 600); ok('precio: sí deja subirlo', (await precios(p)).join() === '600' && !/no puede bajar/.test(await cuerpo(p)), await precios(p));
    await p.click('#bccfNueva'); await w(p, 300); await jala(p, '122383'); await quita(p, 0); await art(p, '10'); let v = await precios(p); ok('dos precios: vuelve la línea quitada, no se suma a la barata', v.sort().join() === '350,450', v);
    await quita(p, 0); await quita(p, 0); await art(p, '10'); await art(p, '10'); v = await precios(p); ok('dos precios: quitadas las dos, vuelven las dos', v.sort().join() === '350,450', v);
    await art(p, '10'); ok('dos precios: uno más sigue sin error', !/no puede bajar/.test(await cuerpo(p)), await cuerpo(p));
    await p.click('#bccfNueva'); await w(p, 300); await jala(p, '122300'); await quita(p, 0); await p.click('#v-facturar [data-rap="1161"]'); await w(p, 700); ok('delivery quitado vuelve a su precio', (await precios(p)).join() === '200', await precios(p)); await p.click('#v-facturar [data-rap="1161"]'); await w(p, 400); ok('y el mismo botón lo quita', !(await precios(p)).length, await precios(p));
    ok('precio: sin errores', !p.E.length, p.E); await p.context().close(); };

  // ---- 2. Venta que vuelve ----
  const venta = async (p, forma) => { await p.evaluate(() => { T.length = 0; CONF.length = 0; }); await art(p, '20'); await p.fill('input[data-c="nombre"]', 'Ana Prueba'); await w(p, 1000); await p.click(`.bccf-seg button[data-f="${forma}"]`); await w(p, 600);
    if (forma === 'efectivo') { await p.fill('#bccfRecibido', '1000'); await w(p, 100); } else { await p.click('.bccf-bancos button'); await w(p, 500); await p.fill('input[data-k="referencia"]', '4455'); await w(p, 1100); await p.click('.bccf-conf'); await w(p, 600); } };
  const envios = (p) => p.evaluate(() => LOG.filter((x) => /enviar/.test(x[0])).map((x) => x[1]));
  const vuelve = async (b, W, H) => { const p = await abrir(b, W, H), n = (t) => `vuelve ${W}: ${t}`, caja = p.locator('#bccfVuelven');
    await p.evaluate(() => { ENVIA = { ms: 1100, r: 'no' }; }); await venta(p, 'efectivo'); await p.click('#bccfCobrar'); await w(p, 750);
    ok(n('a los 10 s la hoja queda libre'), /Sin artículos/.test(await cuerpo(p))); await art(p, '10'); await w(p, 700);
    ok(n('rechazada: sale arriba con su motivo'), await caja.count() === 1 && /RD\$ 500\.00/.test(await caja.innerText()) && /no la aceptó/.test(await caja.innerText()), await caja.count() ? await caja.innerText() : 'no hay');
    if (!await caja.count()) { await p.context().close(); return; }
    ok(n('no tapa la que ya empezó'), (await precios(p)).join() === '300'); if (SH) await p.screenshot({ path: `${SH}/${W}-vuelve.png` });
    const m = await p.evaluate(() => { const l = [...document.querySelectorAll('#bccfVuelven button')].map((x) => x.getBoundingClientRect()); return { l: l.map((r) => [r.width, r.height]), ancho: document.documentElement.scrollWidth <= innerWidth }; }); ok(n('botones de 44 y sin ancho de más'), m.ancho && m.l.every((r) => r[0] >= 44 && r[1] >= 44), m);
    await caja.locator('[data-vu]').first().click(); await w(p, 700);
    ok(n('vuelve con artículo, cliente y pago'), (await precios(p)).join() === '500' && await p.inputValue('input[data-c="nombre"]') === 'Ana Prueba' && await p.inputValue('#bccfRecibido') === '1000.00', await cuerpo(p));
    ok(n('la otra queda guardada en su lugar, sin preguntar'), /RD\$ 300\.00/.test(await caja.innerText()) && await p.evaluate(() => !CONF.length), await caja.innerText());
    await p.evaluate(() => { ENVIA = {}; }); await p.click('#bccfCobrar'); await w(p, 400); let e = await envios(p);
    ok(n('se cobra con la misma clave'), e.length === 2 && e[0].directa.clave === e[1].directa.clave && e[1].directa.nombre === 'Ana Prueba' && await p.locator('.bccf-fin').count() === 1, e.map((x) => x.directa));
    await caja.locator('[data-vu]').first().click(); await w(p, 700); ok(n('y se retoma la que quedó'), (await precios(p)).join() === '300' && await caja.innerText() === '', await precios(p));
    // La referencia repetida se contesta con la venta delante.
    await p.click('#bccfNueva'); await w(p, 300); await p.evaluate(() => { ENVIA = { ms: 900, r: 'ref' }; LOG.length = 0; }); await venta(p, 'transferencia'); await p.click('#bccfCobrar'); await w(p, 1300);
    ok(n('referencia repetida: espera arriba, sin preguntar encima'), /referencia 4455/.test(await caja.innerText()) && await p.evaluate(() => !CONF.length), await caja.innerText());
    await p.evaluate(() => { ENVIA = { r: 'ref' }; }); await caja.locator('[data-vu]').first().click(); await w(p, 700); ok(n('referencia: vuelve con banco, referencia y confirmado'), await p.inputValue('input[data-k="referencia"]') === '4455' && await p.locator('.bccf-bancos [aria-pressed="true"]').count() === 1 && await p.locator('.bccf-conf[aria-checked="true"]').count() === 1);
    await p.click('#bccfCobrar'); await w(p, 600); e = await envios(p); ok(n('referencia: pregunta y cobra con la misma clave'), e.length === 3 && new Set(e.map((x) => x.directa.clave)).size === 1 && e[2].confirmar_referencia === true && await p.locator('.bccf-fin').count() === 1, e.length);
    // Se perdió la conexión y el servidor nunca la recibió.
    await p.click('.bccf-fin .bccf-pri'); await w(p, 300); await p.evaluate(() => { ENVIA = { ms: 600, r: 'pierde' }; }); await venta(p, 'efectivo'); await p.click('#bccfCobrar'); await w(p, 1500); ok(n('sin conexión: también vuelve'), await caja.locator('[data-vu]').count() === 1, await caja.innerText());
    // Descartar pregunta; cambiar de una a otra con el servidor lento no mezcla.
    await p.evaluate(() => { DICE = false; CONF.length = 0; }); await caja.locator('[data-vx]').click(); await w(p, 150); ok(n('descartar pregunta y «no» la deja'), await caja.locator('[data-vu]').count() === 1 && await p.evaluate(() => CONF.length === 1));
    await p.evaluate(() => { DICE = true; LENTO = 500; }); await p.fill('#bccfArt', '10'); await p.press('#bccfArt', 'Enter'); await w(p, 100); await caja.locator('[data-vu]').first().click(); await w(p, 100); await caja.locator('[data-vu]').first().click(); await w(p, 100); await caja.locator('[data-vu]').first().click(); await w(p, 1600);
    ok(n('ir y venir con el servidor lento no mezcla las ventas'), (await precios(p)).join() === '500' && /RD\$ 300\.00/.test(await caja.innerText()) && await p.isEnabled('#bccfCobrar'), [await precios(p), await caja.innerText()]);
    await p.evaluate(() => { LENTO = 0; }); await caja.locator('[data-vx]').click(); await w(p, 200); ok(n('descartar la quita'), await caja.innerText() === '');
    // Apagado o rechazada con la venta delante: todo igual que antes.
    await p.evaluate(() => { ENVIA = { r: 'no' }; }); await p.click('#bccfCobrar'); await w(p, 300); ok(n('rechazada con la venta delante: sigue ahí y no se duplica'), (await precios(p)).join() === '500' && await caja.innerText() === '' && await p.isEnabled('#bccfCobrar'));
    // Reabierta, pero su primer envío había llegado tarde: el servidor la frena y la pantalla encuentra la factura.
    await p.evaluate(() => { ENVIA = { r: 'ya' }; SALE = 1; }); await p.click('#bccfCobrar'); await w(p, 500); ok(n('reintento de una que sí llegó: muestra su factura, no deja cobrar otra'), await p.locator('.bccf-fin').count() === 1 && /CO00101777/.test(await cuerpo(p)), await cuerpo(p));
    ok(n('sin errores'), !p.E.length, p.E); await p.context().close(); };
  // ---- 30-dic-2026 · Movimientos (bc-movimientos.js): el botón tocado, lo que falta y la fila cobrada ----
  const mueve = async (b, W, H, quieto) => { const p = await abrir(b, W, H, quieto), n = (t) => `movimientos ${W}${quieto ? ' sin movimiento' : ''}: ${t}`, num = () => p.locator('#bccfNum').innerText(), foto = async (k) => { if (SH) await p.screenshot({ path: `${SH}/mov-${W}${quieto ? 'q' : ''}-${k}.png` }); };
    await p.evaluate((q) => { if (!q) document.documentElement.classList.remove('bc-ligero'); __bccfTope = 5000; __bccfSeguir = 4000; }, quieto); await jala(p, '122305');
    await pone(p, 0, 300); const m = await p.evaluate(() => { const i = document.querySelector('.fx-it input[data-p]'), d = i.closest('.fx-it').querySelector('.bcm-dice'); return { v: i.value, t: d && d.textContent, c: getComputedStyle(i).borderTopColor, cerca: d && Math.round(d.getBoundingClientRect().top - i.getBoundingClientRect().bottom), av: T.length, cuantos: document.querySelectorAll('.bcm-dice').length, fila: Math.abs(i.getBoundingClientRect().top - i.closest('.fx-it').querySelector('[data-m]').getBoundingClientRect().top) < 6, ancho: i.scrollWidth <= i.clientWidth + 1 }; });
    ok(n('precio bajo: lo dice junto al precio, en rojo y una sola vez'), m.v === '450.00' && /^Mín\. RD\$ 450\.00$/.test(m.t) && m.c === 'rgb(220, 38, 38)' && m.cerca >= 0 && m.cerca < 30 && !m.av && m.cuantos === 1 && m.fila && m.ancho, m); await foto('1-precio');
    await w(p, 3600); ok(n('se quita solo a los 4 segundos'), await p.locator('.bcm-dice').count() === 0);
    await p.evaluate(() => { isAdminUser = () => true; }); await pone(p, 0, 460); await p.fill('#bccfDesc', '9000'); await p.press('#bccfDesc', 'Enter'); await w(p, 800);
    const ds = await p.evaluate(() => { const d = document.querySelector('#bccfTotales .bcm-dice'), i = document.getElementById('bccfDesc').getBoundingClientRect(), r = d && d.getBoundingClientRect(); return { t: d && d.textContent, cerca: r && Math.round(r.top - i.bottom), der: r && Math.round(r.right - i.right) }; }); ok(n('descuento de más: lo dice debajo'), ds.t === 'Es mayor que la venta' && ds.cerca >= -2 && ds.cerca < 24 && Math.abs(ds.der) < 4, ds); await p.locator('#bccfTotales').scrollIntoViewIfNeeded(); await foto('1b-descuento');
    await p.evaluate(() => { isAdminUser = () => false; }); await p.fill('#bccfDesc', ''); await p.press('#bccfDesc', 'Enter'); await w(p, 700); await pone(p, 0, 300);
    await p.locator('.fx-it input[data-p]').fill('500'); ok(n('al escribir se quita'), await p.locator('.bcm-dice').count() === 0); await p.locator('.fx-it input[data-p]').press('Enter'); await w(p, 750);
    await p.click('.bccf-seg button[data-f="efectivo"]'); await w(p, 700); await p.click('.bccf-bill button'); await w(p, 700); await p.evaluate(() => { ENVIA = { ms: 900 }; });
    await p.click('#bccfCobrar'); await w(p, 250); const t = await p.evaluate(() => ['bccfCobrar', 'bccfFacturar'].map((i) => { const e = document.getElementById(i); return [e.innerText.trim(), e.disabled, e.scrollWidth <= e.clientWidth + 1]; })); ok(n('«Enviando» sale en el botón que se tocó, y ninguno se puede tocar otra vez'), /^Enviando/.test(t[0][0]) && /imprimir/.test(t[1][0]) && t.every((x) => x[1] && x[2]), t); await foto('2-enviando');
    await w(p, 1100); ok(n('termina con el visto'), await p.locator('.bccf-visto').count() === 1); await p.click('#bccfOtra'); await w(p, 200);
    // El servidor simulado la sigue devolviendo: la pantalla ya la saca.
    await p.click('#bccfJalar'); await w(p, 200);
    if (!(await p.evaluate(() => bcMov.mueve()))) ok(n('la cobrada ya no está'), await p.locator('.bccf-pe').count() === 2 && await num() === '2', await num());
    else { const f = p.locator('.bccf-pe.bcm-ido'); ok(n('la cobrada se marca, en su sitio y sin poderse tocar'), await p.locator('.bccf-pe').count() === 3 && await f.count() === 1 && await f.isDisabled() && await f.getAttribute('data-p') === '122305' && await num() === '3', await num()); await foto('3-fila');
      await w(p, 1300); ok(n('sale y baja el número'), await p.locator('.bccf-pe').count() === 2 && await f.count() === 0 && await num() === '2' && await p.locator('#bccfCuantas').innerText() === '2', await num()); }
    await foto('4-lista'); await p.locator('.fx-velo:not([hidden]) [data-cierra]').first().click(); await p.click('#bccfJalar'); await w(p, 200); ok(n('no se repite al abrir otra vez'), await p.locator('.bcm-ido').count() === 0 && await p.locator('.bccf-pe').count() === 2);
    await p.click('.bccf-pe[data-p="122383"]'); await w(p, 500); ok(n('las demás se abren normal'), (await precios(p)).join() === '450,350', await precios(p)); await p.click('.bccf-seg button[data-f="efectivo"]'); await w(p, 700); await p.click('.bccf-bill button'); await w(p, 700); await p.evaluate(() => { ENVIA = { r: 'pierde' }; __bccfEsperas = [900, 900, 900, 900]; }); await p.click('#bccfCobrar'); await w(p, 300); ok(n('«Comprobando» también en el botón tocado'), /^Comprobando/.test(await p.locator('#bccfCobrar').innerText()) && !/Comprobando/.test(await p.locator('#bccfFacturar').innerText())); ok(n('sin errores'), !p.E.length, p.E); await p.context().close(); };
  await Promise.all([process.env.MOV ? 0 : cabecera(chromium, 'chromium'), process.env.SOLO || process.env.MOV ? 0 : cabecera(webkit, 'webkit').catch((e) => /Executable/.test(e.message) ? console.log('(sin webkit aquí)') : ok('webkit', false, e.message)),
    (async () => { const b = await chromium.launch(); await Promise.all([...(process.env.MOV ? [] : [precio(b), vuelve(b, 390, 844), vuelve(b, 1280, 800)]), mueve(b, 390, 844), mueve(b, 1280, 800), mueve(b, 390, 844, true)].map((x) => x.catch((e) => ok('prueba cortada', false, e.message.slice(0, 300))))); await b.close(); })()]);
  console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
})();
