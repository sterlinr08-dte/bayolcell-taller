// 04-dic-2026 · Regalía pascual: «Aplica regalía» por empleado y «Procesar regalía» (BHD, hoja, registrar pago). Datos inventados.
// Correr: node scripts/pruebas/servidor.cjs &  y  node scripts/pruebas/regalia-aplica.cjs [capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const OUT = process.argv[2] || '';
let pass = 0, fail = 0; const ok = (c, t) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
(async () => { const b = await chromium.launch();
 for (const [nombre, w, h] of [['movil', 390, 844], ['pc', 1280, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, acceptDownloads: true });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); return r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
  await p.evaluate(() => {
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; const l = document.getElementById('appLoader'); if (l) l.style.display = 'none';
    document.querySelectorAll('.view').forEach(x => x.classList.remove('active')); document.getElementById('v-nomina').classList.add('active');
    sessionUser = { id: 'a1', nombre: 'Admin', rol: 'admin', _tipo: 'admin', _permisos: {} }; try { isAdminUser = () => true; esDueno = () => true; } catch (e) {}
    const y = new Date().getFullYear();
    cache.nominaEmpleados = [
      { id: 'e1', nombre: 'ANA PEREZ', cedula: '001-1', cuenta_bhd: '111', salario_mensual: 24000, fecha_ingreso: (y - 2) + '-01-01', activo: true, aplica_regalia: true },
      { id: 'e2', nombre: 'BETO RUIZ', cedula: '001-2', cuenta_bhd: '', salario_mensual: 12000, fecha_ingreso: (y - 1) + '-05-01', activo: true, aplica_regalia: true },
      { id: 'e3', nombre: 'CARLA DIAZ', cedula: '001-3', cuenta_bhd: '333', salario_mensual: 30000, fecha_ingreso: (y - 3) + '-01-01', activo: true, aplica_regalia: false },
      { id: 'e4', nombre: 'DAVID SOTO', cedula: '001-4', cuenta_bhd: '444', salario_mensual: 18000, fecha_ingreso: (y - 1) + '-01-01', activo: false, aplica_regalia: true }];
    cache.rrhhBeneficios = [];
    window.__upd = []; window.__ins = []; window.__yaPagado = [];
    _loadNomina = async () => { cache.rrhhBeneficios = cache.rrhhBeneficios.concat(window.__ins.flat()); };
    const real = supabaseClient.from.bind(supabaseClient);
    supabaseClient.from = (t) => {
      if (t === 'nomina_empleados') return { update(v) { return { eq(k, id) { window.__upd.push([id, v]); return Promise.resolve({ error: null }); } }; } };
      if (t === 'rrhh_beneficios_pagos') return {
        select() { const q = { eq() { return q; }, in() { return Promise.resolve({ data: window.__yaPagado, error: null }); } }; return q; },
        insert(rows) { window.__ins.push(rows); return Promise.resolve({ error: null }); } };
      return real(t);
    };
    confirmar = async () => true;
    window.__xls = null; _descargarXls = (html, fn) => { window.__xls = { html, fn }; };
    window.__wins = []; window.open = () => { const win = { document: { _h: '', write(x) { this._h += x; }, close() {} } }; window.__wins.push(win); return win; };
    _nominaTab = 'acumulados'; _renderRRHHAcumulados();
  });
  const t = await p.evaluate(() => { const c = document.getElementById('nominaContent'); const rows = [...c.querySelectorAll('tbody tr')];
    return { n: rows.length, txt: c.innerText, labels: [...c.querySelectorAll('label[title*="regalía"]')].map(l => l.getBoundingClientRect().height), btn: [...c.querySelectorAll('button')].find(b => /Procesar regalía/.test(b.innerText)) }; });
  ok(t.n === 3 && /Aplica regalía/.test(t.txt), `${nombre}: columna «Aplica regalía» en Acumulados (3 activos)`);
  ok(t.labels.length === 3 && t.labels.every(x => x >= 44), `${nombre}: casillas ≥ 44 px`);
  ok(!!t.btn, `${nombre}: botón «Procesar regalía»`);
  await p.evaluate(() => { const c = [...document.querySelectorAll('#nominaContent label[title*="regalía"] input')][1]; c.checked = false; c.dispatchEvent(new Event('change')); }); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__upd.length === 1 && window.__upd[0][0] === 'e2' && window.__upd[0][1].aplica_regalia === false && cache.nominaEmpleados[1].aplica_regalia === false), `${nombre}: desmarcar guarda aplica_regalia=false`);
  await p.evaluate(() => { const c = [...document.querySelectorAll('#nominaContent label[title*="regalía"] input')][1]; c.checked = true; c.dispatchEvent(new Event('change')); }); await p.waitForTimeout(200);
  await p.evaluate(() => _rrhhProcesarRegalia()); await p.waitForTimeout(200);
  const m = await p.evaluate(() => { const x = document.getElementById('modalRrhhRegLote'); const btn = document.getElementById('rrhhRegLoteBtn');
    return { t: x.innerText, rows: x.querySelectorAll('tbody tr').length, bh: btn.getBoundingClientRect().height, inH: [...x.querySelectorAll('input[type=number]')].map(i => i.getBoundingClientRect().height), sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  ok(m.rows === 2 && /ANA PEREZ/.test(m.t) && /BETO RUIZ/.test(m.t) && !/CARLA/.test(m.t) && !/DAVID/.test(m.t), `${nombre}: solo activos que aplican (Ana y Beto; Carla «No» y David inactivo fuera)`);
  ok(/1 marcado\(s\) «No»/.test(m.t) && /sin cuenta BHD/.test(m.t), `${nombre}: avisa los que no aplican y los sin cuenta`);
  ok(m.bh >= 54 && m.inH.every(x => x >= 48) && m.sw <= m.vw + 1, `${nombre}: botón ${Math.round(m.bh)} px, montos 48 px, sin desborde`);
  if (OUT) await p.locator('#modalRrhhRegLote .modal-box').screenshot({ path: `${OUT}/regalia-procesar-${nombre}.png` }).catch(() => {});
  await p.evaluate(() => _rrhhRegLoteBHD());
  const x = await p.evaluate(() => window.__xls);
  ok(x && /PAGO REGALIA/.test(x.html) && /ANA PEREZ/.test(x.html) && !/BETO/.test(x.html) && /BHD_regalia_/.test(x.fn), `${nombre}: archivo BHD con concepto PAGO REGALIA, sin el que no tiene cuenta`);
  await p.evaluate(() => _rrhhRegLoteImprimir());
  const hj = await p.evaluate(() => window.__wins[0].document._h);
  ok(/Regalía pascual/.test(hj) && /ANA PEREZ/.test(hj) && /BETO RUIZ/.test(hj) && /Firma de recibido/.test(hj), `${nombre}: hoja para imprimir con firma`);
  await p.evaluate(() => { window.__yaPagado = [{ empleado_id: 'e2', monto: 99999 }]; return _rrhhRegLoteRegistrar(); }); await p.waitForTimeout(300);
  const r = await p.evaluate(() => ({ ins: window.__ins.flat(), modal: !!document.getElementById('modalRrhhRegLote') }));
  ok(r.ins.length === 1 && r.ins[0].empleado_id === 'e1' && r.ins[0].tipo === 'regalia' && r.ins[0].monto > 0 && !r.modal, `${nombre}: registra solo a Ana; Beto ya pagado se salta`);
  ok(await p.evaluate(() => _rrhhRegaliaCandidatos().every(x => x.id !== 'e1')), `${nombre}: después de registrar, Ana ya no sale como pendiente`);
  ok(errs.length === 0, `${nombre}: sin errores de JS ${errs.slice(0, 2).join(' | ')}`);
  await ctx.close();
 }
 await b.close(); console.log(`\n${pass} PASS · ${fail} FAIL`); process.exit(fail ? 1 : 0);
})();
