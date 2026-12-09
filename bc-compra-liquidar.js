/* BAYOL CELL · Estadísticas: «Compra con presupuesto» y «Liquidar lo parado» — dueño, 09-dic-2026 (opciones D y F).
   Solo el dueño (las RPC stats_compra_presupuesto / stats_liquidar_parado devuelven no_autorizado a cualquier otro).
   · Compra: lo que falta en CADA tienda (sus ventas de 30 días contra SU almacén, para cubrir 30 días). Antes de comprar,
     se pasa lo que sobra en otra tienda o en el 2do Nivel. Con el presupuesto, se compra primero lo que más se vende
     (decisión del dueño), por unidades y sin pasarse nunca del presupuesto. Los artículos sin costo van aparte.
   · Liquidar: mercancía de venta (sin piezas, Taller ni Garantía) sin venderse en 90 días. Oferta sugerida: 10 % (90–179 días),
     20 % (180–364), 30 % (1 año o más / sin ventas desde ene-2025), nunca por debajo del costo (piso que eligió el dueño).
     «Poner oferta» abre el editor de precios de siempre con la oferta escrita: el dueño la revisa y confirma. Nada cambia solo.
   No toca Info Plus por su cuenta. Las pruebas: scripts/pruebas/compra-liquidar.cjs. */
