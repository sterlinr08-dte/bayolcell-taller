/* BAYOL CELL · Ventas por vendedora desde Info Plus (dueño, 05-dic-2026: «la 1 y la 4»;
   «Esther es la vendedora y Yeilin la cajera; quien comisiona es la vendedora»; «concéntrate más en la PC»).
   Pantalla «Ventas por vendedora» en ADMINISTRACIÓN (solo administrador). SOLO LECTURA.
   Fuente (05-dic, dueño «Usar las que ya hay»): la copia de Info Plus que ya existe (infoplus_ventas, cada hora) vía RPC
   ventas_vendedora_detalle — la misma de Punto de equilibrio y las metas. Las devoluciones son los renglones «CN».
   Metas: RPC meta_vendedoras_hoy (las de Punto de equilibrio, por quincena). Aviso diario por WhatsApp: Edge
   metas-vendedoras-aviso y metas_aviso_config (apagado hasta que el dueño lo active).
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
  var st = { datos: null, cargando: false, error: '', per: 'mes', desde: '', hasta: '', suc: '', cat: '', abierto: {}, metas: null, aviso: null, avisoMsg: '' };
  var SUCS = { '1': 'Santiago', '4': 'Moca', '7': 'Navarrete' };
  // Nombres de respaldo (dueño, 07-nov-2026; los mismos de conta-equilibrio.js) cuando el código no está enlazado a un empleado.
  var NOMBRES_IP = { '697': 'Esther Reyes', '750': 'Loribel Ventura', '249': 'Loribel Ventura', '6': 'Yves' };
  var PER = [{ k: 'hoy', n: 'Hoy' }, { k: 'semana', n: 'Esta semana' }, { k: 'mes', n: 'Este mes' }, { k: 'mesant', n: 'Mes pasado' }];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rd(n) { try { return money(n); } catch (e) { return 'RD$ ' + Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); } }
  function pct(a, b) { return b ? (Math.round(a * 1000 / b) / 10).toLocaleString('es-DO') + '%' : '—'; }
  function esAdmin() { try { return typeof isAdminUser === 'function' && isAdminUser(); } catch (e) { return false; } }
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
    function fila(v) { return por[v] || (por[v] = { v: v, facturas: {}, venta: 0, costo: 0, dev: 0, devMargen: 0, devN: 0, cats: {}, sucs: {} }); }
    D.lineas.forEach(function (l) {
      if (st.suc && l[4] !== st.suc) return;
      if (st.cat && l[5] !== st.cat) return;
      var f = fila(l[2]); f.facturas[l[0]] = 1; f.venta += l[6]; f.costo += l[7];
      f.cats[l[5]] = (f.cats[l[5]] || 0) + l[6]; f.sucs[l[4]] = (f.sucs[l[4]] || 0) + l[6];
      tot.facturas[l[0]] = 1; tot.venta += l[6]; tot.costo += l[7];
    });
    var devOk = Array.isArray(D.devoluciones);
    if (devOk) D.devoluciones.forEach(function (d) {
      if (st.suc && d.suc !== st.suc) return;
      if (st.cat && d.cat !== st.cat) return;
      var f = fila(d.vendedora); f.dev += d.monto; f.devMargen += d.margen; f.devN++;
      tot.dev += d.monto; tot.devMargen += d.margen; tot.devN++;
    });
    var filas = Object.keys(por).map(function (k) {
      var f = por[k], nf = Object.keys(f.facturas).length;
      f.nFact = nf; f.neta = f.venta - f.dev; f.ganancia = (f.venta - f.costo) - f.devMargen; f.ticket = nf ? f.venta / nf : 0; return f;
    }).sort(function (a, b) { return b.neta - a.neta; });
    tot.nFact = Object.keys(tot.facturas).length; tot.neta = tot.venta - tot.dev; tot.ganancia = (tot.venta - tot.costo) - tot.devMargen;
    return { filas: filas, tot: tot, devOk: devOk };
  }

  async function cargar() {
    if (st.per !== 'fechas') { var r0 = rango(st.per); st.desde = r0[0]; st.hasta = r0[1]; }
    st.cargando = true; st.error = ''; pintar();
    try {
      var cli = supabaseClient;
      var res = await Promise.all([
        cli.rpc('ventas_vendedora_detalle', { p_ini: st.desde, p_fin: st.hasta }),
        cli.from('tecnicos').select('nombre,infoplus_codempleado,activo').not('infoplus_codempleado', 'is', null)
      ]);
      if (res[0].error) throw res[0].error;
      st.datos = armar(res[0].data || [], (res[1] && !res[1].error && res[1].data) || [], st.desde, st.hasta); st.abierto = {};
    } catch (e) {
      try { logError('Ventas por vendedora', e); } catch (_e) {}
      st.error = 'No se pudo cargar.'; st.datos = null;
    }
    st.cargando = false; pintar();
    cargarMetas();
  }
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
  // Metas de la quincena en curso (Punto de equilibrio) y estado del aviso. Si falla, solo se oculta esa parte.
  async function cargarMetas() {
    try {
      var r = await Promise.all([supabaseClient.rpc('meta_vendedoras_hoy', {}), supabaseClient.from('metas_aviso_config').select('activo,telefono_prueba').eq('id', 1).maybeSingle()]);
      st.metas = r[0].error ? null : (r[0].data || []);
      st.aviso = r[1].error ? null : (r[1].data || { activo: false, telefono_prueba: '' });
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
    '#bcVvCont .vv-fila{cursor:pointer;}#bcVvCont .vv-fila:hover td{background:#f8fafc;}' +
    '#bcVvCont .vv-fila:focus-visible{outline:2px solid #0f766e;outline-offset:-2px;}' +
    '#bcVvCont .vv-tabla tfoot td{font-weight:800;background:#f8fafc;border-top:2px solid #cbd5e1;}' +
    '#bcVvCont .vv-det td{background:#fbfdff;height:auto;padding:10px 12px 14px;white-space:normal;text-align:left;}' +
    '#bcVvCont .vv-barra{height:6px;border-radius:3px;background:#e2e8f0;overflow:hidden;width:44px;flex:none;}#bcVvCont .vv-barra i{display:block;height:100%;background:#0f766e;}';

  function pintar() {
    var cont = doc.getElementById('bcVvCont'); if (!cont) return;
    if (!esAdmin()) { cont.innerHTML = '<div class="card" style="padding:18px;">Solo administrador</div>'; return; }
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
        '<button type="button" class="btn btn-light" style="min-height:44px;" data-a="imprimir"' + (D ? '' : ' disabled') + '><i class="ti ti-printer"></i> Imprimir</button>' +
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
        '</div></td></tr>';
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
      htmlMetas();
    enlazar(cont);
  }

  // ---------- metas de la quincena y aviso diario (05-dic-2026) ----------
  function htmlMetas() {
    if (st.metas == null) return '';
    var cab = '<div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin:18px 0 8px;"><h3 style="margin:0; font-size:16px;">Metas de la quincena' + (st.metas[0] ? ' · ' + esc(st.metas[0].quincena) : '') + '</h3>' + (typeof _iAyuda === 'function' ? _iAyuda('metasVend') : '') + '</div>';
    var cuerpo;
    if (!st.metas.length) cuerpo = '<div class="card" style="padding:16px;">Sin metas este mes</div>';
    else {
      var filas = st.metas.slice().sort(function (a, b) { return (Number(b.avance) || 0) - (Number(a.avance) || 0); }).map(function (m) {
        var a = Number(m.avance) || 0, ok = a >= 1, w = Math.max(0, Math.min(1, a)) * 100;
        return '<tr><td><b>' + esc(titulo(m.nombre || nomVendCod(m.codempleado))) + '</b></td><td>' + esc(SUCS[String(m.codlocalidad)] || m.codlocalidad) + '</td>' +
          '<td>' + rd(m.meta) + '</td><td>' + rd(m.vendido) + '</td>' +
          '<td><span style="display:inline-flex; align-items:center; gap:8px;"><span class="vv-barra" style="width:80px;"><i style="width:' + w.toFixed(1) + '%; background:' + (ok ? '#16a34a' : '#0f766e') + ';"></i></span><b style="color:' + (ok ? '#166534' : '#0f172a') + ';">' + Math.round(a * 100) + '%</b></span></td>' +
          '<td>' + rd(m.ayer) + '</td><td>' + (ok ? '<b style="color:#166534;">Cumplida</b>' : rd(m.necesita_hoy)) + '</td>' +
          '<td style="color:' + (m.telefono ? '#166534' : '#b45309') + ';">' + (m.telefono ? 'Sí' : 'Sin teléfono') + '</td></tr>';
      }).join('');
      cuerpo = '<div class="card" style="padding:0; overflow:auto;"><table class="vv-tabla" style="min-width:860px;"><thead><tr><th>Vendedora</th><th>Tienda</th><th>Meta</th><th>Lleva</th><th>Avance</th><th>Ayer</th><th>Hoy necesita</th><th>WhatsApp</th></tr></thead><tbody>' + filas + '</tbody></table></div>';
    }
    var av = st.aviso;
    var aviso = !av ? '' :
      '<div class="card" style="margin-top:10px; padding:12px 14px; display:flex; flex-wrap:wrap; align-items:center; gap:10px;">' +
        '<b>Aviso diario</b><span style="padding:6px 12px; border-radius:16px; font-weight:700; font-size:13px; background:' + (av.activo ? '#dcfce7; color:#166534' : '#f1f5f9; color:#475569') + ';">' + (av.activo ? 'Activo' : 'Apagado') + '</span>' +
        '<span style="flex:1;"></span>' +
        '<input type="tel" class="vv-in" id="bcVvTel" placeholder="Teléfono de prueba" aria-label="Teléfono de prueba" value="' + esc(av.telefono_prueba || '') + '" style="min-width:200px;">' +
        '<button type="button" class="btn btn-light" style="min-height:48px;" data-a="telGuardar">Guardar</button>' +
        '<button type="button" class="btn btn-light" style="min-height:48px;" data-a="prueba"' + (av.telefono_prueba ? '' : ' disabled') + '><i class="ti ti-brand-whatsapp"></i> Enviar prueba</button>' +
        '<button type="button" class="btn ' + (av.activo ? 'btn-light' : 'btn-primary') + '" style="min-height:48px;" data-a="activar">' + (av.activo ? 'Apagar' : 'Activar') + '</button>' +
        (st.avisoMsg ? '<span role="status" style="width:100%; font-size:13px; color:#334155;">' + esc(st.avisoMsg) + '</span>' : '') +
      '</div>';
    return cab + cuerpo + aviso;
  }
  function nomVendCod(c) { return (st.datos && st.datos.vendedores[c]) || NOMBRES_IP[c] || 'Código ' + c; }
  async function accionAviso(a) {
    var cli = supabaseClient;
    try {
      if (a === 'telGuardar') {
        var t = String((doc.getElementById('bcVvTel') || {}).value || '').replace(/\D/g, '');
        if (t && t.length !== 10 && t.length !== 11) { st.avisoMsg = 'Número no válido'; pintar(); return; }
        var r = await cli.from('metas_aviso_config').update({ telefono_prueba: t || null, actualizado_en: new Date().toISOString() }).eq('id', 1);
        if (r.error) throw r.error; st.aviso.telefono_prueba = t; st.avisoMsg = 'Guardado';
      }
      if (a === 'prueba') {
        st.avisoMsg = 'Enviando…'; pintar();
        var rp = await cli.functions.invoke('metas-vendedoras-aviso', { body: { modo: 'prueba' } });
        if (rp.error || !rp.data || !rp.data.ok) throw new Error((rp.data && rp.data.error) || 'sin respuesta');
        var env = (rp.data.resultados || []).filter(function (x) { return x.estado === 'enviado'; }).length;
        st.avisoMsg = env ? env + (env === 1 ? ' prueba enviada' : ' pruebas enviadas') : 'No se envió ninguna';
      }
      if (a === 'activar') {
        var nuevo = !st.aviso.activo;
        if (nuevo) {
          var si = typeof confirmar === 'function' ? await confirmar('Cada vendedora recibirá su meta por WhatsApp al abrir su tienda.', { ok: 'Activar', peligro: false }) : false;
          if (!si) return;
        }
        var ra = await cli.from('metas_aviso_config').update({ activo: nuevo, actualizado_en: new Date().toISOString() }).eq('id', 1);
        if (ra.error) throw ra.error; st.aviso.activo = nuevo; st.avisoMsg = nuevo ? 'Aviso activado' : 'Aviso apagado';
      }
    } catch (e) { try { logError('Aviso de metas', e); } catch (_e) {} st.avisoMsg = 'No se pudo. Intente de nuevo.'; }
    pintar();
  }

  function enlazar(cont) {
    [].forEach.call(cont.querySelectorAll('[data-per]'), function (b) { b.addEventListener('click', function () { st.per = b.dataset.per; cargar(); }); });
    [].forEach.call(cont.querySelectorAll('[data-a]'), function (b) { b.addEventListener('click', function () {
      var a = b.dataset.a;
      if (a === 'recargar') cargar();
      if (a === 'imprimir') imprimir();
      if (a === 'telGuardar' || a === 'prueba' || a === 'activar') accionAviso(a);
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
    var ss = cont.querySelector('#bcVvSuc'); if (ss) ss.addEventListener('change', function () { st.suc = ss.value; pintar(); });
    var sc = cont.querySelector('#bcVvCat'); if (sc) sc.addEventListener('change', function () { st.cat = sc.value; pintar(); });
  }

  function imprimir() {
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

  // ---------- menú y pantalla ----------
  function montar() {
    var ref = doc.getElementById('menu-cuentasPorPagar'), nomina = doc.getElementById('v-nomina');
    if (!ref || !nomina) return false;
    if (!doc.getElementById('v-ventasVend')) {
      var v = doc.createElement('div'); v.id = 'v-ventasVend'; v.className = 'view';
      v.innerHTML = '<div class="card" style="margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; gap:8px;"><h2 style="margin:0; font-size:18px;"><i class="ti ti-chart-bar" style="color:#0f766e;"></i> Ventas por vendedora <span class="nav-badge-admin">ADMIN</span></h2>' + (typeof _iAyuda === 'function' ? _iAyuda('ventasVend') : '') + '</div><div id="bcVvCont"></div>';
      nomina.parentNode.insertBefore(v, nomina);
    }
    if (!doc.getElementById('menu-ventasVend')) {
      var b = doc.createElement('button'); b.id = 'menu-ventasVend'; b.style.display = 'none';
      b.innerHTML = '<i class="ti ti-chart-bar"></i> <span>Ventas por vendedora</span> <span class="nav-badge-admin">ADMIN</span>';
      b.addEventListener('click', function () { try { nav('ventasVend', b); } catch (e) {} if (!st.datos && !st.cargando) cargar(); else pintar(); });
      ref.parentNode.insertBefore(b, ref);
    }
    return true;
  }
  function visibilidad() { var b = doc.getElementById('menu-ventasVend'); if (b) b.style.display = esAdmin() ? '' : 'none'; }
  try { if (typeof AYUDAS !== 'undefined') AYUDAS.ventasVend = { titulo: 'Ventas por vendedora', html: '<ul style="padding-left:18px; margin:6px 0;"><li>Ventas de <b>Info Plus</b> por la <b>vendedora</b> de cada factura (no la cajera).</li><li><b>Venta neta</b> = venta − devoluciones. Cada devolución se resta a la vendedora de la factura original.</li><li><b>Ganancia</b> = venta − costo de Info Plus, menos lo devuelto.</li><li>Toque una vendedora para ver sus ventas por categoría y sucursal.</li><li>Datos de la copia de Info Plus (se actualiza cada hora), los mismos de Punto de equilibrio.</li><li>Máximo 3 meses por consulta.</li></ul>' };
    AYUDAS.metasVend = { titulo: 'Metas de la quincena', html: '<ul style="padding-left:18px; margin:6px 0;"><li>Las metas se ponen en <b>Contabilidad → Punto de equilibrio</b> (meta del mes por tienda y % de cada vendedora).</li><li><b>Lleva</b>: lo vendido en la quincena hasta ayer, menos devoluciones.</li><li><b>Hoy necesita</b>: lo que falta ÷ días que quedan.</li><li><b>Aviso diario</b>: cada vendedora recibe por WhatsApp su meta al abrir su tienda, desde el número de la tienda. Necesita su teléfono en su ficha de empleado.</li><li><b>Enviar prueba</b> manda todos los mensajes de hoy solo al teléfono de prueba.</li></ul>' }; } catch (e) {}
  window.bcVentasVend = { cargar: cargar, pintar: pintar, calcular: calcular, rango: rango, _st: st };
  setInterval(function () { if (montar()) visibilidad(); }, 2000);
  if (montar()) visibilidad();
})();
