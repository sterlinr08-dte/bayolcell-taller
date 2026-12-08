// 08-dic-2026 · Cambio de artículo de un IMEI con POST /api/serie (infoplus-serie-articulo). Se imita a Info Plus: rechaza la
// entrada de un IMEI en un artículo distinto del registrado. No toca Info Plus real.
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname;
(async () => { const b = await chromium.launch(); let fallos = 0;
 const ok = (c, t, x) => { console.log((c ? 'PASS ' : 'FAIL ') + t + (c ? '' : ' · ' + JSON.stringify(x))); if (!c) fallos++; };
 const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
 await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
 const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
 await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
 const correr = (modo) => p.evaluate(async (modo) => {
   const IMEI = '354692270779412', OTRO = '356000000000017';
   const ip = window.__ip = { inv: {}, reg: { [IMEI]: '2199', [OTRO]: '2610' }, llamadas: [] };
   if (['corregir', 'serieFalla', 'rechazaTodo'].includes(modo)) ip.inv[IMEI] = { alm: '6', art: '2199' };
   __BD.tablas.infoplus_seriales = [{ imei: IMEI, codproducto: modo === 'copiaVieja' ? '2610' : '2199' }, { imei: OTRO, codproducto: '2610' }];
   window.confirmar = async () => true; window._ajrRender = () => {}; window._ajrCargarImeis = async () => {};
   const nombres = { '2199': 'CELULAR IPHONE 12 PRO MAX', '2610': 'CELULAR IPHONE 12 PRO MAX 128GB' };
   window._findInfoplusArt = (c) => ({ codigo: String(c), descripcion: nombres[String(c)] || 'X', costo: 12000 });
   if (!window.__inv0) window.__inv0 = supabaseClient.functions.invoke.bind(supabaseClient.functions);
   supabaseClient.functions.invoke = async (fn, o) => {
     const bd = (o && o.body) || {};
     if (fn === 'infoplus-imei-almacen') return { data: { ok: true, items: Object.entries(ip.inv).filter(([, v]) => v.alm === String(bd.codalmacen)).map(([k, v]) => ({ imei: k, codigo: v.art })).concat([{ imei: '000000000000001', codigo: '1' }]) }, error: null };
     if (fn === 'infoplus-serie-articulo') {
       ip.llamadas.push('SERIE' + bd.seriales.map(x => x.numero.slice(-3) + '>' + x.codarticulo).join(','));
       if (modo === 'serieFalla') return { data: { ok: false, status: 400, respuesta: { message: 'serie no encontrada' } }, error: null };
       bd.seriales.forEach(x => { ip.reg[x.numero] = String(x.codarticulo); }); return { data: { ok: true, respuesta: 'ok' }, error: null };
     }
     if (fn === 'infoplus-ajuste-crear') {
       const s = bd.seriales[0], entrada = bd.codminventario === 1, art = String(s.codarticulo); ip.llamadas.push((entrada ? 'E' : 'S') + art);
       if (!entrada) { delete ip.inv[s.numero]; return { data: { ok: true, respuesta: 'AJ' }, error: null }; }
       if (modo === 'rechazaTodo' || ip.inv[s.numero] || (ip.reg[s.numero] && ip.reg[s.numero] !== art)) return { data: { ok: false, status: 200, respuesta: { status: 500, message: 'error' } }, error: null };
       ip.inv[s.numero] = { alm: String(bd.codlocalidad), art }; ip.reg[s.numero] = art; return { data: { ok: true, respuesta: 'AJ' }, error: null };
     }
     if (fn === 'infoplus-existencia-art') return { data: { ok: false }, error: null };
     return window.__inv0(fn, o);
   };
   if (['corregir', 'serieFalla', 'rechazaTodo'].includes(modo)) {
     _cim = { alm: '6', imeiViejo: IMEI, imeiNuevo: modo === 'rechazaTodo' ? '359999999999991' : IMEI, artViejo: _findInfoplusArt(2199), artNuevo: modo === 'rechazaTodo' ? null : _findInfoplusArt(2610), nota: 'Cambio de artículo', pasos: [], revisado: true };
     try { _cimPintar(); } catch (e) {}
     await _cimEjecutar(null);
     return { pasos: _cim.pasos.map(x => [x.ok, x.txt]), inv: ip.inv[IMEI] || null, reg: ip.reg[IMEI], llamadas: ip.llamadas };
   }
   const target = modo === 'ajusteMismo' ? OTRO : IMEI;
   _ajr = { alm: '6', nota: 'Corrección de artículo', arts: [Object.assign(_findInfoplusArt(2610), { cel: true, salen: [], entran: [target], delta: 0 })], porAlm: {}, corriendo: false };
   await _ajrEjecutarPasos();
   return { estado: _ajr.arts[0].estado, aviso: _ajr.arts[0].aviso, inv: ip.inv[target] || null, reg: ip.reg[target], llamadas: ip.llamadas };
 }, modo);
 let r = await correr('corregir');
 ok(r.inv && r.inv.art === '2610' && r.inv.alm === '6' && r.reg === '2610', 'Corregir IMEI 2199 → 2610 (mismo IMEI): queda en el 2610 en Taller', r);
 ok(r.llamadas.join() === 'S2199,SERIE412>2610,E2610', 'orden: salida 2199 → cambiar artículo del IMEI → entrada 2610', r.llamadas);
 ok(r.pasos.every(x => x[0] === true), 'todos los pasos en verde', r.pasos);
 r = await correr('serieFalla');
 const u = r.pasos[r.pasos.length - 1];
 ok(!r.inv && u[0] === false && /cambio de artículo: serie no encontrada/.test(u[1]) && /toque «Reintentar»/.test(u[1]), 'si falla el cambio de artículo: la entrada falla y el aviso dice por qué y «Reintentar»', { ll: r.llamadas, u });
 r = await correr('ajuste');
 ok(r.inv && r.inv.art === '2610' && r.estado === 'ok' && r.llamadas.join() === 'SERIE412>2610,E2610', 'Ajuste de inventario: IMEI fuera del inventario y registrado como 2199 → cambia artículo y entra en 2610 (el caso del iPhone)', r);
 r = await correr('ajusteMismo');
 ok(r.inv && r.inv.art === '2610' && r.llamadas.join() === 'E2610', 'Ajuste: IMEI ya registrado con el mismo artículo → no llama al cambio de artículo', r);
 r = await correr('copiaVieja');
 ok(r.inv && r.inv.art === '2610' && r.llamadas.join() === 'E2610,SERIE412>2610,E2610', 'copia de compras vieja (dice 2610, Info Plus tiene 2199): entrada rechazada → cambia artículo → entra', r);
 r = await correr('rechazaTodo');
 const u3 = r.pasos[r.pasos.length - 1];
 ok(u3[0] === false && !/Reintentar/.test(u3[1]) && r.inv && r.inv.art === '2199', 'cambio de IMEI (entrada primero) rechazado: sin aviso de «Reintentar» y el IMEI viejo sigue en su lugar', { u3, inv: r.inv });
 ok(!errs.length, 'sin errores de JS', errs);
 await b.close(); console.log(fallos ? `\n${fallos} FAIL` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
})();
