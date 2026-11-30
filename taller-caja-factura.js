/* taller-caja-factura.js · 30-nov-2026
   Botón «Facturar» de la cajera (opción A del dueño: «la cajera cobra lo que ya está»), Navarrete primero.
   VERSIÓN DE PRUEBA: arma la factura con la función del servidor infoplus-factura-preparar y la muestra,
   pero NO la envía a Info Plus ni gasta NCF. La factura real se activará con el OK del dueño.
   Pasos: 1) número de prefactura  2) se lee de Info Plus  3) IMEI de cada equipo  4) forma de pago  5) vista previa.
   Solo con el permiso «Cobrar pagos» (ventas_cobrar) o administrador; el servidor lo vuelve a revisar.
   Apagar: localStorage.bc_caja_off = '1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_caja_off') === '1') return; } catch (_e) { /* sin almacenamiento */ }

  var ESTADO = { pref: '', forma: 'efectivo', imeis: [], ultimo: null, ocupado: false };
  var FORMAS = [['efectivo', 'Efectivo', 'ti-cash'], ['tarjeta', 'Tarjeta', 'ti-credit-card'], ['transferencia', 'Transferencia', 'ti-building-bank']];

  function puede() {
    try { return typeof tienePermiso === 'function' && tienePermiso('ventas_cobrar'); } catch (_e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rd(n) { return 'RD$ ' + Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function css() {
    if (document.getElementById('bcCajaCss')) return;
    var st = document.createElement('style'); st.id = 'bcCajaCss';
    st.textContent = [
      '.bccf-fondo{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9998;display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:env(safe-area-inset-top,0) 0 24px}',
      '.bccf-caja{background:var(--bg-card,#fff);color:var(--text-primary,#0f172a);width:min(560px,100%);margin:16px;border-radius:16px;box-shadow:0 20px 50px rgba(0,0,0,.25);padding:18px 16px 20px;font-size:15px}',
      '.bccf-cab{display:flex;align-items:center;gap:10px;margin-bottom:6px}.bccf-cab h3{margin:0;font-size:19px;flex:1}',
      '.bccf-x{min-width:44px;min-height:44px;border:0;border-radius:12px;background:transparent;font-size:22px;cursor:pointer;color:inherit}',
      '.bccf-prueba{background:#fff7ed;color:#9a3412;border:1px solid #fed7aa;border-radius:10px;padding:8px 10px;font-size:13px;margin:6px 0 12px}',
      '.bccf-lbl{display:block;font-size:13px;font-weight:600;margin:12px 0 6px;color:var(--text-secondary,#475569)}',
      '.bccf-fila{display:flex;gap:8px}',
      '.bccf-in{flex:1;min-height:48px;font-size:16px;padding:0 12px;border:1px solid var(--border-color,#cbd5e1);border-radius:12px;background:var(--bg-input,#fff);color:inherit;box-sizing:border-box;width:100%}',
      '.bccf-btn{min-height:48px;min-width:44px;padding:0 16px;border-radius:12px;border:1px solid var(--border-color,#cbd5e1);background:var(--bg-card,#fff);color:inherit;font-size:15px;font-weight:600;cursor:pointer}',
      '.bccf-btn[disabled]{opacity:.5;cursor:not-allowed}',
      '.bccf-pri{width:100%;min-height:54px;margin-top:16px;background:#1d4ed8;border-color:#1d4ed8;color:#fff;font-size:16px}',
      '.bccf-formas{display:flex;gap:8px;flex-wrap:wrap}.bccf-forma{flex:1 1 30%;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;font-size:14px;min-width:0}',
      '.bccf-forma[aria-pressed="true"]{background:#1d4ed8;border-color:#1d4ed8;color:#fff}',
      '.bccf-res{margin-top:12px;border:1px solid var(--border-color,#e2e8f0);border-radius:12px;padding:12px}',
      '.bccf-dato{display:flex;justify-content:space-between;gap:12px;padding:4px 0;font-size:14px}.bccf-dato b{text-align:right}',
      '.bccf-lin{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--border-color,#eef2f7);font-size:14px;font-variant-numeric:tabular-nums}',
      '.bccf-lin b,.bccf-total span:last-child{white-space:nowrap}',
      '.bccf-total{display:flex;justify-content:space-between;font-size:18px;font-weight:700;padding-top:8px;font-variant-numeric:tabular-nums}',
      '.bccf-err{background:#fef2f2;color:#991b1b;border:1px solid #fecaca;border-radius:10px;padding:8px 10px;font-size:14px;margin-top:8px}',
      '.bccf-av{background:#fffbeb;color:#92400e;border:1px solid #fde68a;border-radius:10px;padding:8px 10px;font-size:13px;margin-top:8px}',
      '.bccf-ok{background:#f0fdf4;color:#166534;border:1px solid #bbf7d0;border-radius:10px;padding:10px;font-size:14px;margin-top:12px}',
      '.bccf-chip{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 6px 0 12px;border-radius:22px;background:var(--bg-hover,#f1f5f9);margin:4px 6px 0 0;font-size:14px;font-variant-numeric:tabular-nums}',
      '.bccf-chip button{min-width:44px;min-height:44px;border:0;background:transparent;font-size:18px;cursor:pointer;color:inherit}',
      '.bccf-tag{display:inline-block;padding:2px 8px;border-radius:8px;font-size:13px;font-weight:600}',
      '.bccf-may{background:#ede9fe;color:#5b21b6}.bccf-fin{background:#e0f2fe;color:#075985}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function cerrar() { var f = document.getElementById('bcCajaFondo'); if (f) f.remove(); }

  function abrir() {
    if (!puede()) { if (typeof toast === 'function') toast('Necesita el permiso «Cobrar pagos» para facturar.', 'error'); return; }
    css(); cerrar();
    ESTADO = { pref: '', forma: 'efectivo', imeis: [], ultimo: null, ocupado: false };
    var f = document.createElement('div'); f.className = 'bccf-fondo'; f.id = 'bcCajaFondo';
    f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-labelledby', 'bccfTitulo');
    f.addEventListener('click', function (e) { if (e.target === f) cerrar(); });
    f.innerHTML = '<div class="bccf-caja"><div class="bccf-cab"><h3 id="bccfTitulo"><i class="ti ti-receipt"></i> Facturar prefactura</h3>' +
      '<button type="button" class="bccf-x" aria-label="Cerrar" id="bccfCerrar">×</button></div>' +
      '<div class="bccf-prueba"><b>Versión de prueba.</b> Muestra la factura tal como saldría, pero no la envía a Info Plus ni gasta comprobante. Por ahora: solo Navarrete y de contado.</div>' +
      '<label class="bccf-lbl" for="bccfPref">Número de la prefactura</label>' +
      '<div class="bccf-fila"><input id="bccfPref" class="bccf-in" inputmode="numeric" autocomplete="off" placeholder="Ej. 120993">' +
      '<button type="button" class="bccf-btn" id="bccfBuscar">Buscar</button></div>' +
      '<div id="bccfCuerpo"></div></div>';
    document.body.appendChild(f);
    document.getElementById('bccfCerrar').onclick = cerrar;
    var inp = document.getElementById('bccfPref');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); buscar(); } });
    document.getElementById('bccfBuscar').onclick = buscar;
    document.addEventListener('keydown', escTecla);
    setTimeout(function () { inp.focus(); }, 30);
  }
  function escTecla(e) { if (e.key === 'Escape' && document.getElementById('bcCajaFondo')) { cerrar(); document.removeEventListener('keydown', escTecla); } }

  function buscar() {
    var v = String((document.getElementById('bccfPref') || {}).value || '').replace(/\D/g, '');
    if (!v) { pintarError('Escriba el número de la prefactura.'); return; }
    if (v !== ESTADO.pref) { ESTADO.imeis = []; ESTADO.forma = 'efectivo'; }
    ESTADO.pref = v; preparar();
  }

  function preparar() {
    if (ESTADO.ocupado) return;
    ESTADO.ocupado = true;
    var cuerpo = document.getElementById('bccfCuerpo');
    if (cuerpo) cuerpo.innerHTML = '<p style="margin:14px 0;color:var(--text-secondary,#475569)">Leyendo la prefactura en Info Plus…</p>';
    var cli = window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null);
    if (!cli) { ESTADO.ocupado = false; pintarError('No hay conexión con el sistema.'); return; }
    cli.functions.invoke('infoplus-factura-preparar', { body: { codprefactura: ESTADO.pref, forma: ESTADO.forma, imeis: ESTADO.imeis } })
      .then(function (r) {
        ESTADO.ocupado = false;
        var d = r && r.data;
        if (!d && r && r.error && r.error.context && typeof r.error.context.json === 'function') {
          return r.error.context.json().then(function (j) { pintarError((j && j.error) || 'No se pudo preparar la factura.'); }, function () { pintarError('No se pudo preparar la factura.'); });
        }
        if (!d || !d.ok) { pintarError((d && d.error) || 'No se pudo preparar la factura.'); return; }
        ESTADO.ultimo = d; pintar(d);
      }, function () { ESTADO.ocupado = false; pintarError('No se pudo conectar. Intente de nuevo.'); });
  }

  function pintarError(msg) {
    var c = document.getElementById('bccfCuerpo'); if (c) c.innerHTML = '<div class="bccf-err" role="alert">' + esc(msg) + '</div>';
  }

  function pintar(d) {
    var c = document.getElementById('bccfCuerpo'); if (!c) return;
    var s = d.resumen || {}, lineas = d.lineas || [];
    var tipo = s.nivel === 2 ? '<span class="bccf-tag bccf-may">Por mayor</span>' : '<span class="bccf-tag bccf-fin">Cliente final</span>';
    var h = '<div class="bccf-res">' +
      '<div class="bccf-dato"><span>Prefactura</span><b>#' + esc(s.codprefactura) + ' · ' + esc(s.tienda) + '</b></div>' +
      '<div class="bccf-dato"><span>Vendedor</span><b>' + esc(s.vendedor_nombre || '') + ' (' + esc(s.vendedor) + ')</b></div>' +
      '<div class="bccf-dato"><span>Cliente</span><b>' + esc(s.cliente_nombre || s.cliente) + '</b></div>' +
      '<div class="bccf-dato"><span>Tipo de venta</span><b>' + tipo + '</b></div>';
    lineas.forEach(function (l) {
      h += '<div class="bccf-lin"><span>' + esc(l.cantidad) + ' × ' + esc(l.descripcion || l.codarticulo) + (l.serial ? ' <i class="ti ti-barcode" title="Lleva IMEI"></i>' : '') + '</span><b>' + rd(l.precio * l.cantidad) + '</b></div>';
    });
    h += '<div class="bccf-total"><span>Total</span><span>' + rd(s.total) + '</span></div></div>';

    // IMEI
    var faltan = d.faltan_imeis || [];
    var hayImei = lineas.some(function (l) { return l.serial; });
    if (hayImei) {
      h += '<label class="bccf-lbl" for="bccfImei">IMEI de los equipos</label>';
      faltan.forEach(function (x) { h += '<div class="bccf-av">Falta ' + x.faltan + ' IMEI de: ' + esc(x.descripcion || x.codarticulo) + '</div>'; });
      h += '<div class="bccf-fila"><input id="bccfImei" class="bccf-in" inputmode="numeric" autocomplete="off" placeholder="Escanee o escriba el IMEI">' +
        '<button type="button" class="bccf-btn" id="bccfImeiAdd">Agregar</button></div><div>';
      ESTADO.imeis.forEach(function (im, i) { h += '<span class="bccf-chip">' + esc(im) + '<button type="button" aria-label="Quitar IMEI ' + esc(im) + '" data-i="' + i + '">×</button></span>'; });
      h += '</div>';
    }

    // Forma de pago
    h += '<span class="bccf-lbl">Forma de pago</span><div class="bccf-formas" role="group" aria-label="Forma de pago">';
    FORMAS.forEach(function (fp) { h += '<button type="button" class="bccf-btn bccf-forma" data-f="' + fp[0] + '" aria-pressed="' + (ESTADO.forma === fp[0]) + '"><i class="ti ' + fp[2] + '"></i> ' + fp[1] + '</button>'; });
    h += '</div>';

    if (d.aviso_fijo) h += '<div class="bccf-av"><b>Importante:</b> ' + esc(d.aviso_fijo) + '</div>';
    (d.errores || []).forEach(function (e) { h += '<div class="bccf-err" role="alert">' + esc(e) + '</div>'; });
    (d.avisos || []).forEach(function (a) { h += '<div class="bccf-av">' + esc(a) + '</div>'; });
    if (d.listo) h += '<div class="bccf-ok"><b>Vista previa lista.</b> Así saldría la factura en Info Plus. Esta versión <b>no la envía</b>: el comprobante lo pone Info Plus al facturar de verdad. Si una factura sale mal, se anula con el botón «Anular» de Info Plus.</div>';
    h += '<button type="button" class="bccf-btn bccf-pri" id="bccfFacturar" ' + (d.listo ? '' : 'disabled') + '>Facturar ' + rd(s.total) + ' (prueba)</button>';
    c.innerHTML = h;

    var ii = document.getElementById('bccfImei');
    if (ii) {
      var add = function () { var v = String(ii.value || '').replace(/\D/g, ''); if (v.length < 14) { ii.focus(); return; } if (ESTADO.imeis.indexOf(v) < 0) ESTADO.imeis.push(v); preparar(); };
      ii.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      document.getElementById('bccfImeiAdd').onclick = add;
      if (faltan.length) setTimeout(function () { ii.focus(); }, 30);
    }
    Array.prototype.forEach.call(c.querySelectorAll('.bccf-chip button'), function (b) { b.onclick = function () { ESTADO.imeis.splice(Number(b.getAttribute('data-i')), 1); preparar(); }; });
    Array.prototype.forEach.call(c.querySelectorAll('.bccf-forma'), function (b) { b.onclick = function () { if (ESTADO.forma === b.getAttribute('data-f')) return; ESTADO.forma = b.getAttribute('data-f'); preparar(); }; });
    var bf = document.getElementById('bccfFacturar');
    if (bf) bf.onclick = function () {
      if (typeof toast === 'function') toast('Prueba: la factura no se envió a Info Plus. Se activará cuando el dueño lo apruebe.', 'info');
    };
  }

  // Botón en Mi Trabajo, al lado de «Actualizar» (solo quien puede cobrar).
  function boton() {
    if (!puede()) return;
    var mt = document.querySelector('#v-miTrabajo > div > h2');
    if (!mt || document.getElementById('bccfAbrir')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'bccfAbrir'; b.className = 'bces-btn';
    b.style.cssText = 'margin-left:8px;font-size:13px;text-transform:none;letter-spacing:normal;white-space:nowrap;min-height:44px';
    b.innerHTML = '<i class="ti ti-receipt"></i> Facturar'; b.setAttribute('aria-label', 'Facturar una prefactura');
    b.onclick = abrir;
    mt.parentNode.insertBefore(b, mt.nextSibling);
  }
  window.abrirCajaFactura = abrir;
  setInterval(boton, 1500);
  document.addEventListener('DOMContentLoaded', boton);
})();
