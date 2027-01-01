// 01-ene-2027 · Ficha del equipo terminado y Devoluciones: los costos solo los ve el dueño. Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/costos-ficha-devolucion.cjs [carpeta-capturas]
const { chromium } = require('playwright'), fs = require('fs'), SH = process.argv[2] || '', TB = process.env.TABLER || '', DUENO = '8ccbe4c8-e699-4cab-80a0-0d1634862d80';
let mal = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
(async () => {
  const b = await chromium.launch();
  for (const [W, H] of [[360, 740], [390, 844], [1280, 800]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SH ? 2 : 1 });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, (r) => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(__dirname + '/supabase-stub.js', 'utf8') });
      if (TB && /tabler/.test(u)) { const nom = u.split('?')[0].split('/').pop(), f = /css$/.test(nom) ? TB + '/t.css' : TB + '/fonts/' + nom; if (fs.existsSync(f)) return r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }); } r.fulfill({ body: '' }); });
    const p = await ctx.newPage(), E = []; p.on('pageerror', (e) => E.push(e.message.slice(0, 160)));
    await p.goto(`http://127.0.0.1:${process.env.PUERTO || 8788}/taller.html`, { waitUntil: 'load', timeout: 40000 }); await p.waitForTimeout(1500);
    for (const [quien, id, rol] of [['técnico', 't1', 'tecnico'], ['otro administrador', 'a2', 'admin'], ['dueño', DUENO, 'admin']]) {
      const due = id === DUENO, adm = rol === 'admin', n = (x) => `${W} ${quien}: ${x}`;
      await p.evaluate(({ id, rol }) => {
        sessionUser = { id, nombre: 'Prueba', rol, _tipo: 'tecnico' }; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none'; document.getElementById('app').style.display = '';
        cache.lotes = [{ id: 'l1', codigo_lote: 'L-1', gastos_envio: 3333, creado_en: '2026-12-01T12:00:00Z' }]; cache.proveedores = []; cache.tecnicos = [];
        cache.refurb = [{ id: 'e1', lote_id: 'l1', marca: 'APPLE', modelo: 'IPHONE 13', imei: '000000000000001', costo_compra: 11111, costo_repuestos: 4444, estado_evaluacion: 'listo_venta', creado_en: '2026-12-01T12:00:00Z' }];
        const filas = { equipo_piezas_pedidas: [{ id: 'p1', equipo_id: 'e1', pieza_nombre: 'PANTALLA IPHONE 13', pieza_codigo: '10', cantidad: 2, costo_unitario: 2222, estado: 'recibida', infoplus_desc_cant: 0 }], equipo_fallas: [{ falla_nombre: 'Pantalla rota' }] };
        supabaseClient.from = (x) => { const q = { then: (f, g) => Promise.resolve({ data: filas[x] || [], error: null }).then(f, g) }; ['select', 'eq', 'order', 'limit'].forEach((m) => { q[m] = () => q; }); return q; };
        return verFichaDespacho('e1'); }, { id, rol }); await p.waitForTimeout(300);
      const MONTO = /RD\$|1[15],?\d{3}|2,?222|3,?333|4,?444|18,?888/, r = await p.evaluate(() => { const m = document.getElementById('modalFichaEquipo'), c = m.querySelector('.fe-grid .fe-col:last-child'); c.scrollIntoView();
        return { html: m.innerHTML, txt: m.innerText, acc: m.querySelectorAll('.cbx-act').length, editar: m.querySelectorAll('.cbx-tr .ac a').length, desc: /Descontar/.test(m.innerText), envio: /Envío del lote/.test(m.innerText), ancho: m.scrollWidth <= innerWidth + 1, sale: [...c.querySelectorAll('.cbx *')].filter((x) => x.getBoundingClientRect().right > c.getBoundingClientRect().right + 1).length, chicos: [...c.querySelectorAll('.cbx-act,.cbx-tr .btn')].filter((x) => x.getBoundingClientRect().height < 44).length }; });
      ok(n('ve la pieza y la cantidad'), /PANTALLA IPHONE 13/.test(r.txt)); ok(n(due ? 've los costos' : 'ni un monto en la ficha, tampoco en el código de la página'), due ? /18,?888|RD\$/.test(r.txt) && MONTO.test(r.html) : !MONTO.test(r.html), (r.html.match(MONTO) || [''])[0]);
      ok(n(adm ? 'conserva sus botones' : 'sin botones de administrador'), adm ? r.acc === 3 && r.editar === 2 && r.desc && r.envio : !r.acc && !r.editar && !r.desc && !r.envio, r); ok(n('nada se sale y los botones miden 44 o más'), r.ancho && !r.sale && !r.chicos, r);
      const ex = await p.evaluate(() => { const m = document.getElementById('modalFichaEquipo'); let abrio = 0; const d = window._datosFormatoInfoPlus; _datosFormatoInfoPlus = () => { abrio++; return null; }; exportarFormatoInfoPlusExcel(); imprimirFormatoInfoPlus(); _datosFormatoInfoPlus = d; return { botones: m.querySelectorAll('[onclick*="FormatoInfoPlus"]').length, abrio }; });
      ok(n('las exportaciones con costos'), ex.botones === (due ? 2 : 0) && ex.abrio === (adm ? 2 : 0), ex);
      if (SH) await p.screenshot({ path: `${SH}/ficha-${W}-${id.slice(0, 2)}.png` });
      const d = await p.evaluate(async () => { _feCerrar(); document.getElementById('modalDevolucion').classList.add('active'); await cargarHistorialEquipoDevolucion('e1'); const c = document.getElementById('devInfoEquipo'); return { html: c.innerHTML, txt: c.innerText }; }); await p.waitForTimeout(300);
      ok(n('devolución: ve equipo, falla y pieza'), /IPHONE 13/.test(d.txt) && /Pantalla rota/.test(d.txt) && /PANTALLA/.test(d.txt), d.txt); ok(n(due ? 'devolución: ve el costo' : 'devolución: sin costo'), due ? /COSTO TOTAL INVERTIDO/i.test(d.txt) && MONTO.test(d.txt) : !/costo/i.test(d.html) && !MONTO.test(d.txt), d.txt);
      if (SH) await p.screenshot({ path: `${SH}/dev-${W}-${id.slice(0, 2)}.png` }); await p.evaluate(() => document.getElementById('modalDevolucion').classList.remove('active'));
    }
    ok(`${W} sin errores`, !E.length, E); await ctx.close();
  }
  await b.close(); console.log(mal ? mal + ' FALLAN' : 'TODO PASA'); process.exit(mal ? 1 : 0);
})();
