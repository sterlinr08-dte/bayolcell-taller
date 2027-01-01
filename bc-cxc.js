/* BAYOL CELL · Cuentas por cobrar desde Info Plus (dueño, 05-dic-2026: «la 1 y la 4, empieza con cuentas por cobrar»).
   Pantalla «Cuentas por cobrar» en ADMINISTRACIÓN (solo administrador). Lee la Edge infoplus-cxc (GET api/cxc + teléfonos),
   SOLO LECTURA: no cambia nada en Info Plus ni en la base, y no le escribe a ningún cliente.
   · Resumen: total pendiente, clientes, facturas y lo que pasa de 90 días.
   · Filtros: por antigüedad (1–30, 31–60, 61–90, más de 90), por vendedor y búsqueda por nombre, código o teléfono.
   · Lista por cliente, de mayor a menor deuda; al tocarlo se ven sus facturas pendientes. Imprimir la lista.
   Info Plus no manda número de factura, sucursal ni cobrador en esta consulta (verificado 05-dic-2026).
   Apagar: localStorage bc_cxc_off='1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_cxc_off') === '1') return; } catch (e) {}
  var doc = document;
  var st = { docs: [], cargando: false, error: '', generado: '', tramo: 'todos', vend: '', busq: '', abierto: {} };
  var TRAMOS = [{ k: 'todos', n: 'Todas' }, { k: 't1', n: '1–30 días', a: 0, b: 30 }, { k: 't2', n: '31–60', a: 31, b: 60 }, { k: 't3', n: '61–90', a: 61, b: 90 }, { k: 't4', n: 'Más de 90', a: 91, b: 1e9 }];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rd(n) { try { return money(n); } catch (e) { return 'RD$ ' + Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); } }
  function esAdmin() { try { return typeof isAdminUser === 'function' && isAdminUser(); } catch (e) { return false; } }
  function fechaRD(f) { if (!f) return ''; var p = String(f).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : f; }
  function enTramo(d) { var t = TRAMOS.find(function (x) { return x.k === st.tramo; }); return !t || t.k === 'todos' || (d >= t.a && d <= t.b); }
  function colorDias(d) { return d > 90 ? '#b91c1c' : d > 60 ? '#c2410c' : d > 30 ? '#a16207' : '#166534'; }

  function grupos() {
    var q = st.busq.trim().toLowerCase(), por = {};
    st.docs.forEach(function (d) {
      if (!enTramo(d.dias)) return;
      if (st.vend && d.vendedor !== st.vend) return;
      if (q && (d.nombre + ' ' + d.cliente + ' ' + d.telefono).toLowerCase().indexOf(q) < 0) return;
      var g = por[d.cliente] || (por[d.cliente] = { cliente: d.cliente, nombre: d.nombre, telefono: d.telefono, docs: [], total: 0, max: 0, vend: {} });
      g.docs.push(d); g.total += d.balance; g.max = Math.max(g.max, d.dias); if (d.vendedor) g.vend[d.vendedor] = 1;
    });
    return Object.keys(por).map(function (k) { var g = por[k]; g.docs.sort(function (a, b) { return b.dias - a.dias; }); return g; })
      .sort(function (a, b) { return b.total - a.total; });
  }

  async function cargar() {
    st.cargando = true; st.error = ''; pintar();
    try {
      var r = await supabaseClient.functions.invoke('infoplus-cxc', { body: {} });
      if (r.error || !r.data || !r.data.ok) throw new Error((r.data && r.data.error) || 'sin respuesta');
      st.docs = r.data.docs || []; st.generado = r.data.generado || '';
    } catch (e) {
      try { logError('Cuentas por cobrar', e); } catch (_e) {}
      st.error = 'Info Plus no respondió.';
    }
    st.cargando = false; pintar();
  }

  function pintar() {
    var cont = doc.getElementById('bcCxcCont'); if (!cont) return;
    if (!esAdmin()) { cont.innerHTML = '<div class="card" style="padding:18px;">Solo administrador</div>'; return; }
    if (st.cargando && !st.docs.length) { cont.innerHTML = '<div class="card" style="padding:24px; text-align:center; color:#475569;">Cargando…</div>'; return; }
    if (st.error && !st.docs.length) { cont.innerHTML = '<div class="card" style="padding:18px;">' + esc(st.error) + ' <button type="button" class="btn btn-light" style="min-height:44px;" data-a="recargar">Reintentar</button></div>'; enlazar(cont); return; }
    var todos = st.docs, totalAll = 0, mas90 = 0, cli = {};
    todos.forEach(function (d) { totalAll += d.balance; if (d.dias > 90) mas90 += d.balance; cli[d.cliente] = 1; });
    var gs = grupos(), totalF = gs.reduce(function (s, g) { return s + g.total; }, 0);
    var vends = Object.keys(todos.reduce(function (o, d) { if (d.vendedor) o[d.vendedor] = 1; return o; }, {})).sort();
    var tarjeta = function (t, v, sub, c) { return '<div style="flex:1; min-width:150px; background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:10px 12px;"><div style="font-size:13px; color:#475569; font-weight:700;">' + t + '</div><div style="font-size:20px; font-weight:800; color:' + (c || '#0f172a') + ';">' + v + '</div>' + (sub ? '<div style="font-size:12px; color:#475569;">' + sub + '</div>' : '') + '</div>'; };
    var chips = TRAMOS.map(function (t) { var on = st.tramo === t.k; return '<button type="button" data-tramo="' + t.k + '" aria-pressed="' + on + '" style="min-height:44px; padding:8px 14px; border-radius:22px; border:1px solid ' + (on ? '#0f766e' : '#e2e8f0') + '; background:' + (on ? '#0f766e' : '#f8fafc') + '; color:' + (on ? '#fff' : '#334155') + '; font-weight:700; font-size:13.5px; cursor:pointer;">' + t.n + '</button>'; }).join('');
    var lista = gs.map(function (g) {
      var ab = !!st.abierto[g.cliente];
      var det = ab ? '<div style="margin-top:8px; border-top:1px dashed #cbd5e1; padding-top:6px;">' + g.docs.map(function (d) {
          return '<div style="display:flex; justify-content:space-between; gap:8px; font-size:13px; padding:5px 0; border-bottom:1px solid #f1f5f9;"><span>' + esc(fechaRD(d.fecha)) + ' · <b style="color:' + colorDias(d.dias) + ';">' + d.dias + ' días</b>' + (d.vendedor ? ' · ' + esc(d.vendedor) : '') + '</span><span style="white-space:nowrap;">' + (d.monto !== d.balance ? '<span style="color:#64748b;">de ' + rd(d.monto) + ' · </span>' : '') + '<b>' + rd(d.balance) + '</b></span></div>';
        }).join('') + '</div>' : '';
      return '<div class="card" style="padding:12px 14px; margin:0 0 8px;">' +
        '<button type="button" data-cli="' + esc(g.cliente) + '" aria-expanded="' + ab + '" style="all:unset; display:flex; width:100%; min-height:44px; justify-content:space-between; align-items:center; gap:10px; cursor:pointer;">' +
          '<span style="min-width:0;"><b style="font-size:15px;">' + esc(g.nombre || g.cliente) + '</b><span style="display:block; font-size:12.5px; color:#475569;">Cód. ' + esc(g.cliente) + (g.telefono ? ' · ' + esc(g.telefono) : '') + ' · ' + g.docs.length + ' factura' + (g.docs.length === 1 ? '' : 's') + (Object.keys(g.vend).length ? ' · ' + esc(Object.keys(g.vend).join(', ')) : '') + '</span></span>' +
          '<span style="text-align:right; white-space:nowrap;"><b style="font-size:16px;">' + rd(g.total) + '</b><span style="display:block; font-size:12px; font-weight:700; color:' + colorDias(g.max) + ';">' + g.max + ' días</span></span>' +
        '</button>' + det + '</div>';
    }).join('');
    cont.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">' +
        '<div style="font-size:13px; color:#475569;">Info Plus' + (st.generado ? ' · ' + esc(new Date(st.generado).toLocaleString('es-DO', { dateStyle: 'short', timeStyle: 'short' })) : '') + '</div>' +
        '<div style="display:flex; gap:8px;"><button type="button" class="btn btn-light" style="min-height:44px;" data-a="recargar"' + (st.cargando ? ' disabled' : '') + '><i class="ti ti-refresh"></i> ' + (st.cargando ? 'Cargando…' : 'Actualizar') + '</button>' +
        '<button type="button" class="btn btn-light" style="min-height:44px;" data-a="imprimir"><i class="ti ti-printer"></i> Imprimir</button></div></div>' +
      '<div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px;">' +
        tarjeta('Por cobrar', rd(totalAll), todos.length + ' facturas') + tarjeta('Clientes', Object.keys(cli).length, '') + tarjeta('Más de 90 días', rd(mas90), totalAll ? Math.round(mas90 * 100 / totalAll) + '%' : '', '#b91c1c') +
      '</div>' +
      '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">' + chips + '</div>' +
      '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">' +
        '<input type="search" id="bcCxcBusq" placeholder="Cliente o teléfono" value="' + esc(st.busq) + '" style="flex:1; min-width:200px; height:48px !important; min-height:48px !important; font-size:16px !important; border:1px solid #cbd5e1; border-radius:10px; padding:0 12px;">' +
        '<select id="bcCxcVend" aria-label="Vendedor" style="min-height:48px; font-size:16px; border:1px solid #cbd5e1; border-radius:10px; padding:0 10px;"><option value="">Todos los vendedores</option>' + vends.map(function (v) { return '<option' + (v === st.vend ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select>' +
      '</div>' +
      '<div style="font-size:13px; color:#334155; margin-bottom:8px;"><b>' + gs.length + '</b> ' + (gs.length === 1 ? 'cliente' : 'clientes') + ' · <b>' + rd(totalF) + '</b></div>' +
      (lista || '<div class="card" style="padding:16px;">Sin cuentas</div>');
    enlazar(cont);
  }
  function enlazar(cont) {
    [].forEach.call(cont.querySelectorAll('[data-a]'), function (b) { b.addEventListener('click', function () { if (b.dataset.a === 'recargar') cargar(); if (b.dataset.a === 'imprimir') imprimir(); }); });
    [].forEach.call(cont.querySelectorAll('[data-tramo]'), function (b) { b.addEventListener('click', function () { st.tramo = b.dataset.tramo; pintar(); }); });
    [].forEach.call(cont.querySelectorAll('[data-cli]'), function (b) { b.addEventListener('click', function () { st.abierto[b.dataset.cli] = !st.abierto[b.dataset.cli]; pintar(); }); });
    var bq = cont.querySelector('#bcCxcBusq'); if (bq) bq.addEventListener('input', function () { st.busq = bq.value; var p = bq.selectionStart; pintar(); var b2 = doc.getElementById('bcCxcBusq'); if (b2) { b2.focus(); try { b2.setSelectionRange(p, p); } catch (e) {} } });
    var sv = cont.querySelector('#bcCxcVend'); if (sv) sv.addEventListener('change', function () { st.vend = sv.value; pintar(); });
  }
  function imprimir() {
    var gs = grupos(); if (!gs.length) { try { toast('Nada que imprimir', 'error'); } catch (e) {} return; }
    var w = window.open('', '_blank'); if (!w) { try { toast('Permita ventanas emergentes', 'error'); } catch (e) {} return; }
    var cfg = (typeof cache !== 'undefined' && cache.configTaller) || {}, total = gs.reduce(function (s, g) { return s + g.total; }, 0);
    var t = TRAMOS.find(function (x) { return x.k === st.tramo; });
    var filas = gs.map(function (g, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(g.nombre) + '</b><br><span class="g">Cód. ' + esc(g.cliente) + (g.telefono ? ' · ' + esc(g.telefono) : '') + '</span></td><td>' + esc(Object.keys(g.vend).join(', ')) + '</td><td class="c">' + g.docs.length + '</td><td class="c">' + g.max + '</td><td class="n">' + rd(g.total) + '</td></tr>'; }).join('');
    w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Cuentas por cobrar</title><style>*{font-family:Arial,Helvetica,sans-serif;box-sizing:border-box;}body{margin:16px;color:#0f172a;font-size:12px;}h1{font-size:18px;margin:0;}.s{color:#475569;margin:2px 0 10px;}table{width:100%;border-collapse:collapse;}th,td{border-bottom:1px solid #cbd5e1;padding:6px;text-align:left;vertical-align:top;}th{background:#e2e8f0;font-size:11px;-webkit-print-color-adjust:exact;print-color-adjust:exact;}td.n{text-align:right;font-weight:700;white-space:nowrap;}td.c{text-align:center;}.g{color:#64748b;font-size:11px;}tfoot td{font-weight:800;}</style></head><body>' +
      '<h1>' + esc(cfg.nombre || 'BAYOL CELL') + ' — Cuentas por cobrar</h1><div class="s">Info Plus · ' + esc(new Date().toLocaleString('es-DO')) + ' · Antigüedad: ' + esc(t ? t.n : 'Todas') + (st.vend ? ' · Vendedor: ' + esc(st.vend) : '') + '</div>' +
      '<table><thead><tr><th>#</th><th>Cliente</th><th>Vendedor</th><th>Facturas</th><th>Días (más vieja)</th><th style="text-align:right;">Pendiente</th></tr></thead><tbody>' + filas + '</tbody><tfoot><tr><td colspan="5" style="text-align:right;">TOTAL</td><td class="n">' + rd(total) + '</td></tr></tfoot></table>' +
      '<script>window.onload=function(){window.print();}<\/script></body></html>');
    w.document.close();
  }

  // ---------- menú y pantalla ----------
  function montar() {
    var ref = doc.getElementById('menu-cuentasPorPagar'), nomina = doc.getElementById('v-nomina');
    if (!ref || !nomina) return false;
    if (!doc.getElementById('v-cxc')) {
      var v = doc.createElement('div'); v.id = 'v-cxc'; v.className = 'view uni';
      v.innerHTML = '<div class="card" style="margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; gap:8px;"><h2 style="margin:0; font-size:18px;"><i class="ti ti-receipt-2" style="color:#0f766e;"></i> Cuentas por cobrar <span class="nav-badge-admin">ADMIN</span></h2>' + (typeof _iAyuda === 'function' ? _iAyuda('cxc') : '') + '</div><div id="bcCxcCont"></div>';
      nomina.parentNode.insertBefore(v, nomina);
    }
    if (!doc.getElementById('menu-cxc')) {
      var b = doc.createElement('button'); b.id = 'menu-cxc'; b.style.display = 'none';
      b.innerHTML = '<i class="ti ti-receipt-2"></i> <span>Cuentas por cobrar</span> <span class="nav-badge-admin">ADMIN</span>';
      b.addEventListener('click', function () { try { nav('cxc', b); } catch (e) {} if (!st.docs.length && !st.cargando) cargar(); else pintar(); });
      ref.parentNode.insertBefore(b, ref);
    }
    return true;
  }
  function visibilidad() { var b = doc.getElementById('menu-cxc'); if (b) b.style.display = esAdmin() ? '' : 'none'; }
  try { if (typeof AYUDAS !== 'undefined') AYUDAS.cxc = { titulo: 'Cuentas por cobrar', html: '<ul style="padding-left:18px; margin:6px 0;"><li>Lo que los clientes deben según <b>Info Plus</b>, de mayor a menor deuda.</li><li>Toque un cliente para ver sus facturas pendientes.</li><li>Los días cuentan desde la fecha de la factura.</li><li>Solo lectura: no cambia nada en Info Plus ni escribe a clientes.</li><li>Info Plus no manda el número de factura ni la sucursal.</li></ul>' }; } catch (e) {}
  window.bcCxc = { cargar: cargar, pintar: pintar, grupos: grupos, _st: st };
  setInterval(function () { if (montar()) visibilidad(); }, 2000);   // liviano: solo muestra u oculta el botón según la sesión
  if (montar()) visibilidad();
})();
