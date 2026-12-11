// 11-dic-2026 · Meta por ganancia y gastos estimados del mes anterior (conta-equilibrio.js). Datos de prueba, no toca la base.
// Uso: node scripts/pruebas/servidor.cjs & ; node scripts/pruebas/meta-ganancia.cjs [carpeta-capturas]
const { chromium } = require('playwright'); const fs = require('fs'); const B = __dirname; const SHOTS = process.argv[2] || '';
(async () => { const b = await chromium.launch(); let fallos = 0;
 for (const W of [1280, 390]) {
  const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
  await ctx.route(/supabase-js|googleapis|gstatic|unpkg|cdnjs/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8788/taller.html?f=' + Date.now(), { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3000);
  const c = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FALLO') + ` [${W}] ${n}` + (d !== undefined ? ' · ' + JSON.stringify(d).slice(0, 400) : '')); if (!ok) fallos++; };
  const r = await p.evaluate(async () => {
    const w = ms => new Promise(s => setTimeout(s, ms));
    sessionUser = { id: 'a1', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' }; isAdminUser = () => true;
    document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; document.getElementById('appLoader').style.display = 'none';
    const hoy = new Date(), mes = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0');
    const dA = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 10), ant = dA.getFullYear() + '-' + String(dA.getMonth() + 1).padStart(2, '0');
    const filas = {
      [mes + '-01']: [
        { mes: mes + '-01', codlocalidad: 0, gastos: [{ concepto: 'Contador', monto: '' }], variables: { base: 'anterior', capital: 0, itbis_pct: 0 }, reparto: 'venta', reparto_pct: {} },
        { mes: mes + '-01', codlocalidad: 1, gastos: [{ concepto: 'Alquiler', monto: '' }, { concepto: 'Luz', monto: 20000 }], variables: { tarjeta_pct: 3, tarjeta_parte: 50, garantias_pct: 1 }, reparto: 'venta', reparto_pct: {} }],
      [ant + '-01']: [
        { mes: ant + '-01', codlocalidad: 0, gastos: [{ concepto: 'Contador', monto: 40000 }] },
        { mes: ant + '-01', codlocalidad: 1, gastos: [{ concepto: 'Alquiler', monto: 300000 }, { concepto: 'Luz', monto: 18000 }] }]
    };
    window.__guardado = null;
    const sel = (t) => { const q = { _eq: null, select() { return q; }, eq(k, v) { q._eq = v; return q; }, like() { return q; }, gte() { return q; }, lt() { return q; }, order() { return q; }, limit() { return q; }, in() { return q; },
      upsert(rows) { window.__guardado = rows; q._up = rows; return q; },
      then(res) { const d = t === 'conta_equilibrio' ? (q._up || filas[q._eq] || []) : []; return Promise.resolve({ data: d, error: null }).then(res); } }; return q; };
    supabaseClient.from = (t) => sel(t);
    supabaseClient.rpc = (n, a) => {
      if (n === 'estado_mensual_cat') return Promise.resolve({ data: a.p_localidad === 1 ? [{ categoria: 'X', venta: 900000, costo: 600000, lineas: 10 }] : [], error: null });
      if (n === 'ventas_diarias_vendedor') return Promise.resolve({ data: [
        { fecha: ant + '-05', codlocalidad: 1, codempleado: '697', nombre: 'ESTHER', venta: 400000 },
        { fecha: ant + '-05', codlocalidad: 1, codempleado: '748', nombre: 'MICHELLE', venta: 300000 },
        { fecha: ant + '-06', codlocalidad: 1, codempleado: '999', nombre: 'PERDIDA', venta: 1000 },
        { fecha: ant + '-06', codlocalidad: 1, codempleado: '750', nombre: 'LORIBEL', venta: 5000 }], error: null });
      if (n === 'contribucion_vendedor') return Promise.resolve({ data: [
        { codlocalidad: 1, codempleado: '697', venta: 5048790, costo: 3146669 },
        { codlocalidad: 1, codempleado: '748', venta: 3079479, costo: 2091925 },
        { codlocalidad: 1, codempleado: '750', venta: 73055, costo: 59347 },
        { codlocalidad: 1, codempleado: '999', venta: 10000, costo: 9900 },
        { codlocalidad: 1, codempleado: '555', venta: 200000, costo: 100000 }], error: null });
      if (n === 'conta_equilibrio_guardar_captura') { window.__guardado = a.p_filas; return Promise.resolve({ data: a.p_filas.map(f => Object.assign({ actualizado_en: new Date().toISOString() }, f)), error: null }); }
      return Promise.resolve({ data: [], error: null });
    };
    window.confirmar = async () => true;
    nav('contabilidad'); await w(400); contaTab('equilibrio'); await w(1500); BayolEquilibrio.tab(1); await w(800);
    const G = BayolEquilibrio._gan(1);
    const cont = document.getElementById('conta-equilibrio');
    const sec = cont.querySelector('.pe-gan'), btn = sec && sec.querySelector('.pe-gan-ok');
    const o = { G: G && { base: G.base, vars: G.vars, otros: Math.round(G.otros.parte), lista: G.lista.map(e => ({ cod: e.cod, pp: Math.round(e.partePct * 1000) / 10, mc: Math.round(e.mc * 10000) / 100, meta: e.meta, motivo: e.motivo, mmin: e.mmin && Math.round(e.mmin * 1000) / 10 })) },
      txt: sec ? sec.innerText : '', btn: btn ? [Math.round(btn.getBoundingClientRect().width), Math.round(btn.getBoundingClientRect().height)] : null,
      ph: [...cont.querySelectorAll('.pe-g-m')].map(i => i.placeholder), labels: sec ? [...sec.querySelectorAll('tbody td')].every(td => td.dataset.label) : false,
      sw: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    if (btn) { btn.scrollIntoView({ block: 'center' }); }
    return o;
  });
  const L = r.G ? r.G.lista : [];
  const e697 = L.find(e => e.cod === '697'), e748 = L.find(e => e.cod === '748');
  c('base = gastos estimados (Alquiler 300,000 del mes anterior + Luz 20,000 + Contador 40,000 común)', r.G && Math.round(r.G.base) === 360000, r.G && r.G.base);
  c('variables 2.5 % (tarjeta 3 % × 50 % + garantías 1 %)', r.G && Math.abs(r.G.vars - 0.025) < 1e-9, r.G && r.G.vars);
  c('Loribel (750) no lleva meta', !L.some(e => e.cod === '750'), L.map(e => e.cod));
  // Aporte = venta − costo − 2.5 % de variables. Loribel (750) no lleva meta pero su aporte paga su parte («Sin meta»).
  const ap = (v, cst) => v - cst - v * 0.025, a697 = ap(5048790, 3146669), a748 = ap(3079479, 2091925), a750 = ap(73055, 59347), sum = a697 + a748 + a750;
  const pp = (a) => Math.round(a / sum * 1000) / 10;
  c('Esther, Michelle y «Sin meta» (Loribel) reparten los gastos según su aporte', e697 && e748 && e697.pp === pp(a697) && e748.pp === pp(a748) && r.G.otros === Math.round(360000 * a750 / sum), [e697 && e697.pp, e748 && e748.pp, pp(a697), pp(a748), r.G.otros]);
  c('meta = parte ÷ margen, redondeada a mil', e697 && e697.meta === Math.ceil(360000 * a697 / sum / (a697 / 5048790) / 1000) * 1000 && e748 && e748.meta === Math.ceil(360000 * a748 / sum / (a748 / 3079479) / 1000) * 1000, [e697 && e697.meta, e748 && e748.meta]);
  c('margen negativo: sin meta y con motivo', (L.find(e => e.cod === '999') || {}).meta == null && /no cubre/.test((L.find(e => e.cod === '999') || {}).motivo || ''), L.find(e => e.cod === '999'));
  c('no vendió el mes pasado: sin parte', (L.find(e => e.cod === '555') || {}).meta == null && /mes pasado/.test((L.find(e => e.cod === '555') || {}).motivo || ''), L.find(e => e.cod === '555'));
  c('aviso de gastos estimados en el panel', /estimados/.test(r.txt), r.txt.slice(0, 200));
  c('renglón en blanco muestra «≈ 300,000 (mes anterior)»', r.ph.some(x => /300,000 \(mes anterior\)/.test(x)), r.ph);
  c('botón «Aprobar metas del mes» de 54 px', r.btn && r.btn[1] >= 54, r.btn);
  c('tabla con nombre en cada dato (celular)', r.labels, r.labels);
  c('sin desplazamiento horizontal', r.sw <= 1, r.sw);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/meta-ganancia-${W}.png`, fullPage: false });
  if (W === 1280) {
    const a = await p.evaluate(async () => {
      const w = ms => new Promise(s => setTimeout(s, ms));
      document.querySelector('#conta-equilibrio .pe-gan-ok').click(); await w(900);
      const g = window.__guardado && window.__guardado.find(f => f.codlocalidad === 1), v = g && g.variables;
      const cg = (() => { const sec = document.querySelector('#conta-equilibrio .pe-alerta'); return sec ? sec.innerText : ''; })();
      return { mes: g && g.mes, cod: g && g.codlocalidad, meta: v && v.meta, vp: v && v.vend_pct, met: v && v.vend_metodo, gastos: g && g.gastos, alerta: cg };
    });
    c('aprobar guarda la tienda con meta = suma de metas (no tenía meta)', a.cod === 1 && a.meta > 0 && a.met && a.met.tipo === 'ganancia', a);
    c('vend_pct = meta de cada una ÷ meta de la tienda', a.vp && Math.abs(a.vp['697'] / 100 * a.meta - a.met.metas['697']) < 1, a.vp);
    c('los gastos estimados NO se guardan (Alquiler sigue en blanco)', a.gastos && a.gastos[0].monto === '', a.gastos);
    c('tras aprobar no sale «les faltan … al mes»', !/les faltan/.test(a.alerta), a.alerta);
    const z = await p.evaluate(async () => {
      const w = ms => new Promise(s => setTimeout(s, ms));
      // Mes siguiente sin guardar: falla el guardado y no debe quedar «aprobado».
      const rpc0 = supabaseClient.rpc; supabaseClient.rpc = (n, a) => n === 'conta_equilibrio_guardar_captura' ? Promise.resolve({ data: null, error: { message: 'caída' } }) : rpc0(n, a);
      
      const G0 = BayolEquilibrio._gan(1); const f0 = G0.aprobada && G0.aprobada.fecha;
      document.querySelector('#conta-equilibrio .pe-gan-ok').click(); await w(900);
      const G1 = BayolEquilibrio._gan(1); supabaseClient.rpc = rpc0;
      return { antes: f0, despues: G1.aprobada && G1.aprobada.fecha, mismo: JSON.stringify(G1.aprobada) === JSON.stringify(G0.aprobada) };
    });
    c('si el guardado falla, se deshace (no queda aprobado de más)', z.mismo, z);
  }
  c('sin errores de JavaScript', errs.length === 0, errs);
  await ctx.close(); }
 await b.close(); console.log(fallos ? fallos + ' fallo(s)' : 'Todo bien'); process.exit(fallos ? 1 : 0); })();