(function () {
  'use strict';
  if (window.BcCompraLiquidar) return;

  var TIENDA = { '1': 'Santiago', '4': 'Moca', '5': '2do Nivel', '7': 'Navarrete' };
  var nombreTienda = function (k) { return TIENDA[String(k)] || ('Almacén ' + k); };
  var esc = function (s) { return (typeof escapeHtml === 'function') ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rd = function (n) { return 'RD$ ' + Math.round(Number(n) || 0).toLocaleString('es-DO'); };
  var num = function (n) { return (Number(n) || 0).toLocaleString('es-DO'); };

  // En el celular las tablas se vuelven tarjetas: cada dato lleva su nombre (data-label, igual que el resto del taller).
  function etiquetar(raiz) {
    try { (raiz ? raiz.querySelectorAll('.bc-cl-tabla table') : []).forEach(function (t) {
      var th = [].map.call(t.querySelectorAll('thead th'), function (x) { return x.textContent.trim(); });
      t.querySelectorAll('tbody tr').forEach(function (tr) { [].forEach.call(tr.children, function (td, i) { if (th[i]) td.setAttribute('data-label', th[i]); else td.setAttribute('data-label', ' '); }); });
    }); } catch (e) {}
  }

  // ---------- Reparto (función pura, se prueba sola) ----------
  // items: filas de stats_compra_presupuesto (ya ordenadas por lo que más se vende). presupuesto: RD$.
  function repartir(items, presupuesto) {
    var plata = Math.max(0, Number(presupuesto) || 0), gastado = 0;
    var pool = {};          // sobrante por producto y almacén, compartido entre las tiendas que piden el mismo producto
    var lineas = [], pases = [], sinCosto = [], noAlcanzo = 0;
    (items || []).slice().sort(function (a, b) { return (Number(b.vendidos) || 0) - (Number(a.vendidos) || 0); }).forEach(function (it) {
      var cod = String(it.producto_id), loc = String(it.loc);
      if (!pool[cod]) pool[cod] = {};
      var se = it.sobra_en || {};
      Object.keys(se).forEach(function (alm) { if (pool[cod][alm] == null) pool[cod][alm] = Math.max(0, Math.floor(Number(se[alm]) || 0)); });
      var faltan = Math.max(0, Math.ceil(Number(it.faltan) || 0)), resto = faltan;
      Object.keys(pool[cod]).filter(function (a) { return a !== loc && pool[cod][a] > 0; })
        .sort(function (a, b) { return pool[cod][b] - pool[cod][a]; })
        .forEach(function (alm) {
          if (resto <= 0) return;
          var n = Math.min(resto, pool[cod][alm]);
          if (n > 0) { pool[cod][alm] -= n; resto -= n; pases.push({ producto_id: cod, descripcion: it.descripcion, de: alm, a: loc, unidades: n }); }
        });
      if (resto <= 0) return;
      var costo = Number(it.costo) || 0;
      if (costo <= 0) { sinCosto.push({ producto_id: cod, descripcion: it.descripcion, loc: loc, unidades: resto }); return; }
      var puede = Math.min(resto, Math.floor((plata - gastado) / costo + 1e-9));
      if (puede > 0) {
        gastado = Math.round((gastado + puede * costo) * 100) / 100;
        lineas.push({ producto_id: cod, descripcion: it.descripcion, loc: loc, vendidos: Number(it.vendidos) || 0, stock: Number(it.stock) || 0,
          comprar: puede, faltan: resto, costo: costo, subtotal: Math.round(puede * costo * 100) / 100 });
      }
      if (puede < resto) noAlcanzo += (resto - puede) * costo;
    });
    return { lineas: lineas, pases: pases, sinCosto: sinCosto, gastado: gastado, sobra: Math.max(0, Math.round((plata - gastado) * 100) / 100),
      noAlcanzo: Math.round(noAlcanzo * 100) / 100 };
  }

  // ---------- Compra con presupuesto ----------
  var compraDatos = null, compraRes = null;
  function compraPresupuestoGuardado() { try { return Number(localStorage.getItem('bc_compra_presupuesto')) || ''; } catch (e) { return ''; } }

  async function pintarCompra(cont) {
    if (!cont) return;
    cont.innerHTML = '<div class="card bc-cl-card" style="border-top:3px solid #0891b2;"><p class="bc-cl-muted">Cargando lo que falta en cada tienda…</p></div>';
    try {
      var r = await supabaseClient.rpc('stats_compra_presupuesto', { p_dias: 30, p_cobertura: 30 });
      if (r.error) throw r.error;
      if (!r.data || r.data.error) throw new Error(r.data && r.data.error || 'sin datos');
      compraDatos = r.data.items || [];
    } catch (e) {
      try { logError('compra presupuesto', e); } catch (_) {}
      cont.innerHTML = '<div class="card bc-cl-card" style="border-top:3px solid #0891b2;"><h3 class="bc-cl-h"><i class="ti ti-shopping-cart" style="color:#0891b2;"></i> Compra con presupuesto</h3>' +
        '<p style="color:#dc2626; margin:0 0 10px;">No se pudo cargar.</p><button class="btn btn-light bc-cl-btn" onclick="BcCompraLiquidar.recargarCompra()">Reintentar</button></div>';
      return;
    }
    var p = compraPresupuestoGuardado();
    cont.innerHTML = '<div class="card bc-cl-card" style="border-top:3px solid #0891b2;">' +
      '<h3 class="bc-cl-h"><i class="ti ti-shopping-cart" style="color:#0891b2;"></i> Compra con presupuesto</h3>' +
      '<p class="bc-cl-muted">Escriba cuánto dinero tiene para comprar. El sistema mira lo que falta en <b>cada tienda</b> para 30 días de venta, ' +
      'primero lo pasa desde otra tienda si allá sobra, y con el dinero compra primero <b>lo que más se vende</b>. Nunca se pasa del presupuesto.</p>' +
      '<div class="bc-cl-fila"><input id="bcCompraMonto" class="bc-cl-input" type="number" inputmode="decimal" min="0" step="1000" placeholder="Presupuesto, ej. 150000" value="' + esc(p) + '" ' +
      'onkeydown="if(event.key===\'Enter\')BcCompraLiquidar.calcular()">' +
      '<button class="btn btn-blue bc-cl-btn bc-cl-princ" onclick="BcCompraLiquidar.calcular()"><i class="ti ti-calculator"></i> Calcular</button></div>' +
      '<div id="bcCompraRes"></div></div>';
    if (p) calcular();
  }

  function calcular() {
    var inp = document.getElementById('bcCompraMonto'), out = document.getElementById('bcCompraRes');
    if (!inp || !out || !compraDatos) return;
    var monto = Number(inp.value);
    if (!(monto > 0)) { out.innerHTML = '<p class="bc-cl-muted" style="margin-top:10px;">Escriba un presupuesto mayor que cero.</p>'; return; }
    try { localStorage.setItem('bc_compra_presupuesto', String(monto)); } catch (e) {}
    var res = repartir(compraDatos, monto); compraRes = res;
    var uPase = res.pases.reduce(function (s, x) { return s + x.unidades; }, 0);
    var chips = '<div class="bc-cl-chips">' +
      chip('Se compra', rd(res.gastado), '#0891b2', 'de ' + rd(monto)) +
      chip('Le sobra', rd(res.sobra), '#16a34a', 'del presupuesto') +
      chip('Pasar entre tiendas', num(uPase) + ' unid.', '#7c3aed', 'sin gastar') +
      chip('No alcanzó', rd(res.noAlcanzo), res.noAlcanzo > 0 ? '#dc2626' : '#16a34a', 'faltaría para todo') + '</div>';
    var compra = res.lineas.length
      ? '<div class="table-wrap bc-cl-tabla"><table><thead><tr><th>Producto</th><th>Tienda</th><th>Vendió 30 d</th><th>Hay</th><th>Comprar</th><th>Costo</th><th>Subtotal</th></tr></thead><tbody>' +
        res.lineas.map(function (l) {
          return '<tr><td><b>' + esc(l.producto_id) + '</b> ' + esc(l.descripcion || '') + '</td><td>' + esc(nombreTienda(l.loc)) + '</td><td class="c">' + num(l.vendidos) +
            '</td><td class="c">' + num(l.stock) + '</td><td class="c"><b>' + num(l.comprar) + '</b>' + (l.comprar < l.faltan ? ' <small style="color:#d97706;">de ' + num(l.faltan) + '</small>' : '') +
            '</td><td>' + rd(l.costo) + '</td><td><b>' + rd(l.subtotal) + '</b></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p class="bc-cl-muted">Con ese presupuesto no alcanza para ninguna unidad de lo que falta.</p>';
    var pases = res.pases.length
      ? '<div class="table-wrap bc-cl-tabla"><table><thead><tr><th>Producto</th><th>Sacar de</th><th>Llevar a</th><th>Unidades</th></tr></thead><tbody>' +
        res.pases.map(function (x) { return '<tr><td><b>' + esc(x.producto_id) + '</b> ' + esc(x.descripcion || '') + '</td><td>' + esc(nombreTienda(x.de)) + '</td><td>' + esc(nombreTienda(x.a)) + '</td><td class="c"><b>' + num(x.unidades) + '</b></td></tr>'; }).join('') +
        '</tbody></table></div>'
      : '<p class="bc-cl-muted">No hay nada que pasar: lo que falta no sobra en otra tienda.</p>';
    var sinC = res.sinCosto.length
      ? '<p class="bc-cl-muted" style="margin-top:10px;"><b>Sin costo en Info Plus</b> (no se pueden presupuestar; ponga el costo en Info Plus): ' +
        res.sinCosto.map(function (x) { return esc(x.producto_id) + ' ' + esc(x.descripcion || '') + ' (' + esc(nombreTienda(x.loc)) + ', ' + num(x.unidades) + ')'; }).join(' · ') + '</p>'
      : '';
    out.innerHTML = chips +
      '<div class="bc-cl-sub"><span>Pedir al suplidor</span><button class="btn btn-light bc-cl-btn" onclick="BcCompraLiquidar.excelCompra()"><i class="ti ti-file-spreadsheet"></i> Excel</button></div>' + compra +
      '<div class="bc-cl-sub"><span>Pasar entre tiendas (antes de comprar)</span></div>' + pases + sinC;
    etiquetar(out);
  }

  function chip(t, v, color, sub) {
    return '<div class="bc-cl-chip" style="border-color:' + color + '33;"><small>' + esc(t) + '</small><b style="color:' + color + ';">' + esc(v) + '</b><span>' + esc(sub) + '</span></div>';
  }

  function excelCompra() {
    if (!compraRes || typeof _descargarXls !== 'function') return;
    var h = '<table><tr><th colspan="7">Pedir al suplidor · ' + new Date().toLocaleDateString('es-DO') + '</th></tr>' +
      '<tr><th>Código</th><th>Producto</th><th>Tienda</th><th>Vendió 30 días</th><th>Comprar</th><th>Costo</th><th>Subtotal</th></tr>' +
      compraRes.lineas.map(function (l) { return '<tr><td>' + esc(l.producto_id) + '</td><td>' + esc(l.descripcion || '') + '</td><td>' + esc(nombreTienda(l.loc)) + '</td><td>' + l.vendidos + '</td><td>' + l.comprar + '</td><td>' + l.costo.toFixed(2) + '</td><td>' + l.subtotal.toFixed(2) + '</td></tr>'; }).join('') +
      '<tr><td></td><td><b>Total</b></td><td></td><td></td><td></td><td></td><td><b>' + compraRes.gastado.toFixed(2) + '</b></td></tr>' +
      '<tr><td colspan="7"></td></tr><tr><th colspan="4">Pasar entre tiendas</th></tr><tr><th>Código</th><th>Producto</th><th>De</th><th>A</th><th>Unidades</th></tr>' +
      compraRes.pases.map(function (x) { return '<tr><td>' + esc(x.producto_id) + '</td><td>' + esc(x.descripcion || '') + '</td><td>' + esc(nombreTienda(x.de)) + '</td><td>' + esc(nombreTienda(x.a)) + '</td><td>' + x.unidades + '</td></tr>'; }).join('') +
      '</table>';
    _descargarXls(h, 'Compra_presupuesto_' + new Date().toISOString().slice(0, 10) + '.xls');
  }

  // ---------- Liquidar lo parado ----------
  var liqDatos = null;
  // Ofertas ya puestas (en este equipo): así la próxima vez no se sugiere otra rebaja sobre el precio ya rebajado.
  function ofertas() { try { return JSON.parse(localStorage.getItem('bc_ofertas_puestas') || '{}') || {}; } catch (e) { return {}; } }
  function marcarOferta(cod, precio) { try { var o = ofertas(); o[cod] = { precio: precio, fecha: new Date().toISOString().slice(0, 10) }; localStorage.setItem('bc_ofertas_puestas', JSON.stringify(o)); } catch (e) {} }
  function ofertaPuesta(x) { var o = ofertas()[String(x.codigo)]; return (o && Math.abs(Number(o.precio) - Number(x.precio)) < 0.01) ? o : null; }
  async function pintarLiquidar(cont) {
    if (!cont) return;
    cont.innerHTML = '<div class="card bc-cl-card" style="border-top:3px solid #d97706;"><p class="bc-cl-muted">Buscando mercancía parada…</p></div>';
    try {
      var r = await supabaseClient.rpc('stats_liquidar_parado', { p_dias: 90, p_lim: 300 });
      if (r.error) throw r.error;
      if (!r.data || r.data.error) throw new Error(r.data && r.data.error || 'sin datos');
      liqDatos = r.data;
    } catch (e) {
      try { logError('liquidar parado', e); } catch (_) {}
      cont.innerHTML = '<div class="card bc-cl-card" style="border-top:3px solid #d97706;"><h3 class="bc-cl-h"><i class="ti ti-tag" style="color:#d97706;"></i> Liquidar lo parado</h3>' +
        '<p style="color:#dc2626; margin:0 0 10px;">No se pudo cargar.</p><button class="btn btn-light bc-cl-btn" onclick="BcCompraLiquidar.recargarLiquidar()">Reintentar</button></div>';
      return;
    }
    var it = liqDatos.items || [];
    var recupera = it.reduce(function (s, x) { return s + (ofertaPuesta(x) ? x.precio * x.stock : (x.precio_oferta && !x.ya_al_costo ? x.precio_oferta * x.stock : 0)); }, 0);
    var filas = it.map(function (x) {
      var donde = Object.keys(x.donde || {}).map(function (k) { return esc(nombreTienda(k)) + ' ' + num(x.donde[k]); }).join(' · ');
      var parado = x.dias_parado == null ? '<span style="color:#dc2626;">Sin ventas desde ene-2025</span>' : num(x.dias_parado) + ' días';
      var accion;
      var puesta = ofertaPuesta(x);
      if (puesta) accion = '<span style="color:#16a34a; font-weight:600;">✓ Oferta puesta el ' + esc(puesta.fecha.split('-').reverse().join('/')) + '</span>';
      else if (!x.precio_oferta) accion = '<span class="bc-cl-muted">Sin costo en Info Plus</span>';
      else if (x.ya_al_costo) accion = '<span class="bc-cl-muted">Ya está al costo o por debajo</span>';
      else accion = '<button class="btn btn-blue bc-cl-btn" onclick="BcCompraLiquidar.ponerOferta(\'' + esc(x.codigo).replace(/'/g, '') + '\')"><i class="ti ti-tag"></i> Poner oferta</button>';
      return '<tr><td><b>' + esc(x.codigo) + '</b> ' + esc(x.descripcion || '') + '</td><td>' + donde + '</td><td>' + parado + '</td><td>' + rd(x.precio) +
        '</td><td>' + (x.precio_oferta && !x.ya_al_costo && !puesta ? '<b style="color:#d97706;">' + rd(x.precio_oferta) + '</b> <small>−' + Math.round((1 - x.precio_oferta / x.precio) * 100) + ' %</small>' : '—') +
        '</td><td>' + rd(x.costo) + '</td><td>' + accion + '</td></tr>';
    }).join('');
    cont.innerHTML = '<div class="card bc-cl-card" style="border-top:3px solid #d97706;">' +
      '<div class="bc-cl-sub" style="margin-top:0;"><h3 class="bc-cl-h" style="margin:0;"><i class="ti ti-tag" style="color:#d97706;"></i> Liquidar lo parado</h3>' +
      (it.length ? '<button class="btn btn-light bc-cl-btn" onclick="BcCompraLiquidar.excelLiquidar()"><i class="ti ti-file-spreadsheet"></i> Excel</button>' : '') + '</div>' +
      '<p class="bc-cl-muted">Mercancía de venta que no se vende hace <b>90 días o más</b> (sin piezas de reparación, Taller ni Garantía). ' +
      'Oferta sugerida: 10 % si lleva 3–6 meses, 20 % si lleva 6–12 meses y 30 % si pasa de un año, <b>nunca por debajo del costo</b>. ' +
      '«Poner oferta» abre el editor de precios con la oferta escrita: usted la revisa y confirma. ' +
      'Ojo: si algo entró hace poco y todavía no se ha vendido, también sale aquí; no lo ponga en oferta.</p>' +
      '<div class="bc-cl-chips">' + chip('Productos parados', num(liqDatos.total), '#d97706', 'con existencia') +
      chip('Dinero parado', rd(liqDatos.valor_costo), '#dc2626', 'a costo') +
      chip('Se recuperaría', rd(recupera), '#16a34a', 'vendiendo todo en oferta') + '</div>' +
      (it.length ? '<div class="table-wrap bc-cl-tabla"><table><thead><tr><th>Producto</th><th>Dónde está</th><th>Sin vender</th><th>Precio</th><th>Oferta</th><th>Costo</th><th></th></tr></thead><tbody>' + filas + '</tbody></table></div>'
        : '<p style="color:#16a34a;">✅ No hay mercancía de venta parada.</p>') + '</div>';
    etiquetar(cont);
  }

  async function ponerOferta(cod) {
    var x = (liqDatos && liqDatos.items || []).find(function (i) { return String(i.codigo) === String(cod); });
    if (!x || !x.precio_oferta) return;
    try { if (typeof _ensureInfoplusArticulos === 'function') await _ensureInfoplusArticulos(); } catch (e) {}
    if (typeof abrirEditarPreciosArticulo !== 'function') return;
    abrirEditarPreciosArticulo(cod);
    var p = document.getElementById('pc_1_precio'), m = document.getElementById('pc_1_minimo');
    if (!p || !m) return;
    var piso = Math.ceil(Number(x.costo) || 0);
    var minActual = Number(x.minimo) > 0 ? Number(x.minimo) : x.precio_oferta;
    p.value = x.precio_oferta;
    m.value = Math.max(piso, Math.min(minActual, x.precio_oferta));
    var cab = document.querySelector('#modalEditarPrecios .modal-body');
    if (cab) {
      var n = document.createElement('div');
      n.style.cssText = 'background:#fffbeb; border:1px solid #fcd34d; border-radius:10px; padding:10px 12px; font-size:13px; color:#92400e; margin-bottom:12px;';
      n.innerHTML = '<b>Oferta sugerida</b> para Cliente Final: ' + rd(x.precio_oferta) + ' (antes ' + rd(x.precio) + ', costo ' + rd(x.costo) + '). Revise el precio y el mínimo y toque «Guardar en Info Plus».';
      cab.insertBefore(n, cab.firstChild);
    }
    // Si se guarda (el editor se cierra y el precio de Cliente Final quedó en la oferta), se marca y se repinta.
    var vueltas = 0, t = setInterval(function () {
      if (document.getElementById('modalEditarPrecios') && ++vueltas < 1800) return;
      clearInterval(t);
      var a = (typeof _findInfoplusArt === 'function') ? _findInfoplusArt(cod) : null;
      var n1 = a && a.niveles && a.niveles['1'] != null ? Number(a.niveles['1']) : (a ? Number(a.precio) : NaN);
      if (a && Math.abs(n1 - Number(p.value || x.precio_oferta)) < 0.01 && Math.abs(n1 - Number(x.precio)) >= 0.01) {
        marcarOferta(String(cod), n1); x.precio = n1;
        pintarLiquidar(document.getElementById('bcLiquidarParado'));
      }
    }, 500);
  }

  function excelLiquidar() {
    if (!liqDatos || typeof _descargarXls !== 'function') return;
    var h = '<table><tr><th colspan="8">Liquidar lo parado · ' + new Date().toLocaleDateString('es-DO') + '</th></tr>' +
      '<tr><th>Código</th><th>Producto</th><th>Existencia</th><th>Días sin vender</th><th>Precio</th><th>Oferta sugerida</th><th>Costo</th><th>Dónde</th></tr>' +
      (liqDatos.items || []).map(function (x) {
        return '<tr><td>' + esc(x.codigo) + '</td><td>' + esc(x.descripcion || '') + '</td><td>' + x.stock + '</td><td>' + (x.dias_parado == null ? 'Sin ventas desde ene-2025' : x.dias_parado) +
          '</td><td>' + x.precio + '</td><td>' + (x.precio_oferta && !x.ya_al_costo ? x.precio_oferta : '') + '</td><td>' + x.costo + '</td><td>' +
          Object.keys(x.donde || {}).map(function (k) { return esc(nombreTienda(k)) + ' ' + x.donde[k]; }).join(', ') + '</td></tr>';
      }).join('') + '</table>';
    _descargarXls(h, 'Liquidar_parado_' + new Date().toISOString().slice(0, 10) + '.xls');
  }

  // Estilos: botones de 44 px, campo de 48 px con letra de 16 px (regla del dueño).
  try {
    var st = document.createElement('style');
    st.textContent = '.bc-cl-card{margin-bottom:15px}.bc-cl-h{margin:0 0 6px}.bc-cl-muted{color:var(--text-muted,#64748b);font-size:13px;margin:0 0 10px}' +
      '.bc-cl-fila{display:flex;gap:8px;flex-wrap:wrap}.bc-cl-input{flex:1;min-width:200px;height:48px;font-size:16px;padding:0 12px;border:1px solid #cbd5e1;border-radius:10px}' +
      '.bc-cl-btn{min-height:44px;min-width:44px;font-size:14px;padding:0 14px;display:inline-flex;align-items:center;gap:6px;justify-content:center}' +
      '.bc-cl-princ{min-height:48px;font-size:16px}.bc-cl-card .bc-cl-btn{min-height:44px!important;min-width:44px!important}' +
      '.bc-cl-chips{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:12px 0}' +
      '.bc-cl-chip{border:1px solid;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:2px}.bc-cl-chip small{color:#64748b;font-size:13px}.bc-cl-chip b{font-size:19px}.bc-cl-chip span{color:#94a3b8;font-size:13px}' +
      '.bc-cl-sub{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin:14px 0 6px;font-weight:700;font-size:14px}' +
      '.bc-cl-tabla{max-height:460px;overflow:auto}.bc-cl-tabla td.c{text-align:center}.bc-cl-tabla td,.bc-cl-tabla th{font-size:13px}';
    document.head.appendChild(st);
  } catch (e) {}

  window.BcCompraLiquidar = {
    repartir: repartir,
    pintar: function () { pintarCompra(document.getElementById('bcCompraPresupuesto')); pintarLiquidar(document.getElementById('bcLiquidarParado')); },
    calcular: calcular,
    recargarCompra: function () { pintarCompra(document.getElementById('bcCompraPresupuesto')); },
    recargarLiquidar: function () { pintarLiquidar(document.getElementById('bcLiquidarParado')); },
    ponerOferta: ponerOferta, excelCompra: excelCompra, excelLiquidar: excelLiquidar
  };
})();
