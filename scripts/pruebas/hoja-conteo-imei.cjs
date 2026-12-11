// 04-dic-2026 · Hoja para contar con IMEI (copiada del programa de Moca, «a ciegas + IMEI») y vista de la empleada con el
// permiso inv_hoja_imprimir. Datos inventados. Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/hoja-conteo-imei.cjs [capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['movil', 390, 844], ['pc', 1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  await p.evaluate(() => {
    sessionUser = { id: 't9', nombre: 'Empleada Moca', rol: 'tecnico', _tipo: 'tecnico', sucursal_id: 's4', _permisos: { inv_hoja_imprimir: true } };
    cache.sucursalesEmp = [{ id: 's4', nombre: 'Moca' }];
    cache.tecnicos = [{ id: 't9', sucursal_id: 's4' }];
    cache.infoplusArticulos = [
      { codigo: '2478', descripcion: 'CELULAR IPHONE 8G PLUS', existencias: { '4': 2, '1': 5 }, costo: 5000 },
      { codigo: '1912', descripcion: 'CELULAR TECNO GO 3', existencias: { '4': 1 }, costo: 3000 },
      { codigo: '2559', descripcion: 'PANTALLA SAMSUNG A13 4G CON BISEL', existencias: { '4': 10 }, costo: 488 },
      { codigo: '9999', descripcion: 'PANTALLA OTRA SUCURSAL', existencias: { '1': 3 }, costo: 1 }];
    _ensureInfoplusArticulos = async () => {};
    window.__inv = 0; window.__falla = false;
    // 11-dic-2026: GB de un IMEI desde reacondicionados; el otro queda para anotar.
    __BD.tablas.equipos_refurbish = [{ imei: '353009097586584', capacidad: '128GB' }]; __BD.tablas.equipos = [];
    supabaseClient.functions = { invoke: async (fn, o) => { window.__inv++; window.__alm = o.body.codalmacen;
      if (window.__falla) return { data: null, error: { message: 'caída' } };
      return { data: { ok: true, items: [ { imei: '353009097586584', descripcion: 'CELULAR IPHONE 8G PLUS', codigo: '2478' }, { imei: '356735085047067', descripcion: 'CELULAR IPHONE 8G PLUS', codigo: '2478' }, { imei: '350000000000009', descripcion: 'CELULAR RARO', codigo: null } ] }, error: null }; } };
    window.__wins = [];
    window.open = () => { const d = document.implementation.createHTMLDocument('x'); const win = { document: { _h: '', write(h) { this._h += h; }, open() { this._h = ''; }, close() {} }, print() { win.impreso = true; }, focus() {} }; window.__wins.push(win); return win; };
  });
  ok(await p.evaluate(() => tienePermiso('inv_hoja_imprimir') && !isAdminUser()), `${nombre}: empleada con el permiso`);
  await p.evaluate(() => { document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none'; document.querySelectorAll('.view').forEach(x => x.classList.remove('active')); document.getElementById('v-invfisico').classList.add('active'); return renderInvFisico(); }); await p.waitForTimeout(300);
  const v = await p.evaluate(() => { const c = document.getElementById('invFisicoCont'); const btn = c.querySelector('.btn-blue'); const chips = [...c.querySelectorAll('button[aria-pressed]')];
    return { t: c.innerText, btnH: btn && btn.getBoundingClientRect().height, chipsH: chips.map(x => x.getBoundingClientRect().height), sw: document.documentElement.scrollWidth, vw: innerWidth, nuevaSesion: /Iniciar|Continuar/.test(c.innerText) }; });
  ok(/Moca/.test(v.t) && /3 artículo/.test(v.t), `${nombre}: vista de la empleada en su sucursal con 3 artículos → ${v.t.slice(0, 80).replace(/\n/g, ' ')}`);
  ok(!v.nuevaSesion, `${nombre}: la empleada no puede iniciar conteos ni ajustar`);
  ok(v.btnH >= 54 && v.chipsH.every(x => x >= 44) && v.sw <= v.vw + 1, `${nombre}: botón ${Math.round(v.btnH)} px, chips ≥ 44 px, sin desborde`);
  if (OUT) await p.locator('#invFisicoCont').screenshot({ path: `${OUT}/hoja-vista-empleada-${nombre}.png` }).catch(() => {});
  await p.evaluate(() => _invImprimirHojaBlanco()); await p.waitForTimeout(500);
  const hj = await p.evaluate(() => { const win = window.__wins[0]; return { h: win.document._h, imp: !!win.impreso, alm: window.__alm, inv: window.__inv }; });
  ok(hj.alm === '4' && hj.inv === 1, `${nombre}: pidió los IMEI del almacén Moca (4) una vez`);
  ok((hj.h.match(/353009097586584|356735085047067/g) || []).length === 2, `${nombre}: el iPhone sale 2 veces, una por IMEI`);
  ok(/350000000000009/.test(hj.h) && /sin código seguro/.test(hj.h), `${nombre}: IMEI sin código también sale, marcado`);
  ok(/TECNO GO 3[\s\S]*sin IMEI en Info Plus/.test(hj.h), `${nombre}: celular sin IMEI lo dice`);
  ok(/PANTALLA SAMSUNG A13/.test(hj.h) && !/PANTALLA OTRA SUCURSAL/.test(hj.h), `${nombre}: piezas de Moca sí, de otra sucursal no`);
  ok(!/Sistema<\/th>/.test(hj.h) && !/>10</.test(hj.h), `${nombre}: a ciegas (no muestra existencias)`);
  ok(/NO están en la lista/.test(hj.h) && /Firma de quien contó/.test(hj.h) && hj.imp, `${nombre}: renglones extra, firmas y se manda a imprimir`);
  ok((hj.h.match(/class="grupo"><td colspan="5">CELULAR IPHONE 8G PLUS/g) || []).length === 1 && /2 equipos/.test(hj.h) && (hj.h.match(/CELULAR IPHONE 8G PLUS/g) || []).length === 1, `${nombre}: el iPhone sale UNA vez como grupo (modelo · 2 equipos) y sus 2 IMEI debajo`);
  ok(/class="gb">128GB</.test(hj.h) && (hj.h.match(/______<\/span> GB/g) || []).length >= 1 && /Artículo \/ GB/.test(hj.h), `${nombre}: GB del IMEI conocido (128GB) y «______ GB» para anotar en el otro`);
  ok(!/📱|📋|📦/.test(hj.h) && /td\{[^}]*font-size:14px/.test(hj.h), `${nombre}: sin emojis y letra de 14 px`);
  if (OUT && nombre === 'pc') fs.writeFileSync(`${OUT}/hoja-conteo.html`, hj.h);
  await p.evaluate(() => { window.__falla = true; window.__wins = []; return _invImprimirHojaBlanco(); }); await p.waitForTimeout(400);
  const h2 = await p.evaluate(() => window.__wins[0].document._h);
  ok(/no respondió la lista de IMEI/.test(h2) && /IPHONE 8G PLUS/.test(h2), `${nombre}: si Info Plus falla, sale igual sin IMEI y avisa`);
  await p.evaluate(() => { window.__falla = false; window.__wins = []; _invEmpSetCat('PANTALLAS'); window.__inv = 0; return _invImprimirHojaBlanco(); }); await p.waitForTimeout(300);
  const h3 = await p.evaluate(() => ({ h: window.__wins[0].document._h, inv: window.__inv }));
  ok(h3.inv === 0 && /PANTALLA SAMSUNG/.test(h3.h) && !/IPHONE/.test(h3.h), `${nombre}: categoría Pantallas no consulta IMEI y solo trae pantallas`);
  await p.evaluate(() => { sessionUser._permisos = {}; cache.infoplusArticulos = cache.infoplusArticulos; });
  ok(await p.evaluate(() => !tienePermiso('inv_hoja_imprimir')), `${nombre}: sin permiso no entra`);
  await p.evaluate(() => { sessionUser._permisos = { solo_atencion: true, inv_hoja_imprimir: true }; applyAccessControls(); });
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('menu-invfisico')).display !== 'none' && getComputedStyle(document.getElementById('menu-atencion')).display !== 'none' && getComputedStyle(document.getElementById('menu-dashboard')).display === 'none'), `${nombre}: modo «solo Atención» + permiso → ve Inventario Físico (y sigue oculto lo demás)`);
  await p.evaluate(() => { sessionUser._permisos = { solo_atencion: true, imprimir_diag: true }; applyAccessControls(); });
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('menu-etiquetas')).display !== 'none'), `${nombre}: modo «solo Atención» + imprimir_diag → ve Etiquetas`);
  await p.evaluate(() => { sessionUser._permisos = { solo_atencion: true }; applyAccessControls(); });
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('menu-invfisico')).display === 'none'), `${nombre}: modo «solo Atención» sin permiso → no lo ve`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
