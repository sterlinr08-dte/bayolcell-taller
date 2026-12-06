// 30-nov-2026 · Punto de equilibrio: comisiones anotadas (sin 1 %), claves que siguen al texto, «Falta anotar»,
// metas que cuadran a 100 % y vista compacta. Datos inventados.
// Correr: node scripts/pruebas/equilibrio-mejoras.cjs [carpeta-capturas]
// (sirve los archivos del repo por ruta interna; no necesita servidor). CHROMIUM=/ruta para otro navegador.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const B = __dirname, RAIZ = path.resolve(B, '..', '..'), SHOTS = process.argv[2] || '';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const mes = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
const ant = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
const G = (c, m, k) => ({ concepto: c, monto: m, ...(k ? { clave: k } : {}) });
const V = { tarjeta_pct: 3, tarjeta_parte: 50, comision_pct: 1, garantias_pct: 1 };
const FILAS = [
  { mes: mes + '-01', codlocalidad: 0, gastos: [G('Contadora', 10000)], variables: { base: 'anterior', itbis_pct: 0 }, reparto: 'venta', reparto_pct: {} },
  { mes: mes + '-01', codlocalidad: 1, gastos: [G('Alquiler', 50000), G('Luz (Edenorte)', 20000), G('Nómina de la tienda (sueldos)', 200000, 'nomina'), G('TSS patronal', 32580, 'tss'), G('COMISIONES 1RA QUINCENA', 8000)], variables: { ...V, meta: 1000000, vend_pct: { 11: 92, 22: 40, 33: 0 } }, dias_habiles: 26 },
  // Moca: «Provisión de regalía» reescrito como comisiones (la clave vieja era regalía)
  { mes: mes + '-01', codlocalidad: 4, gastos: [G('Alquiler', 20000), G('COMISIONES A LA PRIMERA QUINCENA', 600, 'regalia')], variables: { ...V, meta: 400000 }, dias_habiles: 26 },
  { mes: mes + '-01', codlocalidad: 7, gastos: [G('Alquiler', 15000), G('Luz (Edenorte)', 9000), G('Nómina de la tienda (sueldos)', 60000, 'nomina'), G('TSS patronal', 9774, 'tss'), G('Comisiones de vendedores', 3000)], variables: { ...V, meta: 600000 }, dias_habiles: 30 }
];
const VENTAS = { 1: [900000, 600000], 4: [300000, 230000], 7: [500000, 380000] };
const DIARIO = [11, 22, 33].map((e, i) => ({ fecha: mes + '-01', codlocalidad: 1, codempleado: String(e), nombre: ['ANA', 'LUISA', null][i], venta: [300000, 200000, 1000][i] }));
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); let fallos = 0;
  for (const [W, H] of [[390, 844], [1280, 900]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: H } });
    await ctx.addInitScript(() => { try { localStorage.setItem('bc_sin_off', '1'); } catch (e) {} });
    await ctx.route(/^http:\/\/bc\.local\//, r => { const f = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname)); if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/^https?:\/\/(?!bc\.local)/, r => { const u = r.request().url(); if (/supabase-js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(B + '/supabase-stub.js', 'utf8') }); if (/supabase\.co/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); r.fulfill({ status: 200, contentType: /css/.test(u) ? 'text/css' : 'application/javascript', body: '' }); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
    await p.goto('http://bc.local/taller.html', { waitUntil: 'load', timeout: 120000 }); await p.waitForTimeout(3500);
    await p.evaluate(async ({ FILAS, VENTAS, DIARIO, mes }) => { const w = ms => new Promise(r => setTimeout(r, ms)); window.w = w;
      sessionUser = { id: 'a1', nombre: 'Admin', usuario: 'admin', rol: 'admin', _tipo: 'usuario' }; isAdminUser = () => true;
      document.body.classList.add('logged-in'); document.getElementById('app').style.display = 'block'; document.getElementById('login').style.display = 'none'; document.getElementById('appLoader').style.display = 'none';
      const mk = fn => { const a = []; const q = new Proxy(function () {}, { get: (t, k) => k === 'then' ? res => setTimeout(() => res({ data: fn(a), error: null }), 10) : (...x) => { a.push([k, x]); return q; } }); return q; };
      // Nómina inventada: 2 quincenas; Moca 2 personas (20,000 + 15,000 por quincena, 1,000 descontado), uno sin tienda según window.__sinTienda
      const EMP = () => [{ id: 'e1', departamento: 'Moca' }, { id: 'e2', departamento: 'MOCA' }, { id: 'e3', departamento: window.__sinTienda ? null : 'Común (oficina)' }];
      const PER = [{ id: 'p1', fecha_inicio: mes + '-01' }, { id: 'p2', fecha_inicio: mes + '-16' }];
      const LIN = ['p1', 'p2'].flatMap(pp => [{ periodo_id: pp, empleado_id: 'e1', nombre: 'ANA', salario_quincenal: 20000, dias_descontado: pp === 'p2' ? 1000 : 0 }, { periodo_id: pp, empleado_id: 'e2', nombre: 'LUIS', salario_quincenal: 15000, dias_descontado: 0 }, { periodo_id: pp, empleado_id: 'e3', nombre: 'RR HH', salario_quincenal: 12000, dias_descontado: 0 }]);
      supabaseClient.from = tb => mk(a => { const e = a.find(x => x[0] === 'eq');
        if (tb === 'nomina_periodos') return PER; if (tb === 'nomina_lineas') return LIN; if (tb === 'nomina_empleados') return EMP();
        return tb === 'conta_equilibrio' && e && e[1][1] === mes + '-01' ? JSON.parse(JSON.stringify(FILAS)) : []; });
      supabaseClient.rpc = (n, x) => mk(() => n === 'estado_mensual_cat' ? (x.p_ini.slice(0, 7) === mes ? (VENTAS[x.p_localidad] ? [{ venta: VENTAS[x.p_localidad][0], costo: VENTAS[x.p_localidad][1] }] : []) : [{ venta: 1, costo: 0 }]) : n === 'ventas_diarias_vendedor' ? DIARIO : []);
      nav('contabilidad'); await w(400); contaTab('equilibrio'); await w(1500);
    }, { FILAS, VENTAS, DIARIO, mes });
    const c = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FALLO') + ` [${W}] ${n}` + (d !== undefined ? ' · ' + JSON.stringify(d) : '')); if (!ok) fallos++; };
    const ev = fn => p.evaluate(fn);
    // 1. Comisiones: el 1 % guardado ya no se resta (margen de contribución = margen bruto − garantías − tarjeta)
    let r = await ev(() => { const t = document.querySelectorAll('#pe_contenido .pe-tab'); t[1].click(); return new Promise(res => setTimeout(() => res(document.querySelector('#peResumen .pe-res-h span').textContent), 400)); });
    // Santiago: vn 900k, costo 600k → mb 33.33 %; variables 1 % garantías + 1.5 % tarjeta = 2.5 % → mc 30.83 %.
    // Fijos 310,580 + comunes 10,000 / 3 (mes anterior igual en las 3) = 313,913 → pe 1,018,097 → 88.4 %. Con el 1 % viejo: mc 29.83 % → 85.5 %.
    c('comisión 1 % ya no se resta (Santiago 88.4 %)', /88[.,]4/.test(r), r);
    // 2. Moca: la fila de comisiones deja de ser «regalía»; «Calcular TSS y regalía» no la pisa
    r = await ev(async () => { const t = document.querySelectorAll('#pe_contenido .pe-tab'); t[2].click(); await w(300); const st = BayolEquilibrio._estado(); const g = st.filas[4].gastos[1]; BayolEquilibrio._n(4); await w(100); return { clave: g.clave, monto: st.filas[4].gastos[1].monto }; });
    c('Moca: comisiones ya no es regalía y no se pisa', r.clave === 'comisiones' && r.monto === 600, r);
    // 3. Falta anotar: Moca sin Luz, Nómina, TSS → chips; tocar Luz agrega el concepto y lleva el cursor
    r = await ev(async () => { const chips = [...document.querySelectorAll('#peResumen .pe-falta-c')].map(b => b.textContent);
      const prov = !!document.querySelector('#peResumen .pe-prov'); document.querySelector('#peResumen .pe-falta-c').click(); await w(300);
      const el = document.activeElement; const alto = Math.min(...[...document.querySelectorAll('.pe-falta-c')].map(b => b.getBoundingClientRect().height));
      return { chips, prov, foco: el && el.getAttribute('aria-label'), alto }; });
    c('Moca: falta Luz, Nómina (traer de Nómina) y TSS + «provisional»', r.chips.join() === 'Luz,Nómina · traer RD$ 69 mil,TSS' && r.prov, r);
    c('tocar «Luz» agrega el gasto y pone el cursor', /Luz/.test(r.foco || ''), r.foco);
    c('chips de 44 px o más', r.alto >= 44, r.alto);
    // 3b. Nómina: un toque trae el bruto (20,000×2 − 1,000 + 15,000×2 = 69,000) y calcula TSS (16.29 %)
    r = await ev(async () => { document.querySelectorAll('#pe_contenido .pe-tab')[2].click(); await w(300); document.querySelector('#peResumen .pe-falta-nom').click(); await w(200);
      const g = BayolEquilibrio._estado().filas[4].gastos; const nom = g.find(x => x.clave === 'nomina'), tss = g.find(x => x.clave === 'tss');
      return { nom: nom && nom.monto, est: nom && nom.captura && nom.captura.estado, tss: tss && tss.monto, quedan: [...document.querySelectorAll('#peResumen .pe-falta-c')].map(b => b.textContent) }; });
    c('traer de Nómina: 69,000 estimado y TSS 11,240.10', r.nom === 69000 && r.est === 'estimado' && r.tss === 11240.1 && r.quedan.join() === 'Luz', r);
    // 3c. Un empleado sin tienda: no se ofrece traer y se avisa
    r = await ev(async () => { window.__sinTienda = 1; BayolEquilibrio._estado().sucio = false; await BayolEquilibrio.recargar(); await w(600); document.querySelectorAll('#pe_contenido .pe-tab')[2].click(); await w(300);
      const t = (document.querySelector('#peResumen .pe-falta-n') || {}).textContent || ''; const nom = !!document.querySelector('#peResumen .pe-falta-nom'); window.__sinTienda = 0; await BayolEquilibrio.recargar(); await w(600); return { t, nom }; });
    c('empleado sin tienda: aviso y sin botón de traer', /1 empleado de Nómina sin tienda \(RR HH\)/.test(r.t) && !r.nom, r);
    // Navarrete completo: sin recuadro ni «provisional»
    r = await ev(async () => { document.querySelectorAll('#pe_contenido .pe-tab')[3].click(); await w(300); return { falta: !!document.querySelector('#peResumen .pe-falta'), prov: !!document.querySelector('#peResumen .pe-prov') }; });
    c('Navarrete con todo anotado: sin «Falta anotar»', !r.falta && !r.prov, r);
    // 4. Metas de vendedores (dueño, 06-dic-2026, opción A): no tienen que sumar 100 %; entre todas deben cubrir los gastos.
    //    Las guardadas suman 132 % (92 + 40 + 0): sin «Cuadrar a 100 %»; cambiar una no mueve las demás.
    r = await ev(async () => { document.querySelectorAll('#pe_contenido .pe-tab')[1].click(); await w(300);
      const cuadrar = /Cuadrar a 100/.test(document.getElementById('peResumen').innerText);
      BayolEquilibrio._vp(1, '11', 300); BayolEquilibrio._vp(1, '22', 300); await w(150);
      const v1 = { ...BayolEquilibrio._estado().filas[1].variables.vend_pct }, alerta1 = !!document.querySelector('#peResumen .pe-per .pe-alerta');
      BayolEquilibrio._vs(1); await w(300); const hoja1 = (document.querySelector('#peVendSheet') || {}).innerText || ''; BayolEquilibrio._vc(); await w(300);
      BayolEquilibrio._vp(1, '11', 5); await w(100); const v2 = { ...BayolEquilibrio._estado().filas[1].variables.vend_pct };
      BayolEquilibrio._vp(1, '22', 5); await w(150);
      const al = document.querySelector('#peResumen .pe-per .pe-alerta'), alerta2 = al ? al.innerText : '';
      BayolEquilibrio._vs(1); await w(300); const hoja2 = (document.querySelector('#peVendSheet') || {}).innerText || ''; BayolEquilibrio._vc(); await w(300);
      return { cuadrar, v1, alerta1, hoja1, v2, alerta2, hoja2 }; });
    c('sin «Cuadrar a 100 %» aunque sumen 132 %', !r.cuadrar, r.cuadrar);
    c('se aceptan metas de más de 100 % (300 + 300)', r.v1[11] === 300 && r.v1[22] === 300, r.v1);
    c('cambiar una meta no mueve las demás', r.v2[11] === 5 && r.v2[22] === 300 && r.v2[33] === 0, r.v2);
    c('metas altas: «Entre todas» RD$6,000,000 y «Cubren los gastos», sin aviso', !r.alerta1 && /Entre todas: RD\$\s?6,000,000/.test(r.hoja1) && /Cubren los gastos: la tienda debe vender RD\$/.test(r.hoja1), r.hoja1.slice(0, 200));
    c('metas bajas (5 + 5): aviso «Entre todas no cubren los gastos» y «Faltan» en la hoja', /Para pagar los gastos la tienda debe vender RD\$\s?[\d,.]+\. Entre todas les faltan RD\$\s?[\d,.]+ al mes/.test(r.alerta2) && /Faltan RD\$\s?[\d,.]+: la tienda debe vender RD\$\s?[\d,.]+ para pagar los gastos/.test(r.hoja2), { a: r.alerta2, h: r.hoja2.slice(0, 200) });
    // La meta en pesos de cada vendedora no cambia al cambiar la meta de la tienda; sin equilibrio calculable, aviso neutro.
    r = await ev(async () => { BayolEquilibrio._vm(1, '11', '920000'); BayolEquilibrio._vm(1, '22', '400000'); await w(100);
      const pesos = () => { const f = BayolEquilibrio._estado().filas[1].variables; return [11, 22].map(k => Math.round(f.meta * f.vend_pct[k] / 100)); };
      const a = pesos(); BayolEquilibrio._mt(1, '2000000'); await w(150); const b = pesos(); BayolEquilibrio._mt(1, ''); await w(100); BayolEquilibrio._mt(1, '1000000'); await w(150); const c2 = pesos();
      const nula = BayolEquilibrio._cubre({ meta: 1000000, pe: null, peCaja: null }, [{ pct: 50 }]), caja = BayolEquilibrio._cubre({ meta: 1000000, pe: 400000, peCaja: 900000 }, [{ pct: 80 }]);
      return { a, b, c2, nula, caja }; });
    c('pesos de las vendedoras fijos al cambiar la meta de la tienda (1M → 2M → vacía → 1M)', JSON.stringify(r.a) === '[920000,400000]' && JSON.stringify(r.b) === '[920000,400000]' && JSON.stringify(r.c2) === '[920000,400000]', r);
    c('sin equilibrio calculable: «aún no se puede saber», no aprueba', r.nula.nula && !r.nula.ok, r.nula);
    c('con préstamo usa la misma base que la meta sugerida (peCaja)', r.caja.pe === 900000 && !r.caja.ok && r.caja.falta === 100000, r.caja);
    if (SHOTS) { await ev(async () => { BayolEquilibrio._vp(1, '11', 92); BayolEquilibrio._vp(1, '22', 40); await w(100); BayolEquilibrio._vs(1); await w(400); }); await p.screenshot({ path: `${SHOTS}/metas-hoja-${W}.png` }); await ev(async () => { BayolEquilibrio._vc(); await w(300); }); }
    // 5. Vista compacta: 4 cifras arriba, resto plegado; sin scroll horizontal
    r = await ev(() => { const k4 = document.querySelectorAll('#peResumen .pe-kpis4 .pe-kpi').length, mas = document.querySelector('#peResumen details.pe-mas');
      const e = document.documentElement; return { k4, mas: !!mas, abierto: mas && mas.open, sw: e.scrollWidth - e.clientWidth }; });
    c('4 cifras clave + «Más cifras y gráficas» cerrado', r.k4 === 4 && r.mas && !r.abierto, r);
    c('sin desplazamiento horizontal', r.sw <= 1, r.sw);
    r = await ev(async () => { localStorage.setItem('bc_pe_compacto_off', '1'); BayolEquilibrio._pintar(); await w(100); const n = document.querySelectorAll('#peResumen .pe-kpis4').length; localStorage.removeItem('bc_pe_compacto_off'); BayolEquilibrio._pintar(); return n; });
    c('apagado con bc_pe_compacto_off vuelve la vista de antes', r === 0, r);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/mejoras-${W}.png`, fullPage: true });
    c('sin errores de JavaScript', !errs.length, errs);
  }
  await b.close(); console.log(fallos ? `\n${fallos} FALLO(S)` : '\nTodo bien'); process.exit(fallos ? 1 : 0);
})();
