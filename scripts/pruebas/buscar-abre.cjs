// 01-ene-2027 · La ventana de artículos sale del botón que se tocó (Prefactura, Factura, Despachos, Ajuste). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/buscar-abre.cjs [carpeta de capturas]
const { chromium } = require('playwright'), fs = require('fs'), OUT = process.argv[2] || ''; let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch(), T = process.env.TABLER;
  const abrir = async (W, extra) => {
    const c = await b.newContext(Object.assign({ viewport: { width: W, height: 844 }, hasTouch: W < 1000, isMobile: W < 1000, serviceWorkers: 'block' }, extra)), p = await c.newPage(), E = []; p.on('pageerror', (e) => E.push(e.message.slice(0, 120)));
    await c.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') });
      const f = T && /tabler-icons(\.min\.css|\.woff2)/.exec(u); if (f) for (const d of ['/', '/fonts/']) if (fs.existsSync(T + d + f[0])) return r.fulfill({ contentType: /css/.test(f[0]) ? 'text/css' : 'font/woff2', body: fs.readFileSync(T + d + f[0]) }); return r.fulfill({ body: '' }); });
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`); await p.waitForTimeout(2500);
    await p.evaluate(() => { sessionUser = { id: 'u1', nombre: 'Prueba', rol: 'admin', _tipo: 'usuario' }; window.puedeCajaFactura = () => true; isAdminUser = () => true; tienePermiso = () => true; document.body.classList.add('logged-in');
      document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none'; document.getElementById('app').style.display = innerWidth > 1024 ? 'flex' : 'block';
      cache.infoplusArticulos = ['CARGADOR 20W', 'CARGADOR 35W USB-C', 'PANTALLA IPHONE 13', 'PANTALLA IPHONE 14', 'BATERIA IPHONE 12', 'AUDIFONO BLUETOOTH', 'PROTECTOR IPHONE 15'].map((d, i) => ({ codigo: String(10 + i), descripcion: d, precio: 450 + i * 300, niveles: { 1: 450 + i * 300 }, existencias: { 1: 4, 7: 9 } })); _ensureInfoplusArticulos = window._ensureInfoplusArticulos = async () => cache.infoplusArticulos;
      // Congela cada animación al nacer, para poder mirarla en el instante que se quiera.
      for (const ev of ['click', 'pointerdown']) document.addEventListener(ev, (e) => { const x = e.target.closest('.bc-bus,.bcrx-scan,.bccf-campo'); if (x) { const a = x.getBoundingClientRect(); window.TOCADO = [a.left, a.top, a.width, a.height]; } }, true);
      window.ANIM = []; const o = Element.prototype.animate; Element.prototype.animate = function () { const a = o.apply(this, arguments); if (window.CONGELA) { a.pause(); ANIM.push(a); } return a; }; });
    return { c, p, E, w: (n) => p.waitForTimeout(n) };
  };
  const VENT = '.bcrx-ppk-slot > .bcrx-ppk, .ab-modal, .cp-ppk';
  await Promise.all([390, 1280].map(async (W) => {
    const { c, p, E, w } = await abrir(W);
    const prueba = async (n, s, campo) => {
      await p.evaluate(() => { ANIM.length = 0; window.CONGELA = true; document.documentElement.classList.remove('bc-ligero'); }); const bt = p.locator(s).first(); await bt.scrollIntoViewIfNeeded(); await w(200);
      if (W < 1000) await bt.tap(); else await bt.click(); await w(350);
      const r = await p.evaluate(() => window.TOCADO);
      const en = (t) => p.evaluate((t) => ANIM.forEach((a) => { a.currentTime = t; }), t);
      const m = await p.evaluate(([v, campo]) => { const x = [...document.querySelectorAll(v)].find((e) => e.offsetWidth); if (!x || !ANIM.length) return { n: ANIM.length, v: !!x }; ANIM.forEach((a) => { a.currentTime = 0; }); const q = x.getBoundingClientRect(), k = /inset\(([^r]+) round/.exec(getComputedStyle(x).clipPath), i = (k ? k[1] : '').trim().split(/\s+/).map(parseFloat);
        const I = [i[0], i[1] ?? i[0], i[2] ?? i[0], i[3] ?? i[1] ?? i[0]]; return { l: q.left + I[3], t: q.top + I[0], w: q.width - I[1] - I[3], h: q.height - I[0] - I[2], foco: document.activeElement && x.contains(document.activeElement) }; }, [VENT, campo]);
      ok(`${W}: ${n} empieza justo encima del botón`, m.w && Math.abs(m.l + m.w / 2 - r[0] - r[2] / 2) < 3 && Math.abs(m.t + m.h / 2 - r[1] - r[3] / 2) < 3, { m, r });
      ok(`${W}: ${n}, se puede escribir desde el principio`, m.foco, m);
      if (OUT) for (const t of [0, 60, 120, 340]) { await en(t); await p.screenshot({ path: `${OUT}/${n}-${W}-${String(t).padStart(3, '0')}.png` }); }
      await p.evaluate(() => { window.CONGELA = false; ANIM.forEach((a) => a.finish()); }); await w(60);
      const f = await p.evaluate((v) => { const x = [...document.querySelectorAll(v)].find((e) => e.offsetWidth), k = getComputedStyle(x), q = x.getBoundingClientRect(); return { tr: k.transform, cp: k.clipPath, op: k.opacity, l: q.left, r: q.right, vw: innerWidth }; }, VENT);
      ok(`${W}: ${n} termina en su sitio, sin restos`, (f.tr === 'none') && f.cp === 'none' && f.op === '1' && f.l >= -1 && f.r <= f.vw + 1, f);
    };
    await p.evaluate(() => nav('recepcion')); await w(900); await prueba('Prefactura', '#v-recepcion .bcrx-scan');
    for (const [n, s, v, cierra] of [['Prefactura', '#v-recepcion .bcrx-scan', 'recepcion', 0], ['Factura', '.fx-busca .bccf-campo', 'facturar', 0], ['Despachos', '#v-despachos .bc-bus', 'despachos', 1]]) {
      await p.keyboard.press('Escape'); await w(300); await p.evaluate((v) => { const m = document.getElementById('modalBuscadorArt'); if (m) m.remove(); nav(v); }, v); await w(900); const bt = p.locator(s).first(); await bt.evaluate((e) => e.scrollIntoView({ block: 'center' })); await w(200); const q = await bt.boundingBox(), x = q.x + q.width / 2, y = q.y + q.height / 2;
      const toca = (a, b) => (W < 1000 ? p.touchscreen.tap(a, b) : p.mouse.click(a, b)); await toca(x, y); await toca(x, y); await toca(3, 840); await w(600);
      ok(`${W}: ${n}, doble toque rápido no la cierra`, await p.evaluate((v) => [...document.querySelectorAll(v)].some((e) => e.offsetWidth), VENT));
      if (W > 1000) { await toca(3, 840); await w(300); ok(`${W}: ${n}, después el fondo sí la cierra`, await p.evaluate((v) => ![...document.querySelectorAll(v)].some((e) => e.offsetWidth), VENT)); }
    }
    await p.evaluate(() => { const m = document.getElementById('modalBuscadorArt'); if (m) m.remove(); nav('recepcion'); }); await w(700); await p.click('#v-recepcion .bcrx-scan'); await w(500);
    await p.keyboard.press('Escape'); await w(300); await p.evaluate(() => { ANIM.length = 0; window.CONGELA = true; }); await p.keyboard.press('F2'); await w(200);
    ok(W + ': con F2 abre como siempre', await p.evaluate(() => !!document.querySelector('.bcrx-ppk') && !ANIM.some((a) => a.effect.target.matches('.bcrx-ppk')))); await p.evaluate(() => { window.CONGELA = false; ANIM.forEach((a) => a.finish()); }); await p.keyboard.press('Escape'); await w(200);
    await p.evaluate(() => nav('facturar')); await w(1000); await prueba('Factura', '.fx-busca .bccf-campo'); await p.keyboard.press('Escape'); await w(200);
    await p.evaluate(() => nav('despachos')); await w(600); await prueba('Despachos', '#v-despachos .bc-bus'); await p.evaluate(() => _artBuscCerrar());
    await p.evaluate(() => abrirAjusteRapido()); await w(500); await prueba('Ajuste', '#modalAjusteRapido .bc-bus'); await p.evaluate(() => _artBuscCerrar());
    await p.evaluate(() => { const x = document.createElement('button'); x.className = 'bc-bus'; x.id = 'pruPrecio'; x.textContent = 'Precio'; x.style.cssText = 'position:fixed;left:20px;top:300px;width:120px;z-index:99999'; x.onclick = () => { x.style.zIndex = 1; bcCrmPrecios(); }; document.body.appendChild(x); });
    await prueba('Consulta', '#pruPrecio'); await p.evaluate(() => document.querySelector('.cp-x').click()); await w(300); ok(W + ': Consulta cierra', await p.evaluate(() => !document.querySelector('.cp-velo')));
    ok(W + ': sin errores', !E.length, E); await c.close();
  }));
  const { c, p, w } = await abrir(390, { reducedMotion: 'reduce' }); await p.evaluate(() => { window.CONGELA = true; nav('recepcion'); }); await w(800); await p.tap('#v-recepcion .bcrx-scan'); await w(200);
  ok('con «reducir movimiento» abre sin moverse', await p.evaluate(() => !!document.querySelector('.bcrx-ppk') && !ANIM.some((a) => a.effect.target.matches('.bcrx-ppk')))); await c.close();
  { const { c, p, w } = await abrir(1280); await p.evaluate(() => { window.CONGELA = true; document.documentElement.classList.add('bc-ligero'); nav('recepcion'); }); await w(800); await p.click('#v-recepcion .bcrx-scan'); await w(200);
    ok('PC sencilla (modo ligero): abre sin moverse', await p.evaluate(() => !!document.querySelector('.bcrx-ppk') && !ANIM.some((a) => a.effect.target.matches('.bcrx-ppk')))); await c.close(); }
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
