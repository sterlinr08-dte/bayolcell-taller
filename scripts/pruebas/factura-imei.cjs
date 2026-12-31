// 31-dic-2026 · IMEI por equipo en Factura (dueño: «como está en Prefactura»). Servidor simulado con la forma real: los IMEI vuelven
// juntos por código de menor a mayor. IMEI inventados. node scripts/pruebas/factura-imei.cjs [capturas] [carpeta tabler]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const SH = process.argv[2] || '', TB = process.argv[3] || '', JS = path.join(__dirname, '../../taller-caja-factura.js'); let mal = 0;
const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const SIM = () => {
  document.body.innerHTML = '<div id="v-facturar" class="view active" style="padding:12px"><div id="facturarContenido"></div></div>';
  window.tienePermiso = () => true; window.T = []; window.toast = (m, t) => T.push([m, t]); window.confirmar = async () => true; window.LOG = []; window.CASO = {};
  const A = { 2199: ['CELULAR IPHONE 12 PRO MAX', 20000], 1197: ['CELULAR EJEMPLO 18', 7500], 1539: ['CARGADOR', 300] };
  window.TIENDA = { 2199: ['350000000021990', '350000000021991', '350000000021992'], 1197: ['350000000011970', '350000000011971'] };
  const fila = (c) => ({ codigo: Number(c), descripcion: A[c][0], niveles: { 1: A[c][1] }, niveles_min: null, existencias: { 7: 5 } });
  window.supabaseClient = {
    from: () => { let l = Object.keys(A).map(fila); const q = { select: () => q, order: () => q, not: () => q, lt: () => q, ilike: () => q, eq: (c, v) => { if (c === 'imei') { const k = Object.keys(TIENDA).find((x) => TIENDA[x].includes(v)); l = k ? [{ codproducto: k }] : []; } else l = l.filter((x) => String(x.codigo) === String(v)); return q; }, limit: async () => ({ data: l }) }; return q; },
    functions: { invoke: async (f, { body: b }) => {
      LOG.push([f, JSON.parse(JSON.stringify(b))]); await new Promise((r) => setTimeout(r, window.LENTO || 30));
      if (f.endsWith('imei-almacen')) return CASO.lista === 'falla' ? { data: null, error: {} } : CASO.lista === 'no_cuadra' ? { data: { ok: true, imeis: [], prudente: 'no_cuadra' } } : { data: { ok: true, imeis: TIENDA[b.codarticulo] || [] } };
      if (f.endsWith('enviar')) return { data: { ok: true, enviado: true, codfactura: 'CO00109999', ncf: 'R0200000001' } };
      if (!f.endsWith('preparar')) return { data: { ok: true, prefacturas: [], facturas: [] } };
      const base = b.directa ? [] : [[2199, 1], [1197, 1]], l = b.carro ? b.carro.lineas.map((x) => [x.codarticulo, x.cantidad, x.precio]) : base.map((x) => [String(x[0]), x[1], A[x[0]][1]]);
      const im = b.imeis || CASO.guardados || [], nec = {}, asig = {}, err = []; l.forEach((x) => { if (TIENDA[x[0]]) nec[x[0]] = (nec[x[0]] || 0) + x[1]; });
      im.forEach((m) => { const c = Object.keys(nec).find((k) => TIENDA[k].includes(m)); if (!c) err.push(`El IMEI ···${m.slice(-4)} no está en Navarrete o es de otro modelo.`); else (asig[c] = asig[c] || []).push(m); });
      const falt = []; Object.entries(nec).forEach(([c, n]) => { const t = (asig[c] || []).length; if (t < n) falt.push({ codarticulo: c, descripcion: A[c][0], faltan: n - t }); if (t > n) err.push(`Sobran IMEI. El artículo ${c} lleva ${n}.`); });
      const total = l.reduce((s, x) => s + x[1] * x[2], 0);
      return { data: { ok: true, listo: !err.length && !falt.length && !!b.pagos.length, falta: [], falta_pago: !b.pagos.length, errores: err, avisos: [], sin_dato: [], faltan_imeis: falt, revision: { estado: 'libre' }, regla: 'libre', resumen: { tienda: 'Navarrete', vendedor: '6', vendedor_nombre: 'ESTERLIN', nivel: 1, cliente: '1', subtotal: total, descuento: 0, total }, cuentas: [], cajero: 'ESTERLIN', caja: 'Caja Navarrete', lineas: l.map((x) => ({ codarticulo: String(x[0]), descripcion: A[x[0]][0], cantidad: x[1], precio: x[2], niveles: { 1: A[x[0]][1] }, serial: !!TIENDA[x[0]] })), imeis: Object.values(asig).flat() } };
    } } };
};
(async () => { const b = await chromium.launch();
  for (const [W, H] of [[390, 844], [1280, 800]]) {
    const pc = W > 500, p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: !pc })).newPage(), E = (p => { p.setDefaultTimeout(4000); return []; })(p), n = (t) => `${W}: ${t}`;
    p.on('pageerror', (e) => E.push(e.message));
    await p.route('http://x/**', (r) => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="/t.css"><body style="margin:0;background:#dbe4f0">' }); const f = TB && path.join(TB, u); return f && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: u.endsWith('css') ? 'text/css' : 'font/woff2' }) : r.fulfill({ status: 404, body: '' }); });
    await p.goto('http://x/'); await p.evaluate(SIM); await p.addScriptTag({ content: fs.readFileSync(JS, 'utf8') });
    const w = (ms) => p.waitForTimeout(ms), txt = (s) => p.locator(s).innerText(), ve = () => p.isVisible('#bccfImv'), foto = async (k) => { if (SH) { await w(300); await p.screenshot({ path: `${SH}/${W}-${k}.png` }); } };
    const caso = (c) => p.evaluate((c) => { CASO = c; }, c || {}), im = (c) => txt(`[data-im="${c}"]`), env = () => p.evaluate(() => LOG.filter((x) => /preparar/.test(x[0])).pop()[1].imeis || []);
    const pone = async (t) => { await p.fill('#bccfArt', t); await w(500); if (await p.locator('.fx-op').count()) await p.locator('.fx-op').first().click(); await w(700); };
    const nueva = async (c) => { await caso(c); await p.evaluate(() => { document.getElementById('facturarContenido').innerHTML = ''; abrirCajaFactura(); }); await w(150); }, jala = async (c) => { await caso(c); await p.evaluate(() => { document.getElementById('facturarContenido').innerHTML = ''; abrirCajaFactura('122383'); }); await w(250); };
    const med = async (t) => { const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth - innerWidth, peq: [...document.querySelectorAll('#facturarContenido button,#facturarContenido input')].filter((e) => e.offsetParent || e.closest('.fx-velo:not([hidden])')).map((e) => { const q = (e.closest('label') || e).getBoundingClientRect(); return [e.id || e.className || e.textContent, Math.round(q.width), Math.round(q.height), parseFloat(getComputedStyle(e).fontSize), e.tagName]; }).filter((x) => x[1] < 44 || x[2] < 44 || (x[4] === 'INPUT' ? x[3] < 16 : x[3] < 13)) })); ok(n('medidas ' + t), !r.peq.length && r.sw <= 0, r); };

    await jala(); ok(n('abre solo la lista del primer equipo'), await ve() && /Iphone 12/i.test(await txt('#bccfImv header')) && await p.locator('[data-el]').count() === 3, await ve()); await med('ventana'); await foto('1-lista');
    ok(n('pide la lista de Navarrete con el código'), await p.evaluate(() => JSON.stringify(LOG.find((x) => /imei-almacen/.test(x[0]))[1])) === '{"codarticulo":"2199","codalmacen":"7"}');
    await p.click('[data-el="350000000021991"]'); ok(n('al elegir pasa al otro equipo'), await ve() && /Ejemplo 18/i.test(await txt('#bccfImv header'))); await w(150);
    await p.fill('#bccfImei', '1971'); await p.press('#bccfImei', 'Enter'); await w(200); ok(n('bastan los últimos 4 y al terminar se cierra'), !(await ve()));
    ok(n('cada equipo con su IMEI, aunque el servidor los devuelva por código'), /1991/.test(await im(2199)) && /1971/.test(await im(1197)), [await im(2199), await im(1197)]); ok(n('ya no dice que falta'), await p.locator('#bccfFaltaIm').count() === 0); await med('hoja'); await foto('2-hoja');
    await p.click('[data-im="2199"]'); await w(100); await p.click('[data-el="350000000021990"]'); await w(700); ok(n('elegir otro cambia el puesto'), /1990/.test(await im(2199)) && (await env()).length === 2 && !(await env()).includes('350000000021991'), await env());
    await p.click('.bccf-seg button[data-f="efectivo"]'); await w(500); await p.fill('#bccfRecibido', '30000'); await w(200); ok(n('con los dos deja cobrar'), !(await p.locator('#bccfFacturar').isDisabled()));
    await p.click('#bccfFacturar'); await w(400); const tk = await p.evaluate(() => (document.getElementById('bccfMarco') || {}).srcdoc || ''); ok(n('el recibo pone cada IMEI debajo de su equipo'), /Iphone 12[\s\S]*350000000021990[\s\S]*Ejemplo 18[\s\S]*350000000011971/i.test(tk), tk.slice(-900));

    await p.evaluate(() => { const m = document.getElementById('bccfMarco'); if (m) m.remove(); });
    await jala({ guardados: ['350000000021992', '350000000011970'] }); ok(n('jalada con IMEI: cada uno en el suyo y sin ventana'), !(await ve()) && /1992/.test(await im(2199)) && /1970/.test(await im(1197)), [await ve(), await im(2199)]);
    await jala({ guardados: ['350000000021992'] }); ok(n('jalada con uno solo: abre el que falta'), await ve() && /Ejemplo 18/i.test(await txt('#bccfImv header')) && /1992/.test(await im(2199))); await p.keyboard.press('Escape'); ok(n('Escape cierra y dice que falta'), !(await ve()) && /Falta 1 IMEI/.test(await txt('#bccfFaltaIm'))); await foto('3-falta');
    await p.click('#bccfFaltaIm'); ok(n('«Falta 1 IMEI» lleva a ese equipo'), await ve() && /Ejemplo 18/i.test(await txt('#bccfImv header')));
    await p.fill('#bccfImei', '350000000099999'); await p.press('#bccfImei', 'Enter'); ok(n('uno que no está en la lista no entra'), /No está en Navarrete/.test(await txt('#bccfImeiMal')) && !(await env()).includes('350000000099999')); await foto('4-no-esta');
    await p.fill('#bccfImei', '1197'); await p.press('#bccfImei', 'Enter'); await w(100); ok(n('números del medio no eligen ninguno'), await ve() && /Elegir/.test(await im(1197)) && (await txt('#bccfImeiMal')) !== '', await im(1197)); await p.keyboard.press('Escape');
    await p.click('.fx-it .x >> nth=0'); await w(700); ok(n('al quitar el equipo se va su IMEI'), !(await env()).length && !(await p.locator('.bccf-msg.er').count()), await env());

    for (const k of ['no_cuadra', 'falla']) { await p.evaluate(() => { for (const c in TIENDA) TIENDA[c] = TIENDA[c].slice(); }); await p.goto('http://x/'); await p.evaluate(SIM); await p.addScriptTag({ content: fs.readFileSync(JS, 'utf8') });
      await jala({ lista: k }); ok(n(k + ': sin lista pide escanear'), await ve() && /Escanee el IMEI/.test(await txt('#bccfImL')), await txt('#bccfImL')); await foto('5-' + k);
      await p.fill('#bccfImei', '350000000011970'); await p.press('#bccfImei', 'Enter'); await w(300); ok(n(k + ': uno de otro equipo de la hoja se le pone a su dueño'), /1970/.test(await im(1197)) && /Elegir/.test(await im(2199)) && await ve(), [await im(1197), await im(2199)]);
      await p.fill('#bccfImei', '350000000011971'); await p.press('#bccfImei', 'Enter'); await w(300); ok(n(k + ': de otro equipo que ya tiene el suyo: lo dice y no estorba'), /otro equipo de la factura/.test(await txt('#bccfImeiMal')) && /1970/.test(await im(1197)) && /Elegir/.test(await im(2199)) && !(await p.locator('.bccf-msg.er').count()), await txt('#bccfImeiMal'));
      await p.fill('#bccfImei', '350000000088888'); await p.press('#bccfImei', 'Enter'); await w(300); ok(n(k + ': el rechazado no se queda y lo dice'), /8888 no está en Navarrete/.test(await txt('#bccfImeiMal')) && /Elegir/.test(await im(2199)) && !(await p.locator('.bccf-msg.er').count()), await txt('#bccfImeiMal'));
      await p.fill('#bccfImei', '350000000021990'); await p.press('#bccfImei', 'Enter'); await w(300); ok(n(k + ': el bueno entra y cierra'), !(await ve()) && /1990/.test(await im(2199))); }

    await p.goto('http://x/'); await p.evaluate(SIM); await p.addScriptTag({ content: fs.readFileSync(JS, 'utf8') }); await nueva(); await pone('2199'); ok(n('equipo recién puesto: abre su lista'), await ve()); await p.keyboard.press('Escape');
    await pone('350000000021992'); ok(n('escanear el IMEI arriba se lo pone, no agrega otro'), await p.locator('.fx-it').count() === 1 && await p.inputValue('input[data-q="0"]') === '1' && /1992/.test(await im(2199)), await txt('#bccfCuerpo'));
    await pone('350000000021992'); ok(n('el mismo IMEI dos veces: avisa y no suma'), await p.inputValue('input[data-q="0"]') === '1' && (await p.evaluate(() => T.map((x) => x[0]).join('|'))).includes('Ese IMEI ya está puesto'));
    await p.click('[data-n="0"]'); await w(800); ok(n('cantidad 2: abre o dice 1 de 2'), /1 de 2/.test(await im(2199)), await im(2199)); if (!(await ve())) await p.click('[data-im="2199"]'); await w(150); await foto('6-dos'); await p.click('[data-el="350000000021990"]'); await w(300); ok(n('completa los dos y cierra'), !(await ve()) && /2 de 2/.test(await im(2199)));
    await p.click('[data-m="0"]'); await w(800); ok(n('al bajar a 1 queda un solo IMEI'), (await env()).length === 1 && /1992/.test(await im(2199)), await env());
    await p.evaluate(() => { LENTO = 700; }); await p.click('[data-n="0"]'); await p.click('[data-im="2199"]'); await p.click('[data-el="350000000021991"]'); await w(2600); ok(n('servidor lento: no se pierde lo elegido'), (await env()).join() === '350000000021992,350000000021991' && /2 de 2/.test(await im(2199)), await env());
    // Al por mayor: 20 de 36 de un modelo, y los 8 que quedan de otro
    await p.evaluate(() => { LENTO = 60; const s = (c, k) => Array.from({ length: k }, (_, i) => '35' + String(1000000 + c * 31).padStart(9, '0') + String(1000 + i * 137)); TIENDA[2199] = s(2199, 36); TIENDA[1197] = s(1197, 8); });
    await jala(); await p.keyboard.press('Escape'); await p.fill('input[data-q="0"]', '20'); await p.press('input[data-q="0"]', 'Enter'); await w(700); await p.fill('input[data-q="1"]', '8'); await p.press('input[data-q="1"]', 'Enter'); await w(700); await p.keyboard.press('Escape');
    await p.click('[data-im="2199"]'); await w(150); const n0 = await p.evaluate(() => LOG.filter((x) => /preparar/.test(x[0])).length); for (let i = 0; i < 12; i++) await p.locator('[data-el]').nth(i * 2).click();
    ok(n('mayor: 12 de 20 y los elegidos quedan marcados en su sitio'), /12 de 20/.test(await txt('#bccfImT')) && await p.locator('[data-el][aria-pressed="true"]').count() === 12 && await p.locator('[data-el]').count() === 36, await txt('#bccfImT')); await w(700); ok(n('mayor: pocas consultas al servidor'), await p.evaluate(() => LOG.filter((x) => /preparar/.test(x[0])).length) - n0 <= 4); await med('mayor'); await foto('7-mayor');
    await p.locator('[data-el]').first().click(); ok(n('mayor: tocar uno marcado lo quita'), /11 de 20/.test(await txt('#bccfImT'))); await p.locator('[data-el]').first().click();
    const libres = await p.evaluate(() => [...document.querySelectorAll('[data-el][aria-pressed="false"]')].slice(0, 8).map((x) => x.dataset.el)); await p.click('#bccfImei'); for (const m of libres) { await p.keyboard.type(m); await p.keyboard.press('Enter'); }
    ok(n('mayor: 8 escaneos seguidos completan y pasa al otro modelo'), await ve() && /Ejemplo 18/i.test(await txt('#bccfImv header')) && /20 de 20/.test(await im(2199)), await im(2199)); await w(200); await foto('8-todos');
    await p.click('#bccfImTodos'); await w(900); ok(n('mayor: «Poner los 8» los pone y cierra'), !(await ve()) && /8 de 8/.test(await im(1197)) && (await env()).length === 28 && !(await p.locator('.bccf-msg.er').count()), [await im(1197), (await env()).length]); await foto('9-hoja-mayor');
    ok(n('sin errores de página'), !E.length, E); await p.close();
  }
  await b.close(); console.log(mal ? mal + ' FALLO' : 'TODO PASA'); process.exit(mal ? 1 : 0); })();
