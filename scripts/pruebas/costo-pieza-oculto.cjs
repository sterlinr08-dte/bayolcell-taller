// 01-ene-2027 · El costo de la pieza en la evaluación solo lo ve el dueño. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/costo-pieza-oculto.cjs [carpeta-capturas]
const { chromium } = require('playwright'), fs = require('fs'), SH = process.argv[2] || '', TB = process.env.TABLER || '', DUENO = '8ccbe4c8-e699-4cab-80a0-0d1634862d80';
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch();
  for (const [W, H] of [[390, 844], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SH ? 2 : 1 });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') });
      if (TB && /tabler/.test(u)) { const nom = u.split('?')[0].split('/').pop(), f = /css$/.test(nom) ? TB + '/t.css' : TB + '/fonts/' + nom; if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); } r.fulfill({ body: '' }); });
    const p = await ctx.newPage(), E = []; p.on('pageerror', (e) => E.push(e.message.slice(0, 160)));
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`, { waitUntil: 'load', timeout: 40000 }); await p.waitForTimeout(1500);
    for (const [quien, id, rol] of [['técnico', 't1', 'tecnico'], ['otro administrador', 'a2', 'admin'], ['dueño', DUENO, 'admin']]) {
      const r = await p.evaluate(({ id, rol }) => {
        sessionUser = { id, nombre: 'Prueba', rol, _tipo: 'tecnico' }; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
        cache.infoplusArticulos = [{ codigo: '10', descripcion: 'PANTALLA IPHONE 13 ORIGINAL', marca: 'APPLE', costo: 1234, existencias: { 1: 6 } }];
        const c = document.getElementById('ss-eval-pieza'); document.body.append(c); c.style.cssText = 'position:fixed;inset:16px 16px auto;z-index:99999;background:#fff;padding:16px'; // el campo real, sacado de su ventana cerrada
        c.innerHTML = ''; _initEvalPiezaSelect('IPHONE 13'); const i = c.querySelector('input'); if (i) { i.focus(); i.dispatchEvent(new Event('input', { bubbles: true })); }
        return new Promise((z) => setTimeout(() => z(document.body.innerText), 500)); }, { id, rol });
      const pieza = /PANTALLA IPHONE 13 ORIGINAL/.test(r), costo = /1,?234/.test(r);
      ok(`${W} ${quien}: ve la pieza`, pieza, r.slice(0, 300)); ok(`${W} ${quien}: ${id === DUENO ? 've' : 'no ve'} el costo`, costo === (id === DUENO), costo);
      if (SH) await p.screenshot({ path: `${SH}/pieza-${W}-${id.slice(0, 2)}.png` });
    }
    ok(`${W} sin errores`, !E.length, E); await ctx.close();
  }
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
