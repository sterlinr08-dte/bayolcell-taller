/* BAYOL CELL · Etiquetas de precio desde Info Plus (dueño, 04-dic-2026: módulo 2 copiado del programa de la PC de Moca).
   En «Etiquetas» agrega el botón «Etiquetas de precio (Info Plus)». Abre una ventana con los celulares que Info Plus tiene
   en el almacén (uno por IMEI, Edge infoplus-imei-almacen modo almacen_todo) y su precio normal (infoplus_articulos.precio).
   Se marcan y se imprime una etiqueta por equipo: MODELO, GB, precio grande e IMEI (diseño del programa de Moca, 2.25×1.25").
   · El administrador elige el almacén; los demás, el de su sucursal (_miAlmacenInfoplus).
   · Solo lee: no cambia nada en Info Plus ni en la base. Sin precio en Info Plus → no se puede marcar.
   · Imprime con QZ Tray (como imagen) si está conectado; si no, por el cuadro de impresión del navegador.
   Apagar: localStorage bc_eprecio_off='1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_eprecio_off') === '1') return; } catch (e) {}
  var doc = document;
  var TAMANOS = [
    { k: '57x32', w: 57, h: 32, n: '2.25 × 1.25 pulg. (como Moca)' },
    { k: '51x25', w: 51, h: 25, n: '2 × 1 pulg.' },
    { k: '76x51', w: 76, h: 51, n: '3 × 2 pulg.' },
    { k: '50x30', w: 50, h: 30, n: '50 × 30 mm' }
  ];
  var st = { alm: '', filas: [], sel: {}, busq: '', cargando: false, error: '' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tam() { var k = ''; try { k = localStorage.getItem('bc_eprecio_tam') || ''; } catch (e) {} return TAMANOS.find(function (t) { return t.k === k; }) || TAMANOS[0]; }
  function precioTxt(p) { return 'RD$' + Math.round(Number(p) || 0).toLocaleString('en-US'); }
  function gbDe(desc) { var m = String(desc || '').match(/(\d{2,4})\s*(GB|TB)\b/i); return m ? (m[1] + m[2].toUpperCase()) : ''; }
  function modeloDe(desc) {
    return String(desc || '').toUpperCase().replace(/^\s*(CELULAR|CELU|TELEFONO|TELÉFONO|SMARTPHONE)\s+/, '')
      .replace(/\b\d{2,4}\s*(GB|TB)\b/i, '').replace(/\s{2,}/g, ' ').trim();
  }
  function esAdmin() { try { return typeof isAdminUser === 'function' && isAdminUser(); } catch (e) { return false; } }
  function almacenes() { try { return PREF_ALMACENES.filter(function (a) { return ['1', '4', '7', '6'].indexOf(a.cod) >= 0; }); } catch (e) { return []; } }
  function nombreAlm(c) { var a = almacenes().find(function (x) { return x.cod === String(c); }); return a ? a.nom : ('Almacén ' + c); }
  function aviso(m, t) { try { toast(m, t); } catch (e) {} }

  // ---------- la etiqueta (mismo HTML para vista previa e impresión) ----------
  function htmlEtiqueta(f, t) {
    var H = t.h, W = t.w;
    var fMod = Math.max(2.6, H * 0.13), fGb = Math.max(2.2, H * 0.095), fPre = Math.min(H * 0.33, W * 0.17), fImei = Math.max(2, H * 0.08);
    return '<div class="bcep-lbl" style="width:' + W + 'mm;height:' + H + 'mm;box-sizing:border-box;padding:1.2mm 1.6mm;background:#fff;color:#000;' +
      'font-family:Segoe UI,Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      '<div style="font-size:' + fMod + 'mm;font-weight:800;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(f.modelo) + '</div>' +
      '<div style="font-size:' + fGb + 'mm;font-weight:700;line-height:1.1;border-bottom:0.5mm solid #000;padding-bottom:0.4mm;min-height:' + fGb + 'mm;">' + esc(f.gb || '') + '</div>' +
      '<div style="font-size:' + fPre + 'mm;font-weight:900;line-height:1;letter-spacing:-0.02em;white-space:nowrap;">' + esc(precioTxt(f.precio)) + '</div>' +
      '<div style="display:flex;justify-content:space-between;gap:1mm;font-size:' + fImei + 'mm;font-weight:700;line-height:1.1;">' +
        '<span>IMEI ' + esc(f.imei) + '</span><span>' + esc(f.codigo) + '</span></div>' +
      '</div>';
  }

  // ---------- datos ----------
  async function cargar() {
    st.cargando = true; st.error = ''; st.filas = []; st.sel = {}; pintar();
    try {
      if (typeof _ensureInfoplusArticulos === 'function') await _ensureInfoplusArticulos();
      var arts = {}; ((typeof cache !== 'undefined' && cache.infoplusArticulos) || []).forEach(function (a) { arts[String(a.codigo)] = a; });
      var r = await supabaseClient.functions.invoke('infoplus-imei-almacen', { body: { modo: 'almacen_todo', codalmacen: String(st.alm) } });
      if (r.error || !r.data || !r.data.ok) throw new Error('Info Plus no respondió');
      st.filas = (r.data.items || []).map(function (it) {
        var a = it.codigo ? arts[String(it.codigo)] : null, desc = (a && a.descripcion) || it.descripcion || '';
        return { imei: String(it.imei), codigo: it.codigo ? String(it.codigo) : '', modelo: modeloDe(desc), gb: gbDe(desc), precio: a ? Number(a.precio) || 0 : 0 };
      }).sort(function (x, y) { return x.modelo.localeCompare(y.modelo) || x.imei.localeCompare(y.imei); });
    } catch (e) {
      try { logError('Etiquetas de precio', e); } catch (_e) {}
      st.error = 'Info Plus no respondió.';
    }
    st.cargando = false; pintar();
  }
  function visibles() {
    var q = st.busq.trim().toUpperCase();
    return st.filas.filter(function (f) { return !q || (f.modelo + ' ' + f.gb + ' ' + f.imei + ' ' + f.codigo).toUpperCase().indexOf(q) >= 0; });
  }
  function elegidas() { return st.filas.filter(function (f) { return st.sel[f.imei]; }); }

  // ---------- ventana ----------
  function css() {
    if (doc.getElementById('bcep-css')) return;
    var s = doc.createElement('style'); s.id = 'bcep-css';
    s.textContent = '#bcepModal{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:14px;}' +
      '#bcepModal .caja{background:#fff;border-radius:16px;width:100%;max-width:980px;padding:16px;box-shadow:0 20px 60px rgba(15,23,42,.25);}' +
      '#bcepModal h3{margin:0;font-size:17px;}#bcepModal .fila{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px;}' +
      '#bcepModal select,#bcepModal input[type=search],#bcepModal input.gb{min-height:48px !important;height:48px !important;font-size:16px !important;border:1px solid #cbd5e1;border-radius:10px;padding:0 10px;box-sizing:border-box;}' +
      '#bcepModal input[type=search]{flex:1;min-width:180px;}#bcepModal .lista{margin-top:10px;max-height:46vh;overflow:auto;border:1px solid #e2e8f0;border-radius:12px;}' +
      '#bcepModal label.it{display:flex;align-items:center;gap:10px;min-height:52px;padding:6px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer;font-size:14px;}' +
      '#bcepModal label.it.no{opacity:.55;cursor:not-allowed;}#bcepModal label.it input[type=checkbox]{width:22px;height:22px;flex:none;}' +
      '#bcepModal .mod{font-weight:700;flex:1;min-width:0;overflow:hidden;}#bcepModal .imei{font-family:Consolas,monospace;font-size:13px;color:#475569;overflow-wrap:anywhere;}' +
      '#bcepModal .pre{font-weight:800;white-space:nowrap;}#bcepModal input.gb{width:86px;}' +
      '#bcepModal .btn{min-height:44px;}#bcepModal .principal{min-height:54px;font-size:16px;font-weight:800;}' +
      '#bcepModal .prev{display:flex;justify-content:center;padding:10px;background:#f8fafc;border-radius:12px;margin-top:10px;}' +
      '#bcepModal .prev .bcep-lbl{transform-origin:center;box-shadow:0 1px 4px rgba(0,0,0,.25);}' +
      '@media (max-width:640px){#bcepModal .imei{display:block;}#bcepModal input.gb{width:76px;}}';
    doc.head.appendChild(s);
  }
  function abrir() {
    css();
    var m = doc.getElementById('bcepModal'); if (m) m.remove();
    st.alm = esAdmin() ? (function () { try { return localStorage.getItem('bc_eprecio_alm') || (typeof _miAlmacenInfoplus === 'function' && _miAlmacenInfoplus()) || '4'; } catch (e) { return '4'; } })()
      : (typeof _miAlmacenInfoplus === 'function' ? _miAlmacenInfoplus() : '');
    m = doc.createElement('div'); m.id = 'bcepModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.addEventListener('click', function (e) { if (e.target === m) cerrar(); });
    doc.body.appendChild(m);
    if (!st.alm) { pintar('Sin sucursal asignada. Avise al administrador.'); return; }
    cargar();
  }
  function cerrar() { var m = doc.getElementById('bcepModal'); if (m) m.remove(); }
  function pintar(msgFijo) {
    var m = doc.getElementById('bcepModal'); if (!m) return;
    var t = tam(), vis = visibles(), n = elegidas().length;
    var selAlm = esAdmin() ? '<select id="bcepAlm" aria-label="Almacén">' + almacenes().map(function (a) { return '<option value="' + a.cod + '"' + (a.cod === String(st.alm) ? ' selected' : '') + '>' + esc(a.nom) + '</option>'; }).join('') + '</select>'
      : '<b>' + esc(nombreAlm(st.alm)) + '</b>';
    var selTam = '<select id="bcepTam" aria-label="Tamaño de etiqueta">' + TAMANOS.map(function (x) { return '<option value="' + x.k + '"' + (x.k === t.k ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</select>';
    var cuerpo;
    if (msgFijo) cuerpo = '<p style="font-size:14px;">' + esc(msgFijo) + '</p>';
    else if (st.cargando) cuerpo = '<p style="color:#475569;padding:18px;text-align:center;">Cargando…</p>';
    else if (st.error) cuerpo = '<p style="padding:14px;">' + esc(st.error) + ' <button type="button" class="btn btn-light" data-a="recargar">Reintentar</button></p>';
    else if (!st.filas.length) cuerpo = '<p style="padding:14px;">Sin celulares en este almacén</p>';
    else cuerpo = '<div class="lista">' + (vis.map(function (f) {
        var sinPrecio = !(f.precio > 0);
        return '<label class="it' + (sinPrecio ? ' no' : '') + '"><input type="checkbox" data-imei="' + esc(f.imei) + '"' + (st.sel[f.imei] ? ' checked' : '') + (sinPrecio ? ' disabled' : '') + '>' +
          '<span class="mod">' + esc(f.modelo) + ' <span class="imei">' + esc(f.imei) + '</span></span>' +
          '<input class="gb" data-gb="' + esc(f.imei) + '" value="' + esc(f.gb) + '" placeholder="GB" aria-label="GB" onclick="event.stopPropagation()">' +
          '<span class="pre">' + (sinPrecio ? 'sin precio' : esc(precioTxt(f.precio))) + '</span></label>';
      }).join('') || '<p style="padding:14px;">Sin resultados</p>') + '</div>';
    var prim = elegidas()[0] || vis.find(function (f) { return f.precio > 0; });
    var prev = prim ? '<div class="prev" aria-label="Vista previa">' + htmlEtiqueta(prim, t) + '</div>' : '';
    m.innerHTML = '<div class="caja">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><h3><i class="ti ti-tag"></i> Etiquetas de precio</h3>' +
      '<span style="display:flex; gap:6px;">' + (typeof _iAyuda === 'function' ? _iAyuda('etiquetaPrecio') : '') + '<button type="button" class="btn btn-light" data-a="cerrar" aria-label="Cerrar" style="min-width:44px;">✕</button></span></div>' +
      '<div class="fila">' + selAlm + selTam + '</div>' +
      (st.filas.length ? '<div class="fila"><input type="search" id="bcepBusq" style="height:48px !important;min-height:48px !important;font-size:16px !important;" placeholder="Modelo o IMEI" value="' + esc(st.busq) + '">' +
        '<button type="button" class="btn btn-light" data-a="todos">Marcar todos</button><button type="button" class="btn btn-light" data-a="ninguno">Ninguno</button></div>' : '') +
      cuerpo + prev +
      '<div class="fila" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-light" data-a="prueba"' + (prim ? '' : ' disabled') + '>Prueba</button>' +
        '<button type="button" class="btn btn-blue principal" data-a="imprimir"' + (n ? '' : ' disabled') + '><i class="ti ti-printer"></i> Imprimir ' + n + ' etiqueta' + (n === 1 ? '' : 's') + '</button>' +
      '</div>' +
      '</div>';
    var b = m.querySelector('#bcepBusq');
    if (b) { b.addEventListener('input', function () { st.busq = b.value; var pos = b.selectionStart; pintar(); var b2 = m.querySelector('#bcepBusq'); if (b2) { b2.focus(); try { b2.setSelectionRange(pos, pos); } catch (e) {} } }); }
    var sa = m.querySelector('#bcepAlm'); if (sa) sa.addEventListener('change', function () { st.alm = sa.value; try { localStorage.setItem('bc_eprecio_alm', st.alm); } catch (e) {} cargar(); });
    var stm = m.querySelector('#bcepTam'); if (stm) stm.addEventListener('change', function () { try { localStorage.setItem('bc_eprecio_tam', stm.value); } catch (e) {} pintar(); });
    [].forEach.call(m.querySelectorAll('input[data-imei]'), function (c) { c.addEventListener('change', function () { st.sel[c.dataset.imei] = c.checked; pintar(); }); });
    [].forEach.call(m.querySelectorAll('input[data-gb]'), function (g) { g.addEventListener('change', function () { var f = st.filas.find(function (x) { return x.imei === g.dataset.gb; }); if (f) f.gb = g.value.trim().toUpperCase(); pintar(); }); });
    [].forEach.call(m.querySelectorAll('[data-a]'), function (x) { x.addEventListener('click', function (e) { e.preventDefault(); accion(x.dataset.a); }); });
  }
  function accion(a) {
    if (a === 'cerrar') return cerrar();
    if (a === 'recargar') return cargar();
    if (a === 'todos') { visibles().forEach(function (f) { if (f.precio > 0) st.sel[f.imei] = true; }); return pintar(); }
    if (a === 'ninguno') { st.sel = {}; return pintar(); }
    if (a === 'prueba') { var p = elegidas()[0] || visibles().find(function (f) { return f.precio > 0; }); if (p) imprimir([p]); return; }
    if (a === 'imprimir') return imprimir(elegidas());
  }

  // ---------- imprimir ----------
  var imprimiendo = false;
  async function imprimir(lista) {
    if (imprimiendo || !lista.length) return;
    imprimiendo = true;
    var t = tam();
    try {
      if (typeof _qzConectado !== 'undefined' && _qzConectado && typeof qzImprimirHtmlComoImagen === 'function' && typeof html2canvas === 'function') {
        var okTodas = true;
        for (var i = 0; i < lista.length; i++) {
          var c = doc.createElement('div'); c.style.cssText = 'position:fixed;left:-9999px;top:0;background:#fff;';
          c.innerHTML = htmlEtiqueta(lista[i], t); doc.body.appendChild(c);
          var ok = false; try { ok = await qzImprimirHtmlComoImagen(c.firstElementChild, t.w, t.h, 1, 'labels'); } finally { c.remove(); }
          if (!ok) { okTodas = false; break; }
        }
        if (okTodas) { aviso(lista.length === 1 ? '1 etiqueta enviada' : lista.length + ' etiquetas enviadas'); return; }
      }
      var w = window.open('', '_blank');
      if (!w) { aviso('Permita ventanas emergentes', 'error'); return; }
      w.document.write('<html><head><meta charset="utf-8"><title>Etiquetas de precio</title><style>@page{size:' + t.w + 'mm ' + t.h + 'mm;margin:0;}' +
        'html,body{margin:0;padding:0;}.bcep-lbl{page-break-after:always;break-after:page;}.bcep-lbl:last-child{page-break-after:auto;break-after:auto;}</style></head><body>' +
        lista.map(function (f) { return htmlEtiqueta(f, t); }).join('') + '</body></html>');
      w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 300);
    } catch (e) {
      try { logError('Imprimir etiquetas de precio', e); toastError('No se pudo imprimir: ' + getFriendlyError(e)); } catch (_e) {}
    } finally { imprimiendo = false; }
  }

  // ---------- botón en «Etiquetas» ----------
  function ponerBoton() {
    var v = doc.getElementById('v-etiquetas'); if (!v || doc.getElementById('bcepBtn')) return !!v;
    var h2 = v.querySelector('h2'); if (!h2) return false;
    var b = doc.createElement('button'); b.type = 'button'; b.id = 'bcepBtn'; b.className = 'btn btn-blue';
    b.style.cssText = 'min-height:44px;margin-left:auto;font-size:14px;font-weight:700;';
    b.innerHTML = '<i class="ti ti-tags"></i> Etiquetas de precio';
    b.addEventListener('click', abrir);
    h2.appendChild(b); return true;
  }
  try { if (typeof AYUDAS !== 'undefined') AYUDAS.etiquetaPrecio = { titulo: 'Etiquetas de precio', html: '<ul style="padding-left:18px; margin:6px 0;"><li>Salen los celulares que Info Plus tiene en el almacén, uno por IMEI.</li><li>El precio es el <b>precio normal de Info Plus</b>. Para cambiarlo, cámbielo en Info Plus (se copia cada 30 min).</li><li>Los GB salen de la descripción; se pueden corregir antes de imprimir.</li><li>Sin precio en Info Plus no se puede marcar.</li><li><b>Prueba</b> imprime una sola para ver si cuadra con el rollo.</li></ul>' }; } catch (e) {}
  window.bcEtiquetaPrecio = { abrir: abrir, htmlEtiqueta: htmlEtiqueta, modeloDe: modeloDe, gbDe: gbDe, _st: st };
  if (!ponerBoton()) { var n = 0, iv = setInterval(function () { if (ponerBoton() || ++n > 40) clearInterval(iv); }, 500); }
})();
