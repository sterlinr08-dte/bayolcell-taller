// 28-dic-2026 · Navarrete (almacén 7) en «Despachar teléfonos» y en las demás listas de almacenes (datos inventados; no toca Info Plus).
// Correr: node scripts/pruebas/servidor.cjs &  y luego  node scripts/pruebas/despacho-navarrete.cjs [carpeta-capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
(async () => { const b = await chromium.launch(); let fallos = 0;
  const c = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FALLO') + ' ' + n + (ok || d === undefined ? '' : ' · ' + JSON.stringify(d).slice(0, 400))); if (!ok) fallos++; };
  await Promise.all([1280, 390].map(async W => {
    const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
    await ctx.route(/supabase-js|googleapis|gstatic|unpkg|jsdelivr|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
    await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3000);
    const r = await p.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), out = {};
      sessionUser = { id: 'u1', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' };
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
      try { localStorage.clear(); } catch (e) {}
      const eq = [{ id: 'e1', modelo: 'CELULAR IPHONE 13 128GB', imei: '356789012345678', color: 'Azul', articulo_codigo: '2637', costo_compra: 18500, estado_evaluacion: 'listo_venta', completado: false }];
      window.__BD.tablas.equipos_refurbish = JSON.parse(JSON.stringify(eq)); cache.refurb = eq; cache.lotes = []; cache.piezasReacond = [];
      out.lista = ALMACENES_IP.map(a => a.c + '|' + a.n);
      despacharTelefonosSeleccionados(); await w(400);
      const d = document.getElementById('despTelDestino'), ops = s => [...document.getElementById(s).options].map(o => o.value);
      out.hacia = ops('despTelDestino'); out.desde = ops('despTelOrigen'); out.defecto = [document.getElementById('despTelOrigen').value, d.value];
      _despTelCtx.sel.add('e1'); d.value = '7'; _despTelRender(); await w(200);
      out.alto = Math.round(d.getBoundingClientRect().height); out.letra = parseFloat(getComputedStyle(d).fontSize); out.ancho = document.documentElement.scrollWidth <= innerWidth;
      // borrador: se guarda y vuelve con Navarrete
      _despTelGuardarBorrador(); d.value = '1'; document.getElementById('modalDespTel').remove(); despacharTelefonosSeleccionados(); await w(300); out.borrador = document.getElementById('despTelDestino').value;
      out.enviado = null; const viejo = supabaseClient.functions.invoke; supabaseClient.functions.invoke = async (n, o) => { if (n === 'infoplus-despacho-crear') out.enviado = { o: o.body.codlocalidado, d: o.body.codlocalidadd, t: o.body.comentario }; return n === 'infoplus-despacho-crear' ? { data: { ok: false, status: 500, respuesta: 'prueba' } } : viejo(n, o); };
      await _ejecutarDespachoReal({ origen: 6, destino: 7, items: [{ codigo: '2637', descripcion: 'X', cantidad: 1, costo: 1 }], nota: '', seriales: [] }); await w(200);
      out.nombre = _nombreAlmacen(7);
      return out;
    });
    const t = `${W}px:`;
    c(`${t} «Hacia» trae Navarrete`, r.hacia.includes('7'), r.hacia); c(`${t} «Desde» trae Navarrete`, r.desde.includes('7'), r.desde);
    c(`${t} una sola vez y sin perder ninguno`, JSON.stringify([...r.hacia].sort()) === '["1","3","4","5","6","7"]', r.hacia);
    c(`${t} sigue abriendo en Taller → Oficina Santiago`, JSON.stringify(r.defecto) === '["6","1"]', r.defecto);
    c(`${t} el borrador recuerda Navarrete`, r.borrador === '7', r.borrador);
    c(`${t} a Info Plus va del 6 al 7`, r.enviado && +r.enviado.o === 6 && +r.enviado.d === 7 && /Taller -> Localidad Navarrete/.test(r.enviado.t), r.enviado);
    c(`${t} el documento dice «Localidad Navarrete»`, r.nombre === 'Localidad Navarrete', r.nombre);
    c(`${t} lista de 48 px y letra de 16`, r.alto >= 44 && r.letra >= 16, [r.alto, r.letra]); c(`${t} sin desplazamiento horizontal`, r.ancho); c(`${t} sin errores de JS`, !errs.length, errs);
    if (OUT) await p.screenshot({ path: OUT + '/despacho-navarrete-' + W + '.png' });
    await ctx.close();
  }));
  const js = fs.readFileSync(B + '/../../taller-app.js', 'utf8'); c('Kardex no repite Navarrete', !/ALMACENES_IP\.concat/.test(js));
  await b.close(); console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo OK'); process.exit(fallos ? 1 : 0);
})();
