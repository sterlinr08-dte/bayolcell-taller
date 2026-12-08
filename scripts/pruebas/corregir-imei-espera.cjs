// 08-dic-2026 · Corregir IMEI, mismo IMEI y otro artículo: Info Plus no acepta el IMEI otra vez hasta que la salida se
// actualiza. Se imita a Info Plus (rechaza la entrada si el IMEI salió hace menos de N s). No toca Info Plus real.
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname;
(async () => { const b = await chromium.launch(); let fallos = 0;
 const ok = (c, t, x) => { console.log((c ? 'PASS ' : 'FAIL ') + t + (c ? '' : ' · ' + JSON.stringify(x))); if (!c) fallos++; };
 const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
 await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
 const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
 await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
 const correr = (bloqueoMs, modo) => p.evaluate(async ([bloqueoMs, modo]) => {
   const IMEI = '354692270779412';
   const ip = window.__ip = { inv: { [IMEI]: { alm: '6', art: 2199 } }, salio: {}, ajustes: [] };
   window.confirmar = async () => true;
   window._findInfoplusArt = (c) => ({ codigo: String(c), descripcion: String(c) === '2610' ? 'CELULAR IPHONE 12 PRO MAX 128GB' : 'CELULAR IPHONE 12 PRO MAX', costo: 12000 });
   const inv0 = supabaseClient.functions.invoke.bind(supabaseClient.functions);
   supabaseClient.functions.invoke = async (fn, o) => {
     const bd = (o && o.body) || {};
     if (fn === 'infoplus-imei-almacen') return { data: { ok: true, items: Object.entries(ip.inv).filter(([, v]) => v.alm === String(bd.codalmacen)).map(([k, v]) => ({ imei: k, codigo: String(v.art) })).concat([{ imei: '000000000000001', codigo: '1' }]) }, error: null };
     if (fn === 'infoplus-ajuste-crear') {
       const s = bd.seriales[0], entrada = bd.codminventario === 1; ip.ajustes.push((entrada ? 'E' : 'S') + s.codarticulo);
       if (!entrada) { delete ip.inv[s.numero]; ip.salio[s.numero] = Date.now(); return { data: { ok: true, respuesta: 'AJ-S' }, error: null }; }
       if (modo === 'entraPeroDiceError') { ip.inv[s.numero] = { alm: String(bd.codlocalidad), art: s.codarticulo }; return { data: { ok: false, status: 200, respuesta: { status: 500, message: 'error' } }, error: null }; }
       if (modo === 'nuevoFalla') return { data: { ok: false, status: 200, respuesta: { status: 500, message: 'error' } }, error: null };
       if (ip.inv[s.numero] || (ip.salio[s.numero] && Date.now() - ip.salio[s.numero] < bloqueoMs)) return { data: { ok: false, status: 200, respuesta: { status: 500, message: 'error' } }, error: null };
       ip.inv[s.numero] = { alm: String(bd.codlocalidad), art: s.codarticulo }; return { data: { ok: true, respuesta: 'AJ-E' }, error: null };
     }
     if (fn === 'infoplus-existencia-art') return { data: { ok: false }, error: null };
     return inv0(fn, o);
   };
   _cim = { alm: '6', imeiViejo: IMEI, imeiNuevo: modo === 'nuevoFalla' ? '354692270779420' : IMEI, artViejo: _findInfoplusArt(2199), artNuevo: modo === 'nuevoFalla' ? null : _findInfoplusArt(2610), nota: 'IMEI mal digitado', pasos: [], revisado: true };
   if (!document.getElementById('modalCorregirImei')) { try { abrirCorregirImei && abrirCorregirImei(); } catch (e) {} }
   try { _cimPintar(); } catch (e) {}
   const t0 = Date.now(); await _cimEjecutar(null);
   return { pasos: _cim.pasos.map(x => [x.ok, x.txt]), inv: ip.inv[IMEI] || null, inv2: ip.inv['354692270779420'] || null, ajustes: ip.ajustes, seg: Math.round((Date.now() - t0) / 1000) };
 }, [bloqueoMs, modo || '']);
 let r = await correr(5000);
 ok(r.inv && r.inv.art === 2610 && r.inv.alm === '6', 'Info Plus tarda 5 s en soltar el IMEI → termina en el 2610 (Taller)', r);
 ok(r.ajustes[0] === 'S2199' && r.ajustes.filter(x => x === 'E2610').length >= 1, 'primero salida del 2199, después entrada en el 2610', r.ajustes);
 ok(r.pasos.every(x => x[0] === true) && r.pasos.some(x => /Esperando que Info Plus actualice/.test(x[1])), 'todos los pasos en verde, con el de «Esperando que Info Plus actualice»', r.pasos);
 r = await correr(60000);
 ok(!r.inv, 'Info Plus no suelta el IMEI en 60 s → la entrada no se hace', r.inv);
 ok(r.ajustes.filter(x => x === 'E2610').length === 3, 'la entrada se intenta 3 veces', r.ajustes);
 const ult = r.pasos[r.pasos.length - 1];
 ok(ult[0] === false && /toque «Reintentar»/.test(ult[1]), 'el aviso dice que el IMEI no está en el inventario y que toque «Reintentar»', ult);
 r = await correr(0, 'entraPeroDiceError');
 ok(r.inv && r.inv.art === 2610 && r.ajustes.filter(x => x === 'E2610').length === 1 && r.pasos.every(x => x[0] === true), 'Info Plus dice «error» pero el IMEI sí entró → se marca hecho y no se repite la entrada', r);
 r = await correr(0, 'nuevoFalla');
 const u2 = r.pasos[r.pasos.length - 1];
 ok(r.ajustes.join() === 'E2199' && r.seg < 6 && u2[0] === false && !/toque «Reintentar»/.test(u2[1]) && r.inv && r.inv.art === 2199, 'cambio de IMEI (entrada primero) que falla → 1 solo intento, sin espera, el IMEI viejo sigue en su lugar', r);
 ok(!errs.length, 'sin errores de JS', errs);
 await b.close(); console.log(fallos ? `\n${fallos} FAIL` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
})();
