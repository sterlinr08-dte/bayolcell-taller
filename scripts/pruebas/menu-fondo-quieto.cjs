// Chrome no reproduce el fallo de Safari: por eso se mira además si el freno detiene cada arrastre (defaultPrevented).
// Con el menú del celular abierto, la pantalla de atrás no se mueve (dueño, 23-dic-2026, video en iPhone).
// Arrastre táctil de verdad (CDP) sobre el logo, la lista, el pie y el fondo, con lista larga y corta. Usa servidor.cjs en 8788.
const { chromium } = require('playwright'); const fs = require('fs'); const PUERTO = process.env.PUERTO || 8788;
(async () => {
  let mal = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs|tabler/, (r) => { const u = r.request().url(); r.fulfill({ contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: /supabase-js/.test(u) ? fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') : '' }); });
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + PUERTO + '/taller.html', { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(1500);
  await p.evaluate(() => { sessionUser = { id: 'x', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' }; document.body.classList.add('logged-in'); document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
    const alto = document.createElement('div'); alto.style.height = '2500px'; document.querySelector('.view.active, .content').appendChild(alto); });
  const c = await ctx.newCDPSession(p), Y = () => p.evaluate(() => Math.round(window.scrollY)), lista = () => p.evaluate(() => Math.round(document.querySelector('#sidebar .nav').scrollTop));
  const arrastra = async (x, y, dy) => { const t = (type, yy) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] });
    await t('touchStart', y); for (let i = 1; i <= 12; i++) { await t('touchMove', y + dy * i / 12); await p.waitForTimeout(16); } await p.waitForTimeout(120); await t('touchEnd'); await p.waitForTimeout(150); };
  const centro = (s) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]; }, s);
  const pon = (y) => p.evaluate((v) => window.scrollTo(0, v), y);
  await arrastra(200, 400, -200); ok('cerrado: la pantalla se desplaza normal', await Y() > 100, await Y());
  await pon(400); await p.evaluate(() => toggleSidebar()); await p.waitForTimeout(450); ok('al abrir no salta', await Y() === 400, await Y());
  const pie = await p.evaluate(() => { const e = document.querySelector('#sidebar').lastElementChild; e.id = e.id || 'pieMenu'; return '#' + e.id; });
  for (const [n, s] of [['logo', '#sidebar .side-brand'], ['pie con el nombre', pie]]) { const [x, y] = await centro(s); await arrastra(x, y, -160); await arrastra(x, y, 160); await arrastra(x, y, -90); ok('arrastrar en ' + n + ': atrás quieto', await Y() === 400, await Y()); await pon(400); }
  await arrastra(360, 400, -200); ok('arrastrar en el fondo oscuro: atrás quieto', await Y() === 400, await Y()); await pon(400);
  const [nx, ny] = await centro('#sidebar .nav'); await arrastra(nx, ny, -150); ok('la lista del menú sí se desplaza', await lista() > 60, await lista());
  await p.evaluate(() => { const n = document.querySelector('#sidebar .nav'); n.scrollTop = n.scrollHeight; }); await arrastra(nx, ny, -200); ok('lista al final: atrás quieto', await Y() === 400, await Y()); await pon(400);
  await p.evaluate(() => [...document.querySelectorAll('#sidebar .nav > *')].forEach((e, i) => { if (i > 3) { e.dataset.d = e.style.display; e.style.display = 'none'; } })); await arrastra(nx, 220, -200); ok('lista corta (empleado): atrás quieto', await Y() === 400, await Y()); await pon(400);
  await p.evaluate(() => { [...document.querySelectorAll('#sidebar .nav > *')].forEach((e) => { if ('d' in e.dataset) e.style.display = e.dataset.d; }); window.FR = []; document.addEventListener('touchmove', (e) => FR.push(e.defaultPrevented), { passive: true }); });
  const freno = async (x, y, dy) => { await p.evaluate(() => { FR.length = 0; }); await arrastra(x, y, dy); return p.evaluate(() => [FR.filter(Boolean).length, FR.length]); };
  const nav = (v) => p.evaluate((q) => { const n = document.querySelector('#sidebar .nav'); n.scrollTop = q === 'fin' ? n.scrollHeight : q; }, v);
  for (const [n, s] of [['logo', '#sidebar .side-brand'], ['pie', pie]]) { const f = await freno(...await centro(s), -100); ok('freno en ' + n, f[0] > 0, f); }
  let f = await freno(360, 400, -200); ok('freno en el fondo oscuro', f[0] > 0, f);
  await nav('fin'); f = await freno(nx, ny, -150); ok('freno con la lista al final', f[0] > 0, f); await nav(0); f = await freno(nx, ny, 150); ok('freno con la lista al principio', f[0] > 0, f);
  await nav(0); f = await freno(nx, ny, -100); ok('sin freno en medio de la lista', f[0] === 0 && await lista() > 30, [f, await lista()]);
  await nav(0); const [bx, by] = await centro('#sidebar .nav button'); await p.touchscreen.tap(bx, by); await p.waitForTimeout(450); ok('tocar una opción la abre y cierra el menú', await p.evaluate(() => !document.getElementById('sidebar').classList.contains('open')));
  await p.evaluate(() => { const v = document.querySelector('.view.active') || document.querySelector('.content'); const d = document.createElement('div'); d.style.height = '2500px'; v.appendChild(d); }); await pon(400); await p.evaluate(() => toggleSidebar()); await p.waitForTimeout(400); await pon(400);
  await p.evaluate(() => closeSidebar()); await p.waitForTimeout(400); ok('al cerrar no salta', await Y() === 400, await Y()); await arrastra(200, 400, -200); ok('al cerrar vuelve a desplazarse', await Y() > 500, await Y());
  await b.close(); console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
})();
