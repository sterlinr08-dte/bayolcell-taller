/* BAYOL CELL · Ventas por vendedora desde Info Plus (dueño, 05-dic-2026: «la 1 y la 4»;
   «Esther es la vendedora y Yeilin la cajera; quien comisiona es la vendedora»; «concéntrate más en la PC»).
   Pantalla «Ventas por vendedora» en ADMINISTRACIÓN (solo administrador). SOLO LECTURA.
   Fuente (05-dic, dueño «Usar las que ya hay»): la copia de Info Plus que ya existe (infoplus_ventas, cada hora) vía RPC
   ventas_vendedora_detalle — la misma de Punto de equilibrio y las metas. Las devoluciones son los renglones «CN».
   Metas: RPC meta_vendedoras_hoy (las de Punto de equilibrio, por quincena). El aviso por WhatsApp lo manda Muse
   (dueño, 05-dic: «No hagas plantillas, Muse se encarga de enviar»): aquí no se envía nada.
   · Vendedora = codempleado de la factura (no la cajera).
   · Venta = precio × cantidad por renglón; costo y ganancia de Info Plus.
   · Devoluciones (notas de crédito) se restan a la vendedora de la factura original, en su tienda y categoría.
   · Filtros: período (hoy, semana, mes, mes pasado, fechas), sucursal y categoría. Toque una vendedora para ver el detalle.
   Diseñada para PC (tabla ancha); en celular la tabla se desliza de lado.
   Apagar: localStorage bc_ventas_off='1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_ventas_off') === '1') return; } catch (e) {}
  var doc = document;
  var st = { datos: null, cargando: false, error: '', per: 'mes', desde: '', hasta: '', suc: '', cat: '', abierto: {}, metas: null, com: null };
  var SUCS = { '1': 'Santiago', '4': 'Moca', '7': 'Navarrete' };
  // Nombres de respaldo (dueño, 07-nov-2026; los mismos de conta-equilibrio.js) cuando el código no está enlazado a un empleado.
  var NOMBRES_IP = { '697': 'Esther Reyes', '750': 'Loribel Ventura', '249': 'Loribel Ventura', '6': 'Esterlin Espinal' };
  var PER = [{ k: 'hoy', n: 'Hoy' }, { k: 'semana', n: 'Esta semana' }, { k: 'mes', n: 'Este mes' }, { k: 'mesant', n: 'Mes pasado' }];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rd(n) { try { return money(n); } catch (e) { return 'RD$ ' + Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); } }
  function pct(a, b) { return b ? (Math.round(a * 1000 / b) / 10).toLocaleString('es-DO') + '%' : '—'; }
  // Mismo permiso que Punto de equilibrio (conta-base.js: admin, dueño o «contabilidad_ver»).
  function esAdmin() { try { return window.BayolConta && window.BayolConta.puede ? window.BayolConta.puede() : (typeof isAdminUser === 'function' && isAdminUser()); } catch (e) { return false; } }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function fechaRD(f) { var p = String(f || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : f; }
  function rango(k, hoy) {
    hoy = hoy || new Date(); var d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    if (k === 'hoy') return [iso(d), iso(d)];
    if (k === 'semana') { var l = new Date(d); l.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return [iso(l), iso(d)]; }
    if (k === 'mesant') { var a = new Date(d.getFullYear(), d.getMonth() - 1, 1), b = new Date(d.getFullYear(), d.getMonth(), 0); return [iso(a), iso(b)]; }
    return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), iso(d)];
  }
  function nomSuc(c) { var s = (st.datos && st.datos.sucursales[c]) || ''; return s ? s.replace(/^(OFICINA|LOCALIDAD|SUCURSAL)\s+/i, '') : (c ? 'Sucursal ' + c : '—'); }
  function nomVend(c) { var n = (st.datos && st.datos.vendedores[c]) || ''; return n || (c ? 'Código ' + c : 'Sin vendedora'); }
  function titulo(s) { return String(s || '').toLowerCase().replace(/(^|\s)\S/g, function (x) { return x.toUpperCase(); }); }

  // Cálculo puro (se prueba solo): devuelve filas por vendedora y totales con los filtros puestos.
  function calcular() {
    var D = st.datos; if (!D) return null;
    var por = {}, tot = { facturas: {}, venta: 0, costo: 0, dev: 0, devMargen: 0, devN: 0 };
    function fila(v) { return por[v] || (por[v] = { v: v, facturas: {}, venta: 0, costo: 0, dev: 0, devMargen: 0, devN: 0, cats: {}, sucs: {}, docs: {} }); }
    D.lineas.forEach(function (l) {
      if (st.suc && l[4] !== st.suc) return;
      if (st.cat && l[5] !== st.cat) return;
      var f = fila(l[2]); f.facturas[l[0]] = 1; f.venta += l[6]; f.costo += l[7];
      f.cats[l[5]] = (f.cats[l[5]] || 0) + l[6]; f.sucs[l[4]] = (f.sucs[l[4]] || 0) + l[6];
      var dc = f.docs[l[0]] || (f.docs[l[0]] = { id: l[0], fecha: l[1], suc: l[4], cats: {}, venta: 0, costo: 0, dev: false });
      dc.cats[l[5]] = 1; dc.venta += l[6]; dc.costo += l[7];
      tot.facturas[l[0]] = 1; tot.venta += l[6]; tot.costo += l[7];
    });
    var devOk = Array.isArray(D.devoluciones);
    if (devOk) D.devoluciones.forEach(function (d) {
      if (st.suc && d.suc !== st.suc) return;
      if (st.cat && d.cat !== st.cat) return;
      var f = fila(d.vendedora); f.dev += d.monto; f.devMargen += d.margen; f.devN++;
      var k = d.factura + '|' + d.fecha, dd = f.docs[k] || (f.docs[k] = { id: d.factura.replace(/^CN/, ''), fecha: d.fecha, suc: d.suc, cats: {}, venta: 0, costo: 0, dev: true });
      if (d.cat) dd.cats[d.cat] = 1; dd.venta -= d.monto; dd.costo -= (d.monto - d.margen);
      tot.dev += d.monto; tot.devMargen += d.margen; tot.devN++;
    });
    var filas = Object.keys(por).map(function (k) {
      var f = por[k], nf = Object.keys(f.facturas).length;
      f.nFact = nf; f.neta = f.venta - f.dev; f.ganancia = (f.venta - f.costo) - f.devMargen; f.ticket = nf ? f.venta / nf : 0; return f;
    }).sort(function (a, b) { return b.neta - a.neta; });
    tot.nFact = Object.keys(tot.facturas).length; tot.neta = tot.venta - tot.dev; tot.ganancia = (tot.venta - tot.costo) - tot.devMargen;
    return { filas: filas, tot: tot, devOk: devOk };
  }

  // 06-dic-2026 (dueño: cruce de fechas). Cada consulta guarda SUS fechas y un turno; solo la más reciente puede cambiar
  // los datos, el error y el «Cargando». Antes, si se pedía noviembre y enseguida diciembre, la respuesta vieja de noviembre
  // llegaba después y se guardaba con las fechas de la pantalla (diciembre): cifras de noviembre bajo un encabezado de diciembre.
  var turno = 0;
  async function cargar() {
    if (st.per !== 'fechas') { var r0 = rango(st.per); st.desde = r0[0]; st.hasta = r0[1]; }
    var desde = st.desde, hasta = st.hasta, mio = ++turno;
    st.cargando = true; st.error = ''; pintar();
    var datos = null, error = '';
    try {
      var cli = supabaseClient;
      var res = await Promise.all([
        cli.rpc('ventas_vendedora_detalle', { p_ini: desde, p_fin: hasta }),
        cli.from('tecnicos').select('nombre,infoplus_codempleado,activo').not('infoplus_codempleado', 'is', null)
      ]);
      if (res[0].error) throw res[0].error;
      datos = armar(res[0].data || [], (res[1] && !res[1].error && res[1].data) || [], desde, hasta);
    } catch (e) {
      try { logError('Ventas por vendedora', e); } catch (_e) {}
      error = 'No se pudo cargar.';
    }
    if (mio !== turno) return;   // llegó una consulta más nueva: esta (vieja) no toca nada, ni con datos ni con error
    if (datos) { st.datos = datos; st.abierto = {}; } else { st.error = error; st.datos = null; }
    st.cargando = false; pintar();
    cargarMetas();
    cargarComision(mio);
  }
  // Las cifras en pantalla son del período elegido y no hay otra consulta en camino.
  function cifrasAlDia() { var D = st.datos; return !!D && !st.cargando && D.desde === st.desde && D.hasta === st.hasta; }
  // Filas del RPC → forma de la pantalla. Las «CN» (devoluciones) vienen en negativo.
  function armar(rows, tecs, desde, hasta) {
    var vend = {}; Object.keys(NOMBRES_IP).forEach(function (k) { vend[k] = NOMBRES_IP[k]; });
    tecs.slice().sort(function (a, b) { return (a.activo ? 1 : 0) - (b.activo ? 1 : 0); }).forEach(function (t) { if (t.nombre) vend[String(t.infoplus_codempleado)] = t.nombre; });
    var lineas = [], dev = [];
    rows.forEach(function (r) {
      var v = Number(r.venta) || 0, c = Number(r.costo) || 0, suc = String(r.codlocalidad);
      if (/^CN/.test(r.factura)) dev.push({ factura: r.factura, vendedora: r.codempleado, fecha: r.fecha, monto: -v, margen: -(v - c), suc: suc, cat: r.categoria });
      else lineas.push([r.factura, r.fecha, r.codempleado, '', suc, r.categoria, v, c]);
    });
    return { desde: desde, hasta: hasta, vendedores: vend, sucursales: SUCS, lineas: lineas, devoluciones: dev };
  }
  // Metas de la quincena en curso (Punto de equilibrio). Si falla, solo se oculta esa parte.
  // ---------- comisión (dueño, 05/06-dic-2026) ----------
  // Base = ventas al contado (facturas CO) − sus devoluciones (CN de una CO) + ingresos (cobros de ventas a crédito,
  // api/ingreso) de la vendedora que VENDIÓ. El % lo pone el dueño a mano por mes (tabla vendedoras_comision).
  // No usa los filtros de tienda ni categoría: los cobros de Info Plus no traen tienda.
  function mesDe(f) { return String(f || '').slice(0, 7) + '-01'; }
  async function cargarComision(mio) {
    if (mio == null) mio = turno;
    var desde = st.datos ? st.datos.desde : st.desde, hasta = st.datos ? st.datos.hasta : st.hasta;
    st.com = { cargando: true, cobros: null, error: '', pct: null, mes: mesDe(desde), msg: '' }; pintar();
    try {
      var r = await Promise.all([
        supabaseClient.functions.invoke('infoplus-ingresos', { body: { desde: desde, hasta: hasta } }),
        supabaseClient.from('vendedoras_comision').select('pct').eq('mes', mesDe(desde)).maybeSingle()
      ]);
      if (mio !== turno || desde !== st.desde || hasta !== st.hasta) return;   // cambió el período mientras cargaba
      if (r[0].error || !r[0].data || !r[0].data.ok) st.com.error = 'Info Plus no respondió.'; else st.com.cobros = r[0].data.cobros || [];
      st.com.pct = r[1] && !r[1].error && r[1].data ? Number(r[1].data.pct) : null;
    } catch (e) { try { logError('Comisión vendedoras', e); } catch (_e) {} st.com.error = 'No se pudo cargar.'; }
    st.com.cargando = false; pintar();
  }
  function calcularComision() {
    var D = st.datos, C = st.com; if (!D || !C) return null;
    var por = {}; function f(v) { return por[v] || (por[v] = { v: v, contado: 0, devCont: 0, ingresos: 0, nIng: 0, rec: {} }); }
    D.lineas.forEach(function (l) { if (/^CO/.test(l[0])) f(l[2]).contado += l[6]; });
    (D.devoluciones || []).forEach(function (d) { if (/^CNCO/.test(d.factura)) f(d.vendedora).devCont += d.monto; });
    (C.cobros || []).forEach(function (c) { var x = f(c.vendedora); x.ingresos += c.monto; if (!x.rec[c.recibo]) { x.rec[c.recibo] = 1; x.nIng++; } });
    var pct = C.pct, filas = Object.keys(por).map(function (k) { var x = por[k]; x.base = x.contado - x.devCont + x.ingresos; x.com = pct != null && x.v ? x.base * pct / 100 : null; return x; })
      .filter(function (x) { return Math.abs(x.base) > 0.005 || x.contado || x.ingresos; })
      .sort(function (a, b) { return b.base - a.base; });
    var tot = filas.reduce(function (t, x) { t.contado += x.contado; t.devCont += x.devCont; t.ingresos += x.ingresos; t.base += x.base; t.com += x.com || 0; return t; }, { contado: 0, devCont: 0, ingresos: 0, base: 0, com: 0 });
    return { filas: filas, tot: tot, pct: pct };
  }
  function htmlComision() {
    var C = st.com; if (!C || !st.datos) return '';
    var nomMes = new Date(C.mes + 'T12:00:00').toLocaleDateString('es-DO', { month: 'long', year: 'numeric' });
    var cab = '<div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin:18px 0 8px;"><h3 style="margin:0; font-size:16px;">Comisión · ' + esc(nomMes) + '</h3>' +
      '<span style="display:inline-flex; align-items:center; gap:8px;"><input type="text" inputmode="decimal" class="vv-in" id="bcVvPct" aria-label="Porcentaje de comisión" placeholder="%" value="' + (C.pct != null ? esc(String(C.pct)) : '') + '" style="width:110px !important;">' +
      '<span style="font-weight:700;">%</span><button type="button" class="btn btn-light" style="min-height:48px;" data-a="pctGuardar">Guardar</button>' +
      (typeof _iAyuda === 'function' ? _iAyuda('comisionVend') : '') + '</span></div>' + (C.msg ? '<div role="status" style="font-size:13px; color:#334155; margin:-2px 0 8px;">' + esc(C.msg) + '</div>' : '');
    if (C.cargando) return cab + '<div class="card" style="padding:16px; color:#475569;">Cargando cobros…</div>';
    if (C.error) return cab + '<div class="card" style="padding:16px;">' + esc(C.error) + ' <button type="button" class="btn btn-light" style="min-height:44px;" data-a="comRecargar">Reintentar</button></div>';
    var c = calcularComision();
    if (!c.filas.length) return cab + '<div class="card" style="padding:16px;">Sin ventas al contado ni cobros</div>';
    var filas = c.filas.map(function (x) {
      return '<tr><td><b>' + esc(titulo(nomVend(x.v))) + '</b></td><td>' + rd(x.contado) + '</td><td style="color:' + (x.devCont ? '#b91c1c' : '#94a3b8') + ';">' + (x.devCont ? '−' + rd(x.devCont) : '—') + '</td>' +
        '<td>' + rd(x.ingresos) + (x.nIng ? ' <span style="color:#64748b; font-size:12.5px;">(' + x.nIng + ')</span>' : '') + '</td><td><b>' + rd(x.base) + '</b></td>' +
        '<td style="color:#166534; font-weight:800;">' + (x.com != null ? rd(x.com) : '—') + '</td></tr>';
    }).join('');
    var t = c.tot;
    return cab + '<div class="card" style="padding:0; overflow:auto;"><table class="vv-tabla vv-com" style="min-width:860px;"><thead><tr><th>Vendedora</th><th>Contado</th><th>Devol. contado</th><th>Ingresos (cobros)</th><th>Base</th><th>Comisión</th></tr></thead><tbody>' + filas + '</tbody>' +
      '<tfoot><tr><td>Total</td><td>' + rd(t.contado) + '</td><td style="color:#b91c1c;">' + (t.devCont ? '−' + rd(t.devCont) : '—') + '</td><td>' + rd(t.ingresos) + '</td><td>' + rd(t.base) + '</td><td style="color:#166534;">' + (c.pct != null ? rd(t.com) : '—') + '</td></tr></tfoot></table></div>' +
      (c.pct == null ? '<div style="font-size:13px; color:#b45309; margin-top:6px;">Ponga el % del mes</div>' : '');
  }
  async function guardarPct() {
    var el = doc.getElementById('bcVvPct'); if (!el || !st.com) return;
    var v = String(el.value || '').replace(',', '.').replace('%', '').trim(), n = Number(v);
    if (v === '' || !isFinite(n) || n < 0 || n > 100) { st.com.msg = 'Porcentaje no válido'; pintar(); return; }
    try {
      var r = await supabaseClient.from('vendedoras_comision').upsert({ mes: st.com.mes, pct: n, actualizado_en: new Date().toISOString() }, { onConflict: 'mes' });
      if (r && r.error) throw r.error;
      st.com.pct = n; st.com.msg = 'Guardado';
    } catch (e) { try { logError('Guardar % comisión', e); } catch (_e) {} st.com.msg = 'No se pudo guardar'; }
    pintar();
  }

  async function cargarMetas() {
    try {
      var r = await supabaseClient.rpc('meta_vendedoras_hoy', {});
      st.metas = r.error ? null : (r.data || []);
    } catch (e) { st.metas = null; }
    pintar();
  }

  var CSS = '#bcVvCont .vv-chip{min-height:44px;padding:8px 14px;border-radius:22px;border:1px solid #e2e8f0;background:#f8fafc;color:#334155;font-weight:700;font-size:13.5px;cursor:pointer;}' +
    '#bcVvCont .vv-chip[aria-pressed="true"]{background:#0f766e;border-color:#0f766e;color:#fff;}' +
    '#bcVvCont .vv-in{width:auto !important;max-width:100%;min-height:48px;height:48px;font-size:16px;border:1px solid #cbd5e1;border-radius:10px;padding:0 10px;background:#fff;}' +
    '#bcVvCont .vv-tabla{width:100%;border-collapse:collapse;font-size:14px;min-width:1040px;}' +
    '#bcVvCont .vv-tabla th{position:sticky;top:0;background:#f1f5f9;color:#334155;font-size:13px;font-weight:700;text-align:right;padding:10px 9px;border-bottom:1px solid #cbd5e1;white-space:nowrap;}' +
    '#bcVvCont .vv-tabla th:nth-child(-n+2){text-align:left;}' +
    '#bcVvCont .vv-tabla td{padding:0 9px;height:48px;border-bottom:1px solid #eef2f7;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;}' +
    '#bcVvCont .vv-tabla td:nth-child(-n+2){text-align:left;}' +
    '#bcVvCont .vv-fac td,#bcVvCont .vv-fac th{height:40px;font-size:13.5px;}#bcVvCont .vv-fac td:nth-child(3),#bcVvCont .vv-fac th:nth-child(3){text-align:left;}' +
    '#bcVvCont .vv-fila{cursor:pointer;}#bcVvCont .vv-fila:hover td{background:#f8fafc;}' +
    '#bcVvCont .vv-fila:focus-visible{outline:2px solid #0f766e;outline-offset:-2px;}' +
    '#bcVvCont .vv-tabla tfoot td{font-weight:800;background:#f8fafc;border-top:2px solid #cbd5e1;}' +
    '#bcVvCont .vv-det > td{background:#fbfdff;height:auto;padding:10px 12px 14px;white-space:normal;text-align:left;}' +
    '#bcVvCont .vv-barra{height:6px;border-radius:3px;background:#e2e8f0;overflow:hidden;width:44px;flex:none;}#bcVvCont .vv-barra i{display:block;height:100%;background:#0f766e;}';

  function pintar() {
    var cont = doc.getElementById('bcVvCont'); if (!cont) return;
    if (!esAdmin()) { cont.innerHTML = '<div class="card" style="padding:18px;">Sin permiso</div>'; return; }
    if (!doc.getElementById('bcVvCss')) { var s = doc.createElement('style'); s.id = 'bcVvCss'; s.textContent = CSS; doc.head.appendChild(s); }
    var chips = PER.map(function (p) { return '<button type="button" class="vv-chip" data-per="' + p.k + '" aria-pressed="' + (st.per === p.k) + '">' + p.n + '</button>'; }).join('');
    var D = st.datos, sucs = D ? Object.keys(D.lineas.reduce(function (o, l) { o[l[4]] = 1; return o; }, {})).sort() : [];
    var cats = D ? Object.keys(D.lineas.reduce(function (o, l) { o[l[5]] = 1; return o; }, {})).sort() : [];
    var barra =
      '<div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:10px;">' + chips +
        '<span style="display:inline-flex; gap:6px; align-items:center; margin-left:4px;">' +
          '<input type="date" class="vv-in" id="bcVvDesde" aria-label="Desde" value="' + esc(st.desde) + '">' +
          '<span style="color:#64748b;">a</span>' +
          '<input type="date" class="vv-in" id="bcVvHasta" aria-label="Hasta" value="' + esc(st.hasta) + '">' +
          '<button type="button" class="btn btn-light" style="min-height:48px;" data-a="fechas">Ver</button></span>' +
      '</div>' +
      '<div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:12px;">' +
        '<select class="vv-in" id="bcVvSuc" aria-label="Sucursal"><option value="">Todas las sucursales</option>' + sucs.map(function (c) { return '<option value="' + esc(c) + '"' + (c === st.suc ? ' selected' : '') + '>' + esc(titulo(nomSuc(c))) + '</option>'; }).join('') + '</select>' +
        '<select class="vv-in" id="bcVvCat" aria-label="Categoría"><option value="">Todas las categorías</option>' + cats.map(function (c) { return '<option' + (c === st.cat ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' +
        '<span style="flex:1;"></span>' +
        '<span style="font-size:13px; color:#475569;">' + (D ? 'Info Plus · ' + esc(fechaRD(D.desde)) + (D.desde !== D.hasta ? ' a ' + esc(fechaRD(D.hasta)) : '') : '') + '</span>' +
        '<button type="button" class="btn btn-light" style="min-height:44px;" data-a="recargar"' + (st.cargando ? ' disabled' : '') + '><i class="ti ti-refresh"></i> ' + (st.cargando ? 'Cargando…' : 'Actualizar') + '</button>' +
        '<button type="button" class="btn btn-light" style="min-height:44px;" data-a="imprimir"' + (cifrasAlDia() ? '' : ' disabled') + '><i class="ti ti-printer"></i> Imprimir</button>' +
      '</div>';
    if (st.cargando && !D) { cont.innerHTML = barra + '<div class="card" style="padding:24px; text-align:center; color:#475569;">Cargando…</div>'; enlazar(cont); return; }
    if (st.error && !D) { cont.innerHTML = barra + '<div class="card" style="padding:18px;">' + esc(st.error) + ' <button type="button" class="btn btn-light" style="min-height:44px;" data-a="recargar">Reintentar</button></div>'; enlazar(cont); return; }
    if (!D) { cont.innerHTML = barra; enlazar(cont); return; }
    var c = calcular(), t = c.tot;
    var tarjeta = function (tt, v, sub, col) { return '<div style="flex:1; min-width:170px; background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:12px 14px;"><div style="font-size:13px; color:#475569; font-weight:700;">' + tt + '</div><div style="font-size:22px; font-weight:800; color:' + (col || '#0f172a') + ';">' + v + '</div>' + (sub ? '<div style="font-size:12.5px; color:#475569;">' + sub + '</div>' : '') + '</div>'; };
    var maxNeta = c.filas.reduce(function (m, f) { return Math.max(m, f.neta); }, 0);
    var filas = c.filas.map(function (f, i) {
      var ab = !!st.abierto[f.v];
      var det = '';
      if (ab) {
        var lista = function (obj, nombre) { return Object.keys(obj).sort(function (a, b) { return obj[b] - obj[a]; }).map(function (k) { return '<div style="display:flex; justify-content:space-between; gap:16px; padding:4px 0; border-bottom:1px solid #f1f5f9;"><span>' + esc(nombre(k)) + '</span><b style="font-variant-numeric:tabular-nums;">' + rd(obj[k]) + ' <span style="color:#64748b; font-weight:600;">· ' + pct(obj[k], f.venta) + '</span></b></div>'; }).join(''); };
        det = '<tr class="vv-det"><td colspan="11"><div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:18px; max-width:900px;">' +
          '<div><div style="font-weight:800; margin-bottom:4px;">Por categoría</div>' + lista(f.cats, function (k) { return k; }) + '</div>' +
          '<div><div style="font-weight:800; margin-bottom:4px;">Por sucursal</div>' + lista(f.sucs, function (k) { return titulo(nomSuc(k)); }) + '</div>' +
          '<div><div style="font-weight:800; margin-bottom:4px;">Promedio</div><div style="padding:4px 0;">Por factura: <b>' + rd(f.ticket) + '</b></div>' + (f.devN ? '<div style="padding:4px 0;">Devoluciones: <b>' + f.devN + '</b> · ' + rd(f.dev) + '</div>' : '') + '</div>' +
        '</div>' + tablaFacturas(f) + '</td></tr>';
      }
      return '<tr class="vv-fila" tabindex="0" role="button" aria-expanded="' + ab + '" data-v="' + esc(f.v) + '">' +
        '<td style="color:#64748b; width:36px;">' + (i + 1) + '</td>' +
        '<td><b>' + esc(titulo(nomVend(f.v))) + '</b></td>' +
        '<td>' + f.nFact + '</td><td>' + rd(f.venta) + '</td>' +
        '<td style="color:' + (f.dev ? '#b91c1c' : '#94a3b8') + ';">' + (c.devOk ? (f.dev ? '−' + rd(f.dev) : '—') : '—') + '</td>' +
        '<td><b>' + rd(f.neta) + '</b></td><td style="color:#475569;">' + rd(f.costo) + '</td>' +
        '<td style="color:#166534; font-weight:700;">' + rd(f.ganancia) + '</td><td>' + pct(f.ganancia, f.neta) + '</td>' +
        '<td>' + rd(f.ticket) + '</td>' +
        '<td><span style="display:inline-flex; align-items:center; gap:8px;"><span class="vv-barra"><i style="width:' + (maxNeta > 0 ? Math.max(0, Math.round(f.neta * 100 / maxNeta)) : 0) + '%"></i></span>' + pct(f.neta, t.neta) + '</span></td></tr>' + det;
    }).join('');
    cont.innerHTML = barra +
      '<div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px;">' +
        tarjeta('Venta neta', rd(t.neta), t.nFact + ' facturas') +
        tarjeta('Ganancia', rd(t.ganancia), pct(t.ganancia, t.neta) + ' de margen', '#166534') +
        tarjeta('Promedio por factura', rd(t.nFact ? t.venta / t.nFact : 0), '') +
        tarjeta('Devoluciones', rd(t.dev), t.devN + (t.devN === 1 ? ' nota' : ' notas'), '#b91c1c') +
      '</div>' +
      (c.filas.length ?
        '<div class="card" style="padding:0; overflow:auto;"><table class="vv-tabla"><thead><tr><th>#</th><th>Vendedora</th><th>Facturas</th><th>Venta</th><th>Devol.</th><th>Venta neta</th><th>Costo</th><th>Ganancia</th><th>Margen</th><th>Prom. factura</th><th>Del total</th></tr></thead><tbody>' + filas + '</tbody>' +
        '<tfoot><tr><td></td><td>Total</td><td>' + t.nFact + '</td><td>' + rd(t.venta) + '</td><td style="color:#b91c1c;">' + (c.devOk && t.dev ? '−' + rd(t.dev) : '—') + '</td><td>' + rd(t.neta) + '</td><td>' + rd(t.costo) + '</td><td style="color:#166534;">' + rd(t.ganancia) + '</td><td>' + pct(t.ganancia, t.neta) + '</td><td>' + rd(t.nFact ? t.venta / t.nFact : 0) + '</td><td>100%</td></tr></tfoot></table></div>'
        : '<div class="card" style="padding:16px;">Sin ventas</div>') +
      htmlComision() + htmlMetas();
    enlazar(cont);
  }

  // Lista de facturas de una vendedora (dueño, 05-dic-2026: «Sí, agrégala»). Devoluciones en rojo y en negativo.
  function rdS(n) { return n < 0 ? '−' + rd(-n) : rd(n); }
  function tablaFacturas(f) {
    var docs = Object.keys(f.docs).map(function (k) { return f.docs[k]; }).sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : (a.id < b.id ? 1 : -1); });
    if (!docs.length) return '';
    var filas = docs.map(function (d) {
      return '<tr' + (d.dev ? ' style="color:#b91c1c;"' : '') + '><td>' + esc(d.id) + (d.dev ? ' <span style="font-size:12px; font-weight:700;">devolución</span>' : '') + '</td><td>' + esc(fechaRD(d.fecha)) + '</td><td>' + esc(titulo(nomSuc(d.suc))) + '</td>' +
        '<td style="text-align:left; white-space:normal;">' + esc(Object.keys(d.cats).map(titulo).join(', ')) + '</td><td>' + rdS(d.venta) + '</td><td style="color:' + (d.dev ? '#b91c1c' : '#166534') + ';">' + rdS(d.venta - d.costo) + '</td></tr>';
    }).join('');
    return '<div style="margin-top:14px; font-weight:800;">Facturas · ' + docs.filter(function (d) { return !d.dev; }).length + '</div>' +
      '<div style="max-height:420px; overflow:auto; border:1px solid #e2e8f0; border-radius:10px; margin-top:6px; background:#fff;"><table class="vv-tabla vv-fac" style="min-width:720px;"><thead><tr><th>Factura</th><th>Fecha</th><th>Tienda</th><th style="text-align:left;">Qué</th><th>Venta</th><th>Ganancia</th></tr></thead><tbody>' + filas + '</tbody></table></div>';
  }

  // ---------- metas de la quincena (05-dic-2026). El aviso por WhatsApp lo hace Muse (dueño): aquí solo se ven. ----------
  function htmlMetas() {
    if (st.metas == null) return '';
    var cab = '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin:18px 0 8px;"><h3 style="margin:0; font-size:16px;">Metas de la quincena' + (st.metas[0] ? ' · ' + esc(st.metas[0].quincena) : '') + '</h3><span style="display:inline-flex; flex-wrap:wrap; align-items:center; gap:6px;">' +
      (window.BayolEquilibrio ? '<span style="font-size:13px; color:#475569; font-weight:700;">Poner metas</span>' + ['1', '4', '7'].map(function (c) { return '<button type="button" class="vv-chip" data-meta="' + c + '">' + SUCS[c] + '</button>'; }).join('') : '') +
      (typeof _iAyuda === 'function' ? _iAyuda('metasVend') : '') + '</span></div>';
    var cuerpo;
    if (!st.metas.length) cuerpo = '<div class="card" style="padding:16px;">Sin metas este mes</div>';
    else {
      var filas = st.metas.slice().sort(function (a, b) { return (Number(b.avance) || 0) - (Number(a.avance) || 0); }).map(function (m) {
        var a = Number(m.avance) || 0, ok = a >= 1, w = Math.max(0, Math.min(1, a)) * 100;
        return '<tr><td><b>' + esc(titulo(m.nombre || nomVendCod(m.codempleado))) + '</b></td><td>' + esc(SUCS[String(m.codlocalidad)] || m.codlocalidad) + '</td>' +
          '<td>' + rd(m.meta) + '</td><td>' + rd(m.vendido) + '</td>' +
          '<td><span style="display:inline-flex; align-items:center; gap:8px;"><span class="vv-barra" style="width:80px;"><i style="width:' + w.toFixed(1) + '%; background:' + (ok ? '#16a34a' : '#0f766e') + ';"></i></span><b style="color:' + (ok ? '#166534' : '#0f172a') + ';">' + Math.round(a * 100) + '%</b></span></td>' +
          '<td>' + rd(m.ayer) + '</td><td>' + (ok ? '<b style="color:#166534;">Cumplida</b>' : rd(m.necesita_hoy)) + '</td></tr>';
      }).join('');
      cuerpo = '<div class="card" style="padding:0; overflow:auto;"><table class="vv-tabla" style="min-width:860px;"><thead><tr><th>Vendedora</th><th>Tienda</th><th>Meta</th><th>Lleva</th><th>Avance</th><th>Ayer</th><th>Hoy necesita</th></tr></thead><tbody>' + filas + '</tbody></table></div>';
    }
    return cab + cuerpo;
  }
  function nomVendCod(c) { return (st.datos && st.datos.vendedores[c]) || NOMBRES_IP[c] || 'Código ' + c; }

  function enlazar(cont) {
    [].forEach.call(cont.querySelectorAll('[data-per]'), function (b) { b.addEventListener('click', function () { st.per = b.dataset.per; cargar(); }); });
    [].forEach.call(cont.querySelectorAll('[data-a]'), function (b) { b.addEventListener('click', function () {
      var a = b.dataset.a;
      if (a === 'recargar') cargar();
      if (a === 'imprimir') imprimir();
      if (a === 'fechas') {
        var d = (doc.getElementById('bcVvDesde') || {}).value, h = (doc.getElementById('bcVvHasta') || {}).value;
        if (!d || !h || d > h) { try { toast('Revise las fechas', 'error'); } catch (e) {} return; }
        if ((Date.parse(h) - Date.parse(d)) / 864e5 > 92) { try { toast('Máximo 3 meses', 'error'); } catch (e) {} return; }
        st.per = 'fechas'; st.desde = d; st.hasta = h; cargar();
      }
    }); });
    [].forEach.call(cont.querySelectorAll('[data-v]'), function (tr) {
      var tog = function () { st.abierto[tr.dataset.v] = !st.abierto[tr.dataset.v]; pintar(); };
      tr.addEventListener('click', tog);
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    });
    // «Poner metas» (dueño, 05-dic-2026): lleva a la pestaña de la tienda en Punto de equilibrio, al campo de la meta.
    [].forEach.call(cont.querySelectorAll('[data-meta]'), function (b) { b.addEventListener('click', function () {
      try { window.BayolEquilibrio.tab(Number(b.dataset.meta)); } catch (e) { return; }
      setTimeout(function () { var i = doc.querySelector('#conta-equilibrio .pe-meta-f input'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }, 350);
    }); });
    var gp = cont.querySelector('[data-a="pctGuardar"]'); if (gp) gp.addEventListener('click', guardarPct);
    var cr = cont.querySelector('[data-a="comRecargar"]'); if (cr) cr.addEventListener('click', function () { cargarComision(); });
    var ip = cont.querySelector('#bcVvPct'); if (ip) ip.addEventListener('keydown', function (e) { if (e.key === 'Enter') guardarPct(); });
    var ss = cont.querySelector('#bcVvSuc'); if (ss) ss.addEventListener('change', function () { st.suc = ss.value; pintar(); });
    var sc = cont.querySelector('#bcVvCat'); if (sc) sc.addEventListener('change', function () { st.cat = sc.value; pintar(); });
  }

  function imprimir() {
    if (!cifrasAlDia()) { try { toast('Cargando el período', 'error'); } catch (e) {} return; }
    var c = calcular(); if (!c || !c.filas.length) { try { toast('Nada que imprimir', 'error'); } catch (e) {} return; }
    var w = window.open('', '_blank'); if (!w) { try { toast('Permita ventanas emergentes', 'error'); } catch (e) {} return; }
    var cfg = (typeof cache !== 'undefined' && cache.configTaller) || {}, t = c.tot, D = st.datos;
    var filtros = [st.suc ? 'Sucursal: ' + titulo(nomSuc(st.suc)) : '', st.cat ? 'Categoría: ' + st.cat : ''].filter(Boolean).join(' · ');
    var filas = c.filas.map(function (f, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(titulo(nomVend(f.v))) + '</b></td><td class="c">' + f.nFact + '</td><td class="n">' + rd(f.venta) + '</td><td class="n">' + (f.dev ? '−' + rd(f.dev) : '—') + '</td><td class="n"><b>' + rd(f.neta) + '</b></td><td class="n">' + rd(f.ganancia) + '</td><td class="n">' + pct(f.ganancia, f.neta) + '</td><td class="n">' + pct(f.neta, t.neta) + '</td></tr>'; }).join('');
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ventas por vendedora</title><style>*{font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;}body{margin:16px;color:#0f172a;font-size:12px;}h1{font-size:18px;margin:0;}.s{color:#475569;margin:2px 0 10px;}table{width:100%;border-collapse:collapse;}th,td{border-bottom:1px solid #cbd5e1;padding:6px;text-align:left;}th{background:#e2e8f0;font-size:11px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}td.n,th.n{text-align:right;white-space:nowrap;}td.c{text-align:center;}tfoot td{font-weight:800;}</style></head><body>' +
      '<h1>' + esc(cfg.nombre || 'BAYOL CELL') + ' — Ventas por vendedora</h1><div class="s">Info Plus · ' + esc(fechaRD(D.desde)) + (D.desde !== D.hasta ? ' a ' + esc(fechaRD(D.hasta)) : '') + (filtros ? ' · ' + esc(filtros) : '') + '</div>' +
      '<table><thead><tr><th>#</th><th>Vendedora</th><th>Facturas</th><th class="n">Venta</th><th class="n">Devol.</th><th class="n">Venta neta</th><th class="n">Ganancia</th><th class="n">Margen</th><th class="n">Del total</th></tr></thead><tbody>' + filas + '</tbody>' +
      '<tfoot><tr><td></td><td>TOTAL</td><td class="c">' + t.nFact + '</td><td class="n">' + rd(t.venta) + '</td><td class="n">' + (t.dev ? '−' + rd(t.dev) : '—') + '</td><td class="n">' + rd(t.neta) + '</td><td class="n">' + rd(t.ganancia) + '</td><td class="n">' + pct(t.ganancia, t.neta) + '</td><td class="n">100%</td></tr></tfoot></table>' +
      '<script>window.onload=function(){window.print();}<\/script></body></html>');
    w.document.close();
  }

  // ---------- pestaña «Vendedoras» de Punto de equilibrio (dueño, 05-dic-2026: «mueve el módulo para punto de equilibrio»;
  // la ven «los mismos de Contabilidad»). La monta conta-equilibrio.js: crea <div id="bcVvCont"> y llama a abrir().
  // Ya no hay botón propio en el menú de Administración.
  function abrir() { if (!st.datos && !st.cargando) cargar(); else pintar(); }
  try { if (typeof AYUDAS !== 'undefined') AYUDAS.ventasVend = { titulo: 'Ventas por vendedora', html: '<ul style="padding-left:18px; margin:6px 0;"><li>Ventas de <b>Info Plus</b> por la <b>vendedora</b> de cada factura (no la cajera).</li><li><b>Venta neta</b> = venta − devoluciones. Cada devolución se resta a la vendedora de la factura original.</li><li><b>Ganancia</b> = venta − costo de Info Plus, menos lo devuelto.</li><li>Toque una vendedora para ver sus ventas por categoría y sucursal.</li><li>Datos de la copia de Info Plus (se actualiza cada hora), los mismos de Punto de equilibrio.</li><li>Máximo 3 meses por consulta.</li></ul>' };
    AYUDAS.comisionVend = { titulo: 'Comisión', html: '<ul style="padding-left:18px; margin:6px 0;"><li><b>Base</b> = ventas al contado − sus devoluciones + <b>ingresos</b> (cobros de ventas a crédito).</li><li>Cada cobro cuenta para la vendedora que <b>vendió</b>, no para la que cobró.</li><li>El % lo pone usted por mes y se guarda.</li><li>No usa los filtros de tienda ni categoría: los cobros de Info Plus no traen tienda.</li><li>Cobros leídos de Info Plus (solo lectura).</li></ul>' };
    AYUDAS.metasVend = { titulo: 'Metas de la quincena', html: '<ul style="padding-left:18px; margin:6px 0;"><li>Las metas se ponen en <b>Contabilidad → Punto de equilibrio</b> (meta del mes por tienda y % de cada vendedora).</li><li><b>Lleva</b>: lo vendido en la quincena hasta ayer, menos devoluciones.</li><li><b>Hoy necesita</b>: lo que falta ÷ días que quedan.</li></ul>' }; } catch (e) {}
  window.bcVentasVend = { abrir: abrir, cargar: cargar, pintar: pintar, calcular: calcular, rango: rango, _st: st };
})();
