// 01-ene-2027 · El botón «Buscar artículo» se ve y mide igual en todo el taller, y abre su buscador. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/boton-buscar.cjs
const { chromium } = require('playwright'), fs = require('fs'); let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch();
  await Promise.all([360, 390, 1280].map(async (W) => {
    const c = await b.newContext({ viewport: { width: W, height: 844 }, hasTouch: W < 1000, isMobile: W < 1000 }), E = [];
    await c.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => r.fulfill(/supabase-js/.test(r.request().url()) ? { contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') } : { body: '' }));
    const p = await c.newPage(), w = (n) => p.waitForTimeout(n); p.on('pageerror', (e) => E.push(e.message.slice(0, 120)));
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`); await w(2500);
    await p.evaluate(() => { sessionUser = { id: 'u1', nombre: 'Prueba', rol: 'admin', _tipo: 'usuario' }; window.puedeCajaFactura = () => true; isAdminUser = () => true; tienePermiso = () => true; document.body.classList.add('logged-in');
      document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none'; document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block';
      cache.infoplusArticulos = [{ codigo: '10', descripcion: 'CARGADOR 20W', precio: 450, niveles: { 1: 450 }, existencias: { 1: 4, 7: 9 } }]; });
    const mide = async (n, s) => { const r = await p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.offsetWidth); if (!e) return null; const a = e.getBoundingClientRect(), i = e.querySelector('i').getBoundingClientRect(), k = getComputedStyle(e), t = e.querySelector('.bus-t');
      return { alto: a.height, linea: k.borderStyle, r: k.borderRadius, fondo: k.backgroundColor, ico: [i.width, i.height, getComputedStyle(e.querySelector('i')).borderRadius].join(), t: t && t.innerText.replace(/\s+/g, ' '), cabe: t && t.scrollWidth <= t.clientWidth, des: document.documentElement.scrollWidth > innerWidth }; }, s);
      ok(W + ': ' + n + ' igual que los demás', r && r.alto === 56 && r.linea === 'solid' && r.r === '16px' && r.fondo === 'rgb(255, 255, 255)' && r.ico === '40,40,8px' && r.t === 'Buscar artículo Nombre, código o IMEI' && r.cabe && !r.des, r); };
    await p.evaluate(() => nav('recepcion')); await w(900); await mide('Prefactura', '#v-recepcion .bcrx-scan');
    await p.click('#v-recepcion .bcrx-scan'); await w(400); ok(W + ': Prefactura abre', await p.locator('#v-recepcion .bcrx-ppk').count() === 1); await p.click('#v-recepcion .bcrx-ppk-top button:last-child'); await w(400); await mide('Prefactura al cerrar', '#v-recepcion .bcrx-scan');
    await p.evaluate(() => nav('facturar')); await w(1000); await mide('Factura', '.fx-busca .bccf-campo'); await p.evaluate(() => document.getElementById('bccfArt').focus()); await p.keyboard.type('153');
    ok(W + ': Factura, al escribir se quita el letrero', await p.evaluate(() => getComputedStyle(document.querySelector('.fx-busca .bus-t')).display) === 'none'); await p.evaluate(() => { document.getElementById('bccfArt').value = ''; });
    await p.evaluate(() => { window.ABRE = 0; window.abrirBuscadorArticulos = abrirBuscadorArticulos = () => { ABRE++; }; nav('despachos'); }); await w(500);
    for (const [n, s, f] of [['Despachos', '#v-despachos .bc-bus', ''], ['Despacho rápido', '#modalDespachoRapido .bc-bus', 'abrirDespachoRapido'], ['Ajuste', '#modalAjusteRapido .bc-bus', 'abrirAjusteRapido']]) {
      if (f) { await p.evaluate((f) => { document.querySelectorAll('#modalDespachoRapido').forEach((x) => x.remove()); window[f](); }, f); await w(500); }
      await mide(n, s); await p.evaluate(() => { ABRE = 0; }); await p.click(s); ok(W + ': ' + n + ' abre', await p.evaluate(() => ABRE) === 1);
    }
    ok(W + ': sin errores', !E.length, E); await c.close();
  }));
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
