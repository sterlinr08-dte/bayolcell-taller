// 01-ene-2027 · Prefactura: «Guardar» y «Guardar e imprimir» con letrero, sin impresoras sueltas; y se conserva el vendedor. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/prefactura-dos-botones.cjs [carpeta-capturas]
const { chromium } = require('playwright'), fs = require('fs'), SH = process.argv[2] || '', TB = process.env.TABLER || '';
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch();
  await Promise.all([[360, 740], [390, 844], [1280, 860]].map(async ([W, H]) => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SH && W < 1000 ? 2 : 1 });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') });
      if (TB && /tabler/.test(u)) { const nom = u.split('?')[0].split('/').pop(), f = /css$/.test(nom) ? TB + '/t.css' : TB + '/fonts/' + nom; if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); } r.fulfill({ body: '' }); });
    const p = await ctx.newPage(), E = [], w = (n) => p.waitForTimeout(n), n = (t) => W + ': ' + t; p.on('pageerror', (e) => E.push(e.message.slice(0, 160)));
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`, { waitUntil: 'load', timeout: 40000 }); await w(1800);
    await p.evaluate(() => {
      sessionUser = { id: 'u1', nombre: 'Prueba', rol: 'admin', _tipo: 'usuario' }; window.puedeCajaFactura = () => !!window.PUEDE; window.LOG = [];
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      cache.tecnicos = [{ id: 't9', nombre: 'ROSA PRUEBA', infoplus_codempleado: '9001', activo: true }]; cache.infoplusArticulos = [{ codigo: '10', descripcion: 'CARGADOR 20W', precio: 200, niveles: { 1: 200 }, existencias: { 7: 9 } }];
      supabaseClient.functions.invoke = async () => ({ data: null }); window._rpImprimir = _rpImprimir = async () => { LOG.push('imprime'); }; window._rpGuardar = _rpGuardar = async (i) => { LOG.push('guarda' + (i ? '+imprime' : '') + ':' + _codVendedorPrefactura(document.getElementById('rxVendedor').value)); };
      window.PREF = (o) => Object.assign({ id: 'x1', codprefactura: 900001, estado: 'sincronizada', infoplus_codcliente: '1', nombre_visible: 'CLIENTE PRUEBA', codlocalidad: 7, codempleado: 9001, items: [{ cod: '10', desc: 'CARGADOR 20W', precio: 200, cant: 1, niveles: { 1: 200 } }] }, o);
      nav('recepcion'); _rpInit(); });
    await w(900);
    const barra = () => p.evaluate(() => [...document.querySelectorAll('#v-recepcion .bcpf-bar .bb')].filter((x) => x.offsetWidth).map((x) => { const r = x.getBoundingClientRect(), i = x.querySelector('span:not(.bcm-b)'); return { c: x.classList[1], t: x.innerText.trim(), w: r.width, h: r.height, d: r.right, y: Math.round(r.top), corta: x.scrollWidth > x.clientWidth + 1 }; })), txt = (z) => z.map((x) => x.t).join('|'), bien = (z) => z.every((x) => x.h >= 44 && x.w >= 44 && x.d <= W && !x.corta);
    const toca = (c) => p.evaluate((c) => { LOG.length = 0; document.querySelector('#v-recepcion .bcpf-bar ' + c).click(); }, c).then(() => w(200)).then(() => p.evaluate(() => LOG.join())), carga = async (o) => { await p.evaluate((o) => { if (document.activeElement) document.activeElement.blur(); _rpPendingLoad = { pref: PREF(o) }; _rpInit(); }, o); await w(900); }, foto = async (t) => { if (SH) { await w(3200); await p.screenshot({ path: `${SH}/bt-${W}-${t}.png` }); } };
    await p.evaluate(() => { _rpState.items = PREF().items; _rpRenderCart(); _rpRenderResumen(); }); await w(300); let z = await barra();
    ok(n('nueva: Cancelar, Guardar y Guardar e imprimir, con letrero'), txt(z).split('|').sort().join() === 'Cancelar,Guardar,Guardar e imprimir', txt(z)); ok(n('caben y miden 44 o más'), bien(z), z); if (W < 1000) ok(n('los tres en una fila'), new Set(z.map((x) => x.y)).size === 1, z); await foto('nueva');
    ok(n('Guardar guarda'), /^guarda:/.test(await toca('.bg'))); ok(n('Guardar e imprimir hace las dos'), /^guarda\+imprime:/.test(await toca('.bgi')));
    await carga(); z = await barra(); ok(n('abierta: los mismos tres, sin impresoras sueltas'), txt(z).split('|').sort().join() === 'Cancelar,Guardar,Guardar e imprimir' && bien(z), z); await foto('abierta');
    ok(n('conserva el vendedor'), await p.evaluate(() => { const s = document.getElementById('rxVendedor'); return s.value === '9001' && s.selectedOptions[0].textContent === 'ROSA PRUEBA'; })); ok(n('no dice «Sin vendedor»'), !/Sin vendedor/.test(await p.evaluate(() => document.getElementById('v-recepcion').innerText)));
    ok(n('sin cambios: solo imprime'), await toca('.bgi') === 'imprime', await p.evaluate(() => LOG)); ok(n('Guardar va con su vendedor, no con el 6'), await toca('.bg') === 'guarda:9001', await p.evaluate(() => LOG));
    await p.fill('#c_nombre', 'OTRO NOMBRE').catch(() => p.evaluate(() => { document.getElementById('c_nombre').value = 'OTRO NOMBRE'; })); ok(n('con un cambio: guarda e imprime'), await toca('.bgi') === 'guarda+imprime:9001', await p.evaluate(() => LOG));
    await carga(); await p.evaluate(() => _rpCant(0, 2)); ok(n('cambiar cantidad también guarda'), await toca('.bgi') === 'guarda+imprime:9001', await p.evaluate(() => LOG));
    await carga(); await p.evaluate(() => { window.__bcpfDeshacer = 60000; document.querySelector('#v-recepcion .bcan').click(); }); await w(700); ok(n('al cancelar, la siguiente no hereda el vendedor'), await p.evaluate(() => document.getElementById('rxVendedor').value) === '6'); await p.evaluate(() => document.querySelector('#v-recepcion .bcan').click()); await w(500); ok(n('Deshacer repone el vendedor'), await p.evaluate(() => document.getElementById('rxVendedor').value) === '9001');
    await carga({ codempleado: 777777 }); ok(n('código sin ficha: «Vendedor 777777»'), await p.evaluate(() => document.getElementById('rxVendedor').selectedOptions[0].textContent) === 'Vendedor 777777');
    await p.evaluate(() => { PUEDE = true; }); await carga(); z = await barra(); ok(n('Navarrete con permiso: además Facturar'), txt(z).split('|').sort().join() === 'Cancelar,Facturar,Guardar,Guardar e imprimir' && bien(z), z); await foto('facturar');
    await carga({ estado: 'facturada' }); z = await barra(); ok(n('facturada: solo «Imprimir»'), txt(z) === 'Imprimir' && bien(z), z); ok(n('y solo imprime'), await toca('.bgi') === 'imprime'); await foto('facturada');
    await carga(); await p.evaluate(() => { document.querySelector('#v-recepcion .bcpf-bar .bgi').click(); LOG.length = 0; document.dispatchEvent(new CustomEvent('prefactura:guardar', { detail: { paso: 'va' } })); }); await w(300); z = await barra(); ok(n('guardando: nada se sale'), z.every((x) => x.d <= W), z); await p.evaluate(() => document.dispatchEvent(new CustomEvent('prefactura:guardar', { detail: { paso: 'fin' } }))); await w(300); ok(n('después vuelve el letrero'), /Guardar e imprimir/.test(txt(await barra())));
    ok(n('sin errores ni desborde'), !E.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), E); await ctx.close();
  }));
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
