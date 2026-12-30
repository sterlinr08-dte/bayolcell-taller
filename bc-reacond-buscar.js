/* BAYOL CELL · Buscador del lote en Reacondicionados (30-dic-2026, dueño: «vamos a mover el buscador al lado de Marcar todos y
   ponerlo smart»). Va con bc-reacond-buscar.css.
   · La lupa va justo antes de «Marcar todos» (la misma lupa de bc-busqueda.js: abre y cierra igual).
   · Entiende modelo («16 pro max», «16 pm»), GB, color, técnico, etapa, código, «#5», los últimos números del IMEI,
     «sin color» y «sin técnico». No importan los acentos.
   · Varios IMEI pegados o un IMEI completo: los busca en todas las etapas y dice cuáles faltan.
   · Dice cuántos hay aquí y en las otras etapas; si no está en el lote, dice en cuál está.
   Solo filtra la vista: no escribe en la base. La regla la usan también los técnicos y el reporte del lote.
   Apagar: window.BC_RBUS=false o localStorage.bc_reacond_buscar_off='1'. */
(function () {
  'use strict';
  var off = window.BC_RBUS === false; try { off = off || localStorage.bc_reacond_buscar_off === '1'; } catch (e) {}
  if (off || window._reacondBuscaSmart) return;
  var doc = document, forzada = null, previa = '', ultima = null, memoPie = null, ritmo = [], memo = { q: null, p: null };
  var ETAPAS = [['recibido', 'Recibidos', 'recibido'], ['diagnostico', 'Diagnóstico', 'diagnostico evaluado'], ['reparacion', 'En reparación', 'reparacion proceso'], ['control_calidad', 'Control de calidad', 'control calidad revision'], ['listo_venta', 'Listo', 'listo'], ['despachado', 'Despachados', 'despachado vendido']];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function llano(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }
  function num(s) { return String(s || '').replace(/\D/g, ''); }
  function campo() { return doc.getElementById('reacondBusq'); }
  function sel() { return doc.getElementById('reacondFiltroEstado'); }
  function delLote() { return (cache.refurb || []).filter(function (r) { return r.lote_id === reacondLoteAbiertoId; }); }
  function etapaDe(e) { return ETAPAS.find(function (x) { return _reacondEquipoPasaEstado(e, x[0]); }); }
  function modelo(e) { return String(e.modelo || 'Sin modelo').replace(/^\s*(?:(?:iphone|apple|samsung|alcatel|xiaomi)\s+)?celular\s+/i, '').replace(/\s+/g, ' ').trim(); }
  function lindo(s) { return s === s.toUpperCase() ? s.toLowerCase().replace(/\biphone\b/g, 'iPhone').replace(/(^|\s)([a-zñ])(?!Phone)/g, function (a, b, c) { return b + c.toUpperCase(); }).replace(/\bI(?=Phone)/g, 'i').replace(/\b(x[rs]|se|\d+gb?)\b/gi, function (x) { return x.toUpperCase(); }) : s; }

  /* ---------- lo que se escribió ---------- */
  function partes(q) {
    if (memo.q === q) return memo.p;
    var s = llano(q).replace(/[,;|/]+/g, ' ').replace(/\b(\d+)\s+(gb|tb)\b/g, '$1$2').replace(/\bpm\b|\bpromax\b/g, 'pro max').replace(/\b(\d{2})(pro|plus|max|mini)\b/g, '$1 $2');
    // Entre comillas: ese modelo exacto (así van las sugerencias: «iPhone 16 Pro» no trae los Pro Max).
    var ex = /^"([^"]+)"$/.exec(llano(q)); if (ex) { memo = { q: q, p: { exacto: ex[1], imeis: [], pal: [] } }; return memo.p; }
    var p = { color: false, tec: false, imeis: [], pal: [] };
    s = s.replace(/\bsin color(es)?\b/g, function () { p.color = true; return ' '; }).replace(/\bsin (tecnico|asignar)\b/g, function () { p.tec = true; return ' '; });
    var largos = s.split(' ').map(num).filter(function (n) { return n.length >= 4; }), completos = largos.filter(function (n) { return n.length >= 14; });
    if (completos.length || (largos.length > 1 && s.split(' ').filter(Boolean).every(function (w) { return /^\d{4,}$/.test(w); }))) p.imeis = largos.filter(function (n, i) { return largos.indexOf(n) === i; });
    else p.pal = s.split(' ').filter(Boolean);
    memo = { q: q, p: p }; return p;
  }
  function tieneImei(e, n) { var i = num(e.imei); return !!i && (n.length >= 14 ? i === n : i.indexOf(n) >= 0); }
  function palabras(e) {
    var t = (cache.tecnicos || []).find(function (x) { return x.id === e.tecnico_asignado_id; }), et = etapaDe(e);
    return llano([e.modelo, e.marca, e.capacidad, e.color, t && t.nombre, et && et[2]].filter(Boolean).join(' ')).split(/[^a-z0-9]+/);
  }
  window._reacondBuscaSmart = function (e, q) {
    var p = partes(q);
    if (p.exacto) return llano(lindo(modelo(e))) === p.exacto;
    if (p.color && _eqColorReal(e)) return false;
    if (p.tec && e.tecnico_asignado_id) return false;
    if (p.imeis.length) return p.imeis.some(function (n) { return tieneImei(e, n); });
    if (!p.pal.length) return true;
    var w = palabras(e), imei = num(e.imei), cod = llano(e.articulo_codigo);
    return p.pal.every(function (x) {
      // Un número corto es el número completo: «12» es el 12, no los de 128GB. (El primer 1 o 2, mientras se escribe, no filtra.)
      if (/^#\d+$/.test(x)) return delLote().indexOf(e) + 1 === +x.slice(1);
      if (/^\d+$/.test(x)) return x.length >= 4 ? imei.indexOf(x) >= 0 || cod.indexOf(x) === 0 : x === '1' || x === '2' || w.some(function (y) { var m = /^[a-z]?(\d+)/.exec(y); return !!m && m[1] === x; }) || cod === x || (x.length === 3 && imei.slice(-3) === x);
      return w.some(function (y) { return y.indexOf(x) === 0; }) || (/\d/.test(x) && cod.indexOf(x) === 0);
    });
  };

  /* ---------- antes de dibujar: con IMEI completos se mira en todas las etapas ---------- */
  function antes() {
    var c = campo(), f = sel(); if (!c || !f) return; var q = c.value.trim(), ex = q && partes(q.toLowerCase()).imeis.length;
    if (q !== ultima) { ultima = q; if (typeof _uiListPages !== 'undefined') _uiListPages.reacondEquipos = 1; }
    if (ex) { if (forzada !== q) { if (forzada === null) previa = f.value; forzada = q; f.value = ''; } }
    else if (forzada !== null) { if (!f.value) f.value = previa; forzada = null; }
  }

  /* ---------- lugar: justo antes de «Marcar todos» ---------- */
  function colocar() {
    var c = campo(), lbl = doc.querySelector('#reacondDetalleLote .rcu-chk-card'), barra = lbl && lbl.closest('.rcu-barra'); if (!c || !barra) return null;
    var B = window.bcBusquedaPremium, ins = B && B.instancia(c), pieza = ins ? ins.marco : c;
    if (pieza.parentElement !== lbl.parentElement) { lbl.insertAdjacentElement('beforebegin', pieza); c.placeholder = 'Buscar modelo, IMEI, color…'; c.setAttribute('aria-label', 'Buscar en el lote'); }
    if (ins && ins.cont !== barra) { ins.cont = barra; ins.o = Object.assign({}, ins.o, { anchoMax: 380, enLinea: true, alAbrir: pie, alCerrar: pie }); }
    var i = doc.getElementById('rbusPie'); if (!i) { i = doc.createElement('div'); i.id = 'rbusPie'; i.setAttribute('role', 'status'); }
    // En el celular va debajo de la lupa (los otros botones quedan más abajo); en la PC, debajo de la barra.
    var cel = window.innerWidth <= 900, ref = cel ? lbl.parentElement : barra; if (ref.nextElementSibling !== i) ref.insertAdjacentElement('afterend', i);
    return i;
  }
  function chip(t, n, d, v) { return '<button type="button" class="rbus-ch" data-rbus="' + d + '" data-v="' + esc(v) + '">' + esc(t) + (n === '' ? '' : ' <b>' + n + '</b>') + '</button>'; }
  function pie() {
    var i = doc.getElementById('rbusPie'), c = campo(), f = sel(); if (!i || !c || !f) return;
    var q = c.value.toLowerCase().trim(), L = delLote().filter(function (e) { return (!_reacondFiltroTec || e.tecnico_asignado_id === _reacondFiltroTec) && _reacondPasaFecha(e); }), h = '';
    var ins = window.bcBusquedaPremium && window.bcBusquedaPremium.instancia(c), abierta = ins ? ins.abierto : doc.activeElement === c;
    if (!q) {
      if (abierta) { // sugerencias de lo que hay en esta etapa
        var A = L.filter(function (e) { return _reacondEquipoPasaEstado(e, f.value); }), g = {}, sc = A.filter(function (e) { return !_eqColorReal(e); }).length, st = A.filter(function (e) { return !e.tecnico_asignado_id; }).length;
        A.forEach(function (e) { var k = lindo(modelo(e)); g[k] = (g[k] || 0) + 1; });
        h = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; }).slice(0, 5).map(function (k) { return chip(k, g[k], 'q', '"' + k + '"'); }).join('') + (sc ? chip('Sin color', sc, 'q', 'sin color') : '') + (st ? chip('Sin técnico', st, 'q', 'sin técnico') : '');
      }
    } else {
      var M = L.filter(function (e) { return window._reacondBuscaSmart(e, q); }), aqui = M.filter(function (e) { return _reacondEquipoPasaEstado(e, f.value); }), p = partes(q), ver = window.innerWidth <= 900 ? chip('Ver', '', 'ver', '') : '';
      if (p.imeis.length) {
        var no = p.imeis.filter(function (n) { return !delLote().some(function (e) { return tieneImei(e, n); }); });
        h = '<span class="rbus-n">' + (p.imeis.length > 1 ? (p.imeis.length - no.length) + ' de ' + p.imeis.length + ' en este lote' : aqui.length ? '1 equipo' : 'No está en este lote') + '</span>' + (aqui.length ? ver : '') + no.map(function (n) { return otro(n) || (p.imeis.length > 1 ? '<span class="rbus-no">No está ···' + n.slice(-4) + '</span>' : ''); }).join('');
      } else {
        h = '<span class="rbus-n">' + (aqui.length === 1 ? '1 equipo' : aqui.length ? aqui.length + ' equipos' : 'Ninguno aquí') + '</span>' + (aqui.length ? ver : '');
        if (f.value) ETAPAS.forEach(function (x) { if (x[0] === f.value) return; var n = M.filter(function (e) { return _reacondEquipoPasaEstado(e, x[0]); }).length; if (n) h += chip(x[1], n, 'etapa', x[0]); });
        if (!M.length && q.length > 2) h += otro(q);
      }
    }
    if (memoPie !== h || !i.firstChild) { i.innerHTML = memoPie = h; i.scrollLeft = 0; } i.hidden = !h;
  }
  // En otro lote: hasta 3, con el botón para ir.
  function otro(q) {
    return (cache.refurb || []).filter(function (e) { return e.lote_id && e.lote_id !== reacondLoteAbiertoId && window._reacondBuscaSmart(e, q); }).slice(0, 3).map(function (e) {
      var l = (cache.lotes || []).find(function (x) { return x.id === e.lote_id; }); return l ? chip('···' + num(e.imei).slice(-4) + ' en ' + (l.codigo_lote || l.nombre || 'otro lote'), '', 'lote', e.id) : ''; }).join('');
  }
  // Resalta los números buscados dentro del IMEI.
  function resaltar(q) {
    var p = partes(q), N = p.imeis.concat(p.pal.filter(function (x) { return /^\d{3,}$/.test(x); })); if (!N.length) return;
    doc.querySelectorAll('#reacondEquiposLista .bcf-sub').forEach(function (s) {
      var t = s.textContent, k = t.indexOf('IMEI '); if (k < 0) return; k += 5;
      N.some(function (n) { var a = n.length === 3 && t.slice(-3) === n ? t.length - 3 : n.length > 3 ? t.indexOf(n, k) : -1; if (a < 0) return false; s.innerHTML = esc(t.slice(0, a)) + '<mark class="rbus-m">' + esc(n) + '</mark>' + esc(t.slice(a + n.length)); return true; });
    });
  }

  /* ---------- enganche ---------- */
  function envolver() {
    var o = window.renderDetalleLoteReacond; if (typeof o !== 'function' || o.__rbus) return;
    var w = function () {
      try { antes(); } catch (e) { console.warn('[reacond-buscar]', e); }
      var r = o.apply(this, arguments);
      try { colocar(); var c = campo(); if (c && c.value.trim()) resaltar(c.value.toLowerCase().trim()); pie(); } catch (e) { console.warn('[reacond-buscar]', e); }
      return r;
    };
    Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__rbus = true; window.renderDetalleLoteReacond = w;
    // Al abrir un lote, la búsqueda del lote anterior no se queda puesta.
    var a = window.abrirLoteReacond; window.abrirLoteReacond = function () { var c = campo(); if (c) c.value = ''; forzada = null; previa = ''; return a.apply(this, arguments); };
  }
  function poner(v) { var c = campo(); if (!c) return; c.value = v; c.dispatchEvent(new Event('input', { bubbles: true })); var B = window.bcBusquedaPremium, ins = B && B.instancia(c); if (ins && !ins.abierto) ins.abrir(); else c.focus({ preventScroll: true }); }
  doc.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('#rbusPie [data-rbus]'); if (!b) return; var v = b.getAttribute('data-v'), k = b.getAttribute('data-rbus');
    if (k === 'q') return poner(v);
    if (k === 'ver') { var c = campo(); if (c) c.blur(); return doc.getElementById('reacondEquiposLista').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    if (k === 'etapa') { sel().value = v; return window.renderDetalleLoteReacond(); }
    var e = (cache.refurb || []).find(function (x) { return x.id === v; }); if (e) _irAEquipoReacond(e.id, e.lote_id, String(e.imei || ''));
  });
  doc.addEventListener('focusin', function (ev) { if (ev.target.id === 'reacondBusq') pie(); });
  // Una lista pegada desde Excel o WhatsApp viene en renglones: el campo los juntaría en un solo número.
  doc.addEventListener('paste', function (ev) {
    if (ev.target.id !== 'reacondBusq') return; var t = (ev.clipboardData || {}).getData ? ev.clipboardData.getData('text') : ''; if (!/[\r\n\t]/.test(t)) return;
    ev.preventDefault(); poner(t.replace(/\s+/g, ' ').trim());
  });
  // Enter abre el equipo si quedó uno solo. Con la pistola (escribe muy rápido) solo lo deja a la vista y listo para leer otro.
  doc.addEventListener('keydown', function (ev) {
    if (ev.target.id !== 'reacondBusq') return;
    if (ev.key.length === 1) { ritmo.push(ev.timeStamp); if (ritmo.length > 12) ritmo.shift(); return; }
    if (ev.key !== 'Enter') return;
    var pistola = ritmo.length > 9 && (ritmo[ritmo.length - 1] - ritmo[ritmo.length - 10]) < 900 && ev.timeStamp - ritmo[ritmo.length - 1] < 400 && num(ev.target.value).length >= 14; ritmo = [];
    var c = ev.target, F = doc.querySelectorAll('#reacondEquiposLista .bcf-card');
    setTimeout(function () { if (pistola) return c.select(); if (c.value.trim() && F.length === 1) { var b = doc.querySelector('#reacondEquiposLista .bcf-card .bcf-abrir'); if (b) b.click(); } }, 0);
  }, true);
  envolver();
})();
