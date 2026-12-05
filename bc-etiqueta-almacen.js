/* BAYOL CELL · Etiquetas de almacén (estante / gaveta) desde Info Plus (dueño, 05-dic-2026: módulo 3 del programa de la PC
   de Moca, opción «a»: piezas de Info Plus con una ubicación que escribe el empleado).
   En «Etiquetas» agrega el botón «Etiquetas de almacén». Abre una ventana con las piezas que Info Plus tiene con existencia en
   el almacén (sin celulares). Se escribe la ubicación de cada una (ej.: «Gaveta 3 - B»), se marcan y se imprimen:
   nombre de la pieza arriba, la ubicación en grande y el código + categoría abajo (diseño del programa de Moca).
   · El administrador elige el almacén; los demás, el de su sucursal (_miAlmacenInfoplus).
   · La ubicación se recuerda en ESTE equipo (localStorage) para la próxima vez. Solo lee Info Plus: no cambia nada allá.
   Apagar: localStorage bc_ealm_off='1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_ealm_off') === '1') return; } catch (e) {}
  var doc = document;
  var TAMANOS = [
    { k: '57x32', w: 57, h: 32, n: '2.25 × 1.25 pulg. (como Moca)' },
    { k: '51x25', w: 51, h: 25, n: '2 × 1 pulg.' },
    { k: '76x51', w: 76, h: 51, n: '3 × 2 pulg.' },
    { k: '50x30', w: 50, h: 30, n: '50 × 30 mm' }
  ];
  var st = { alm: '', filas: [], sel: {}, busq: '', cat: '', cargando: false, error: '' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tam() { var k = ''; try { k = localStorage.getItem('bc_ealm_tam') || ''; } catch (e) {} return TAMANOS.find(function (t) { return t.k === k; }) || TAMANOS[0]; }
  function esAdmin() { try { return typeof isAdminUser === 'function' && isAdminUser(); } catch (e) { return false; } }
  function almacenes() { try { return PREF_ALMACENES.filter(function (a) { return ['1', '4', '7', '6'].indexOf(a.cod) >= 0; }); } catch (e) { return []; } }
  function nombreAlm(c) { var a = almacenes().find(function (x) { return x.cod === String(c); }); return a ? a.nom : ('Almacén ' + c); }
  function aviso(m, t) { try { toast(m, t); } catch (e) {} }
  function catDe(desc) { try { return typeof _invCatDe === 'function' ? _invCatDe(desc) : 'OTROS'; } catch (e) { return 'OTROS'; } }
  function catNombre(k) { var l = ''; try { l = typeof _invCatLbl === 'function' ? _invCatLbl(k) : k; } catch (e) { l = k; } return String(l || '').replace(/^[^\p{L}\p{N}]+/u, '').trim(); }
  function titulo(s) { return String(s || '').toLowerCase().replace(/(^|[\s(/-])\S/g, function (x) { return x.toUpperCase(); }); }
  // Ubicación guardada en este equipo, por almacén y código.
  function claveUb(c) { return 'bc_ealm_ub_' + st.alm + '_' + c; }
  function leerUb(c) { try { return localStorage.getItem(claveUb(c)) || ''; } catch (e) { return ''; } }
  function guardarUb(c, v) { try { if (v) localStorage.setItem(claveUb(c), v); else localStorage.removeItem(claveUb(c)); } catch (e) {} }

  // ---------- la etiqueta (mismo HTML para vista previa e impresión) ----------
  function htmlEtiqueta(f, t) {
    var H = t.h, W = t.w, ub = f.ubicacion || '';
    var fNom = Math.max(2.6, H * 0.11), fUb = Math.min(H * 0.27, W * (ub.length > 12 ? 0.075 : 0.11)), fPie = Math.max(2, H * 0.085);
    return '<div class="bcea-lbl" style="width:' + W + 'mm;height:' + H + 'mm;box-sizing:border-box;padding:1.2mm 1.8mm;background:#fff;color:#000;' +
      'font-family:Segoe UI,Arial,sans-serif;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;">' +
      '<div style="font-size:' + (f.descripcion.length > 26 ? fNom * 0.82 : fNom) + 'mm;font-weight:800;line-height:1.08;border-bottom:0.5mm solid #000;padding-bottom:0.6mm;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + esc(titulo(f.descripcion)) + '</div>' +
      '<div style="font-size:' + fUb + 'mm;font-weight:900;line-height:1;text-align:center;white-space:nowrap;overflow:hidden;letter-spacing:-0.01em;">' + esc(ub || '—') + '</div>' +
      '<div style="display:flex;justify-content:space-between;gap:1mm;font-size:' + fPie + 'mm;font-weight:800;line-height:1.1;border-top:0.5mm solid #000;padding-top:0.6mm;">' +
        '<span>Cód. ' + esc(f.codigo) + '</span><span>' + esc(catNombre(f.cat)) + '</span></div>' +
      '</div>';
  }

  // ---------- datos (de la copia de artículos de Info Plus que ya usa el taller) ----------
  async function cargar() {
    st.cargando = true; st.error = ''; st.filas = []; st.sel = {}; pintar();
    try {
      if (typeof _ensureInfoplusArticulos === 'function') await _ensureInfoplusArticulos();
      var arts = (typeof cache !== 'undefined' && cache.infoplusArticulos) || [];
      if (!arts.length) throw new Error('sin artículos');
      st.filas = arts.filter(function (a) { return Number(((a.existencias || {})[String(st.alm)]) || 0) > 0; })
        .map(function (a) { var c = catDe(a.descripcion); return { codigo: String(a.codigo), descripcion: String(a.descripcion || a.codigo), cat: c, ubicacion: leerUb(String(a.codigo)) }; })
        .filter(function (f) { return f.cat !== 'CELULARES'; })
        .sort(function (x, y) { return x.descripcion.localeCompare(y.descripcion, 'es', { numeric: true }); });
    } catch (e) {
      try { logError('Etiquetas de almacén', e); } catch (_e) {}
      st.error = 'Info Plus no respondió.';
    }
    st.cargando = false; pintar();
  }
  function visibles() {
    var q = st.busq.trim().toUpperCase();
    return st.filas.filter(function (f) { return (!st.cat || f.cat === st.cat) && (!q || (f.descripcion + ' ' + f.codigo + ' ' + f.ubicacion).toUpperCase().indexOf(q) >= 0); });
  }
  function elegidas() { return st.filas.filter(function (f) { return st.sel[f.codigo]; }); }

  // ---------- ventana ----------
  function css() {
    if (doc.getElementById('bcea-css')) return;
    var s = doc.createElement('style'); s.id = 'bcea-css';
    s.textContent = '#bceaModal{position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:14px;}' +
      '#bceaModal .caja{background:#fff;border-radius:16px;width:100%;max-width:1040px;padding:16px;box-shadow:0 20px 60px rgba(15,23,42,.25);}' +
      '#bceaModal h3{margin:0;font-size:17px;}#bceaModal .fila{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:10px;}' +
      '#bceaModal select{width:auto !important;max-width:100%;}#bceaModal select,#bceaModal input[type=search],#bceaModal input.ub{min-height:48px !important;height:48px !important;font-size:16px !important;border:1px solid #cbd5e1;border-radius:10px;padding:0 10px;box-sizing:border-box;}' +
      '#bceaModal input[type=search]{flex:1;min-width:200px;}#bceaModal .lista{margin-top:10px;max-height:48vh;overflow:auto;border:1px solid #e2e8f0;border-radius:12px;}' +
      '#bceaModal label.it{display:flex;align-items:center;gap:10px;min-height:56px;padding:4px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer;font-size:14.5px;}' +
      '#bceaModal label.it input[type=checkbox]{width:22px;height:22px;flex:none;}' +
      '#bceaModal .nom{font-weight:700;flex:1;min-width:0;}#bceaModal .cod{color:#475569;font-size:13px;font-weight:600;}' +
      '#bceaModal input.ub{width:220px;}#bceaModal .btn{min-height:44px;}#bceaModal .principal{min-height:54px;font-size:16px;font-weight:800;}' +
      '#bceaModal .prev{display:flex;justify-content:center;padding:10px;background:#f8fafc;border-radius:12px;margin-top:10px;}' +
      '#bceaModal .prev .bcea-lbl{box-shadow:0 1px 4px rgba(0,0,0,.25);}' +
      '@media (max-width:640px){#bceaModal input.ub{width:130px;}}';
    doc.head.appendChild(s);
  }
  function abrir() {
    css();
    var m = doc.getElementById('bceaModal'); if (m) m.remove();
    st.alm = esAdmin() ? (function () { try { return localStorage.getItem('bc_ealm_alm') || (typeof _miAlmacenInfoplus === 'function' && _miAlmacenInfoplus()) || '4'; } catch (e) { return '4'; } })()
      : (typeof _miAlmacenInfoplus === 'function' ? _miAlmacenInfoplus() : '');
    st.alm = String(st.alm || ''); st.busq = ''; st.cat = '';
    m = doc.createElement('div'); m.id = 'bceaModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.addEventListener('click', function (e) { if (e.target === m) cerrar(); });
    doc.body.appendChild(m);
    if (!st.alm) { pintar('Sin sucursal asignada. Avise al administrador.'); return; }
    cargar();
  }
  function cerrar() { var m = doc.getElementById('bceaModal'); if (m) m.remove(); }
  function pintar(msgFijo) {
    var m = doc.getElementById('bceaModal'); if (!m) return;
    var t = tam(), vis = visibles(), n = elegidas().length;
    var selAlm = esAdmin() ? '<select id="bceaAlm" aria-label="Almacén">' + almacenes().map(function (a) { return '<option value="' + a.cod + '"' + (a.cod === String(st.alm) ? ' selected' : '') + '>' + esc(a.nom) + '</option>'; }).join('') + '</select>'
      : '<b>' + esc(nombreAlm(st.alm)) + '</b>';
    var selTam = '<select id="bceaTam" aria-label="Tamaño de etiqueta">' + TAMANOS.map(function (x) { return '<option value="' + x.k + '"' + (x.k === t.k ? ' selected' : '') + '>' + esc(x.n) + '</option>'; }).join('') + '</select>';
    var cats = {}; st.filas.forEach(function (f) { cats[f.cat] = (cats[f.cat] || 0) + 1; });
    var selCat = st.filas.length ? '<select id="bceaCat" aria-label="Categoría"><option value="">Todas las categorías</option>' + Object.keys(cats).sort().map(function (k) { return '<option value="' + esc(k) + '"' + (k === st.cat ? ' selected' : '') + '>' + esc(catNombre(k)) + ' (' + cats[k] + ')</option>'; }).join('') + '</select>' : '';
    var cuerpo;
    if (msgFijo) cuerpo = '<p style="font-size:14px;">' + esc(msgFijo) + '</p>';
    else if (st.cargando) cuerpo = '<p style="color:#475569;padding:18px;text-align:center;">Cargando…</p>';
    else if (st.error) cuerpo = '<p style="padding:14px;">' + esc(st.error) + ' <button type="button" class="btn btn-light" data-a="recargar">Reintentar</button></p>';
    else if (!st.filas.length) cuerpo = '<p style="padding:14px;">Sin piezas en este almacén</p>';
    else cuerpo = '<div class="lista">' + (vis.slice(0, 400).map(function (f) {
        return '<label class="it"><input type="checkbox" data-cod="' + esc(f.codigo) + '"' + (st.sel[f.codigo] ? ' checked' : '') + '>' +
          '<span class="nom">' + esc(titulo(f.descripcion)) + ' <span class="cod">· ' + esc(f.codigo) + '</span></span>' +
          '<input class="ub" data-ub="' + esc(f.codigo) + '" value="' + esc(f.ubicacion) + '" placeholder="Ubicación" aria-label="Ubicación" onclick="event.stopPropagation()">' +
          '</label>';
      }).join('') || '<p style="padding:14px;">Sin resultados</p>') + (vis.length > 400 ? '<p style="padding:10px 14px;color:#475569;">Busque para ver más (' + vis.length + ')</p>' : '') + '</div>';
    var prim = elegidas()[0] || vis[0];
    var prev = prim && !msgFijo && !st.cargando && !st.error ? '<div class="prev" aria-label="Vista previa">' + htmlEtiqueta(prim, t) + '</div>' : '';
    m.innerHTML = '<div class="caja">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><h3><i class="ti ti-building-warehouse"></i> Etiquetas de almacén</h3>' +
      '<span style="display:flex; gap:6px;">' + (typeof _iAyuda === 'function' ? _iAyuda('etiquetaAlmacen') : '') + '<button type="button" class="btn btn-light" data-a="cerrar" aria-label="Cerrar" style="min-width:44px;">✕</button></span></div>' +
      '<div class="fila">' + selAlm + selTam + selCat + '</div>' +
      (st.filas.length ? '<div class="fila"><input type="search" id="bceaBusq" style="height:48px !important;min-height:48px !important;font-size:16px !important;" placeholder="Pieza, código o ubicación" value="' + esc(st.busq) + '">' +
        '<button type="button" class="btn btn-light" data-a="todos">Marcar todos</button><button type="button" class="btn btn-light" data-a="ninguno">Ninguno</button></div>' : '') +
      cuerpo + prev +
      '<div class="fila" style="justify-content:flex-end;">' +
        '<button type="button" class="btn btn-light" data-a="prueba"' + (prim ? '' : ' disabled') + '>Prueba</button>' +
        '<button type="button" class="btn btn-blue principal" data-a="imprimir"' + (n ? '' : ' disabled') + '><i class="ti ti-printer"></i> Imprimir ' + n + ' etiqueta' + (n === 1 ? '' : 's') + '</button>' +
      '</div>' +
      '</div>';
    var b = m.querySelector('#bceaBusq');
    if (b) { b.addEventListener('input', function () { st.busq = b.value; var pos = b.selectionStart; pintar(); var b2 = m.querySelector('#bceaBusq'); if (b2) { b2.focus(); try { b2.setSelectionRange(pos, pos); } catch (e) {} } }); }
    var sa = m.querySelector('#bceaAlm'); if (sa) sa.addEventListener('change', function () { st.alm = sa.value; try { localStorage.setItem('bc_ealm_alm', st.alm); } catch (e) {} cargar(); });
    var stm = m.querySelector('#bceaTam'); if (stm) stm.addEventListener('change', function () { try { localStorage.setItem('bc_ealm_tam', stm.value); } catch (e) {} pintar(); });
    var sc = m.querySelector('#bceaCat'); if (sc) sc.addEventListener('change', function () { st.cat = sc.value; pintar(); });
    [].forEach.call(m.querySelectorAll('input[data-cod]'), function (c) { c.addEventListener('change', function () { st.sel[c.dataset.cod] = c.checked; pintar(); }); });
    [].forEach.call(m.querySelectorAll('input[data-ub]'), function (g) {
      g.addEventListener('change', function () {
        var f = st.filas.find(function (x) { return x.codigo === g.dataset.ub; }); if (!f) return;
        f.ubicacion = g.value.trim(); guardarUb(f.codigo, f.ubicacion);
        if (f.ubicacion) st.sel[f.codigo] = true;   // escribir la ubicación la marca para imprimir
        pintar();
      });
    });
    [].forEach.call(m.querySelectorAll('[data-a]'), function (x) { x.addEventListener('click', function (e) { e.preventDefault(); accion(x.dataset.a); }); });
  }
  function accion(a) {
    if (a === 'cerrar') return cerrar();
    if (a === 'recargar') return cargar();
    if (a === 'todos') { visibles().forEach(function (f) { st.sel[f.codigo] = true; }); return pintar(); }
    if (a === 'ninguno') { st.sel = {}; return pintar(); }
    if (a === 'prueba') { var p = elegidas()[0] || visibles()[0]; if (p) imprimir([p]); return; }
    if (a === 'imprimir') {
      var sinUb = elegidas().filter(function (f) { return !f.ubicacion; }).length;
      if (sinUb) { aviso(sinUb === 1 ? '1 sin ubicación' : sinUb + ' sin ubicación', 'error'); return; }
      return imprimir(elegidas());
    }
  }

  // ---------- imprimir (igual que las etiquetas de precio: QZ como imagen o cuadro del navegador) ----------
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
      w.document.write('<html><head><meta charset="utf-8"><title>Etiquetas de almacén</title><style>@page{size:' + t.w + 'mm ' + t.h + 'mm;margin:0;}' +
        'html,body{margin:0;padding:0;}.bcea-lbl{page-break-after:always;break-after:page;}.bcea-lbl:last-child{page-break-after:auto;break-after:auto;}</style></head><body>' +
        lista.map(function (f) { return htmlEtiqueta(f, t); }).join('') + '</body></html>');
      w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 300);
    } catch (e) {
      try { logError('Imprimir etiquetas de almacén', e); toastError('No se pudo imprimir: ' + getFriendlyError(e)); } catch (_e) {}
    } finally { imprimiendo = false; }
  }

  // ---------- botón en «Etiquetas» (al lado de «Etiquetas de precio») ----------
  function ponerBoton() {
    var v = doc.getElementById('v-etiquetas'); if (!v || doc.getElementById('bceaBtn')) return !!v;
    var h2 = v.querySelector('h2'); if (!h2) return false;
    var b = doc.createElement('button'); b.type = 'button'; b.id = 'bceaBtn'; b.className = 'btn btn-light';
    b.style.cssText = 'min-height:44px;margin-left:8px;font-size:14px;font-weight:700;';
    b.innerHTML = '<i class="ti ti-building-warehouse"></i> Etiquetas de almacén';
    b.addEventListener('click', abrir);
    var precio = doc.getElementById('bcepBtn');
    if (precio && precio.parentNode === h2) h2.insertBefore(b, precio.nextSibling); else { b.style.marginLeft = 'auto'; h2.appendChild(b); }
    return true;
  }
  try { if (typeof AYUDAS !== 'undefined') AYUDAS.etiquetaAlmacen = { titulo: 'Etiquetas de almacén', html: '<ul style="padding-left:18px; margin:6px 0;"><li>Salen las <b>piezas</b> que Info Plus tiene en el almacén (sin celulares).</li><li>Escriba la <b>ubicación</b> (ej.: Gaveta 3 - B): la pieza queda marcada y la ubicación se recuerda en este equipo.</li><li>La etiqueta lleva el nombre, la ubicación en grande y el código.</li><li><b>Prueba</b> imprime una sola para ver si cuadra con el rollo.</li><li>No cambia nada en Info Plus.</li></ul>' }; } catch (e) {}
  window.bcEtiquetaAlmacen = { abrir: abrir, htmlEtiqueta: htmlEtiqueta, _st: st };
  if (!ponerBoton()) { var n = 0, iv = setInterval(function () { if (ponerBoton() || ++n > 40) clearInterval(iv); }, 500); }
})();
