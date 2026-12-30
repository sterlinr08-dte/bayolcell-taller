/* BAYOL CELL · Panel de reparación del técnico (30-dic-2026, dueño: «ponlo hiper smart» → «B»). Va con taller-panel-tecnico.css.
   · Cada falla con su pieza en la misma fila; un toque la marca lista, con «Nota» y «Deshacer».
   · El botón de abajo dice siempre lo que toca: recibir, confirmar la pieza, lo que falta o enviar a revisión.
   · Lo que casi no se usa va en los tres puntos.
   Solo dibuja y llama a las funciones de siempre (mismos permisos, validaciones, historial e inventario).
   Lo llama abrirPanelProceso (taller-app.js) con los datos ya leídos.
   Apagar: window.BC_PTEC=false o localStorage.bc_panel_tecnico_off='1' (vuelve la ventana anterior). */
(function () {
  'use strict';
  var off = window.BC_PTEC === false; try { off = off || localStorage.bc_panel_tecnico_off === '1'; } catch (e) {}
  if (off || window.bcPanelTecnico) return;
  var D = null, ocupado = false, undo = null, undoT = 0, recarga = Promise.resolve(), foco = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function i(n) { return '<i class="ti ti-' + n + '" aria-hidden="true"></i>'; }
  function norm(s) { return String(s || '').trim().toLowerCase(); }
  function plata(n) { return 'RD$ ' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function yo() { return (sessionUser || {}).id; }
  function corto(n) { var p = String(n || '').trim().split(/\s+/)[0] || ''; return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); }
  function nombre(id) { var t = (cache.tecnicos || []).find(function (x) { return x.id === id; }); return t ? corto(t.nombre) : ''; }
  function marcas(s) { return s.replace(/\biphone\b/gi, 'iPhone').replace(/\b(samsung|xiaomi|redmi|motorola|huawei|ultra|plus|pro|max|mini)\b/gi, function (x) { return x.charAt(0).toUpperCase() + x.slice(1).toLowerCase(); }).replace(/\b(x[rs]|[a-z]\d{1,3}[a-z]?|\d+\s?gb?)\b/gi, function (x) { return x.toUpperCase(); }); }
  function frase(s) { s = String(s || '').trim().replace(/\s+/g, ' '); return s === s.toUpperCase() ? marcas(s.charAt(0) + s.slice(1).toLowerCase()) : s; }
  function modelo(m) { return frase(String(m || 'Equipo').replace(/^\s*CELULAR\s+/i, '')); }
  // Tipo de pieza que nombra una falla o una pieza. Pulir, subir o verificar no llevan pieza.
  var TIPOS = [['carga', /flex.*carga|\bpin\b|\bcarga\b/], ['audio', /flex.*audio|bocina|altavoz/], ['camara', /\bcam(ara)?\b/], ['housing', /housing/], ['marco', /\bmarco\b/], ['tapa', /\btapa\b/], ['glass', /\bglass\b/], ['bateria', /\bbat(eria)?\b/], ['pantalla', /\bpantalla\b|\btouch\b/]];
  function llano(s) { return norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function sinPieza(s) { return /\b(pulir|pulido|brillar|subir|mensaje|aviso|verificar|finalizar)\b/.test(llano(s)); }
  function tipo(s) { s = llano(s); var t = TIPOS.find(function (x) { return x[1].test(s); }); return t ? t[0] : ''; }
  function fecha(f) { var d = new Date(f); return isNaN(d) ? '' : d.toLocaleDateString('es-DO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Santo_Domingo' }); }
  function apruebaPiezas() { return !!tienePermiso('piezas_aprobar_extra'); }
  function soloCosto(p) { return !p.agregada_por_tecnico && !p.pieza_id && !!p.pieza_codigo; } // pieza de Info Plus: solo suma al costo
  function operativa(p) { return !!p.agregada_por_tecnico || !!p.pieza_id; } // la que el técnico pide y recibe (la misma regla que bloquea el envío)
  function viva(p) { return p.estado !== 'rechazada' && p.estado !== 'devuelta'; }
  function entregada(p) { return !soloCosto(p) && (p.estado === 'entregada' || p.estado === 'aprobada'); }
  function buscar(L, id) { return (L || []).find(function (x) { return x.id === id; }); }
  function mia(t) { return isAdminUser() || t.tecnico_id === yo(); }

  /* ---------- estado de una pieza en palabras ---------- */
  function estPieza(p) {
    if (soloCosto(p)) return ['Info Plus', 'gr', 'shopping-cart'];
    if (!operativa(p) && p.estado === 'aprobada') return ['Pieza externa', 'gr', 'package'];
    return { pendiente: ['Pieza pedida', 'av', 'clock'], solicitada: ['Pieza pedida', 'av', 'clock'], extra_pendiente: ['Falta aprobarla', 'av', 'clock'], entregada: ['Pieza entregada', 'av', 'truck'],
      aprobada: ['Pieza entregada', 'av', 'truck'], recibida: ['Pieza recibida', 'ok', 'package'], devolucion_pendiente: ['Devolución pedida', 'av', 'rotate-2'], devuelta: ['Devuelta', 'gr', 'rotate-2'], rechazada: ['Rechazada', 'mal', 'x'] }[p.estado] || [p.estado || '', 'gr', 'package'];
  }
  function lineaPieza(p, enFalla) {
    var e = estPieza(p), cant = Number(p.cantidad) > 1 ? ' ×' + p.cantidad : '';
    return '<small class="' + e[1] + '">' + i(e[2]) + ' ' + esc(enFalla && soloCosto(p) ? frase(p.pieza_nombre) : e[0]) + cant + '</small>' + (isAdminUser() && Number(p.costo_unitario) ? '<small>' + plata((p.cantidad || 1) * p.costo_unitario) + '</small>' : '');
  }
  // Acciones de una pieza: las mismas y para los mismos de antes.
  function accPieza(p) {
    var a = [], ad = apruebaPiezas();
    if (soloCosto(p)) { if (ad) a.push(['edit', 'Editar pieza', 'pz-editar'], ['trash', 'Quitar pieza', 'pz-quitar', 'mal']); }
    else if (p.estado === 'extra_pendiente') { if (ad) a.push(['check', 'Aprobar pieza', 'pz-aprobar'], ['x', 'Rechazar pieza', 'pz-rechazar', 'mal']); }
    else if (p.estado === 'devolucion_pendiente') { if (ad) a.push(['check', 'Aprobar devolución', 'pz-devsi'], ['x', 'Rechazar devolución', 'pz-devno', 'mal']); }
    else if (p.estado === 'pendiente') { if (ad) a.push(['truck', 'Entregar pieza', 'pz-entregar']); }
    else if (entregada(p)) a.push(['check', 'Recibí la pieza', 'pz-recibir']);
    else if (p.estado === 'recibida') a.push(['rotate-2', 'Devolver pieza', 'pz-devolver']);
    return a.map(function (x) { return { ic: x[0], t: x[1], a: x[2], id: p.id, c: x[3] }; });
  }

  /* ---------- lo que toca ahora ---------- */
  function paso() {
    var e = D.estado, q = D.eq, ad = apruebaPiezas(), todas = D.tareas, pend = todas.filter(function (t) { return t.estado !== 'hecha'; });
    if (D.malCarga) return { t: 'Reintentar', ic: 'refresh', a: 'recargar', nota: 'No se pudo cargar' };
    if (e === 'reasignado') return isAdminUser() || q.tecnico_asignado_id === yo() ? { t: 'Recibir con las piezas', ic: 'package-import', a: 'rec-piezas', dos: { t: 'Recibir limpio', a: 'rec-limpio' } } : { t: 'Espera a ' + (nombre(q.tecnico_asignado_id) || 'otro técnico'), quieto: 1 };
    if (e === 'reparacion_externa') return _esGarantiaChina(q) ? { t: 'Volvió de Garantía China', ic: 'rotate', a: 'volvio-china' } : { t: 'Volvió al taller', ic: 'rotate', a: 'volvio' };
    if (e === 'listo_revision') return isAdminUser() || ad ? { t: 'Aprobar', ic: 'shield-check', a: 'aprobar', c: 'ver', nota: 'Pasa a Listo para venta' } : { t: 'En revisión', quieto: 1 };
    if (e === 'listo_venta') return { t: 'Listo para venta', quieto: 1 };
    if (e === 'vendido') return { t: 'Despachado', quieto: 1 };
    var pz = D.piezas.filter(viva), f = function (est) { return ad && pz.find(function (p) { return !soloCosto(p) && p.estado === est; }); }, x;
    if ((x = f('extra_pendiente'))) return { t: 'Aprobar ' + nomPieza(x), ic: 'check', a: 'pz-aprobar', id: x.id };
    if ((x = f('pendiente'))) return { t: 'Entregar ' + nomPieza(x), ic: 'truck', a: 'pz-entregar', id: x.id };
    var empezado = todas.some(function (t) { return t.estado === 'hecha'; }) || pz.some(function (p) { return !soloCosto(p) && p.estado === 'recibida'; });
    if (e === 'en_proceso' && !empezado) return { t: 'Recibir equipo', ic: 'package-import', a: 'recibir' };
    if ((x = pz.find(function (p) { return entregada(p) && operativa(p); }))) return { t: 'Recibí ' + nomPieza(x), ic: 'check', a: 'pz-recibir', id: x.id };
    if (pend.length) return { t: pend.length === 1 ? 'Falta 1 falla' : 'Faltan ' + pend.length + ' fallas', a: 'mostrar', c: 'gris' };
    if (_reacondTienePiezasPendientes(D.piezas)) return { t: 'Espera la pieza', quieto: 1 };
    return { t: 'Enviar a revisión', ic: 'shield-check', a: 'revision', c: 'ver' };
  }
  var NOM = { carga: 'el flex de carga', audio: 'el flex de audio', camara: 'la cámara', housing: 'el housing', marco: 'el marco', tapa: 'la tapa', glass: 'el glass', bateria: 'la batería', pantalla: 'la pantalla' };
  function nomPieza(p) { var k = NOM[tipo(p.pieza_nombre)]; if (k) return k; var n = frase(p.pieza_nombre || 'pieza').replace(/^cambiar\s+/i, ''); n = n.charAt(0).toUpperCase() + n.slice(1); return '«' + (n.length > 22 ? n.slice(0, 21).trim() + '…' : n) + '»'; }

  /* ---------- dibujo ---------- */
  function filaFalla(t) {
    var on = t.estado === 'hecha', cerr = D.estado === 'vendido', puede = mia(t) && !cerr, p = D.par[t.id];
    var otro = t.tecnico_id !== D.eq.tecnico_asignado_id ? (nombre(t.tecnico_id) || 'Sin asignar') : '';
    var pide = !p && !on && !cerr && !sinPieza(t.descripcion) && (isAdminUser() || t.tecnico_id === yo() || D.eq.tecnico_asignado_id === yo());
    var sub = (p ? lineaPieza(p, true) : '') + (t.adicional ? '<small class="av">Adicional</small>' : '') + (otro ? '<small>' + i('user') + ' ' + esc(otro) + '</small>' : '') + (t.notas ? '<small class="nt">' + i('note') + ' ' + esc(t.notas) + '</small>' : '');
    return '<div class="bcpt-f' + (on ? ' on' : '') + '" data-tid="' + esc(t.id) + '"><button type="button" class="bcpt-m" role="checkbox" aria-checked="' + on + '"' + (puede ? '' : ' disabled') + ' data-pt="falla" data-id="' + esc(t.id) + '"><span class="ck">' + (on ? i('check') : '') + '</span><span class="tx"><b>' + esc(frase(t.descripcion)) + '</b>' + sub + '</span></button>' +
      (pide ? '<button type="button" class="bcpt-ch" data-pt="pedir" data-id="' + esc(t.id) + '">Pedir pieza</button>' : '') +
      (menuFalla(t).length ? '<button type="button" class="bcpt-r" data-pt="menu-falla" data-id="' + esc(t.id) + '" aria-label="Más de ' + esc(frase(t.descripcion)) + '">' + i('dots-vertical') + '</button>' : '') + '</div>';
  }
  function filaPieza(p) {
    var a = accPieza(p);
    return '<div class="bcpt-f"><span class="ic">' + i('package') + '</span><span class="tx"><b' + (p.estado === 'devuelta' ? ' class="tach"' : '') + '>' + esc(frase(p.pieza_nombre || 'Pieza')) + '</b>' + lineaPieza(p) + (p.estado === 'devolucion_pendiente' && p.motivo_devolucion_pieza ? '<small class="nt">' + esc(p.motivo_devolucion_pieza) + '</small>' : '') + '</span>' +
      (a.length ? '<button type="button" class="bcpt-r" data-pt="menu-pieza" data-id="' + esc(p.id) + '" aria-label="Más de ' + esc(frase(p.pieza_nombre)) + '">' + i('dots-vertical') + '</button>' : '') + '</div>';
  }
  function menuFalla(t) {
    if (D.estado === 'vendido') return [];
    var m = [], p = D.par[t.id];
    if (p) m = m.concat(accPieza(p));
    if (t.estado !== 'hecha' && (p ? !operativa(p) : sinPieza(t.descripcion)) && (isAdminUser() || t.tecnico_id === yo() || D.eq.tecnico_asignado_id === yo())) m.push({ ic: 'package', t: 'Pedir pieza', a: 'pedir', id: t.id });
    if (mia(t)) m.push({ ic: 'note', t: 'Nota', a: 'nota', id: t.id });
    if (t.estado !== 'hecha') m.push({ ic: 'user-share', t: 'Pasar a otro técnico', a: 'pasar', id: t.id });
    if (isAdminUser()) m.push({ ic: 'trash', t: 'Eliminar falla', a: 'eliminar', id: t.id, c: 'mal' });
    return m;
  }
  function menuEquipo() {
    var e = D.estado, m = [], pr = paso().a, taller = ['en_proceso', 'tecnico_recibio', 'espera_pieza', 'en_reparacion'].indexOf(e) >= 0;
    if (taller || e === 'listo_revision') D.pasos.forEach(function (k) {
      if (k === 'tecnico_recibio' && pr !== 'recibir') m.push({ ic: 'package-import', t: e === 'espera_pieza' ? 'Seguir reparando' : 'Marcar recibido', a: 'ir', id: k });
      if (k === 'espera_pieza') m.push({ ic: 'hourglass', t: 'En espera de pieza', a: 'ir', id: k });
      if (k === 'en_proceso') m.push({ ic: 'arrow-back-up', t: 'Quitar «Recibido»', a: 'ir', id: k });
      if (k === 'listo_revision' && isAdminUser() && pr !== 'revision') m.push({ ic: 'shield-check', t: 'Enviar a revisión', a: 'ir', id: k });
    });
    if (e === 'listo_venta' && isAdminUser()) m.push({ ic: 'arrow-back-up', t: 'Volver a reparación', a: 'ir', id: 'tecnico_recibio' }, { ic: 'search', t: 'Pieza de Info Plus', a: 'pz-ip' }, { ic: 'plus', t: 'Pieza externa', a: 'pz-ext' }, { ic: 'lock-check', t: 'Cerrar salida', a: 'cerrar-salida' });
    if (e !== 'reasignado' && e !== 'listo_venta' && e !== 'vendido') m.push({ ic: 'user-share', t: 'Pasar a otro técnico', a: 'reasignar' });
    if (e !== 'reparacion_externa' && e !== 'vendido') {
      m.push({ ic: 'external-link', t: 'Enviar a otro taller', a: 'externo' });
      if (isAdminUser() || tienePermiso('estado_despachar')) m.push({ ic: 'shield-share', t: 'Enviar a Garantía China', a: 'china' });
    }
    if (e !== 'reasignado' && e !== 'listo_venta' && e !== 'vendido') m.push({ ic: 'shopping-cart', t: 'Listo sin reparar', a: 'directo' });
    return m;
  }
  function bandas() {
    var q = D.eq, h = '', d = D.devsPrev;
    if (D.estado === 'reparacion_externa') h += '<div class="bcpt-av">' + i('external-link') + '<span>En <b>' + esc(q.taller_externo || 'otro taller') + '</b></span></div>';
    if (D.estado === 'espera_pieza') h += '<div class="bcpt-av">' + i('hourglass') + '<span>En espera de pieza</span></div>';
    if (D.estado === 'reasignado') h += '<div class="bcpt-av">' + i('user-share') + '<span>' + (D.tecnicoAnterior ? 'Lo tenía <b>' + esc(corto(D.tecnicoAnterior.nombre)) + '</b>' : 'Equipo reasignado') + (q.motivo_reasignacion ? ' · ' + esc(q.motivo_reasignacion) : '') + '</span></div>';
    if ((q.veces_devuelto || 0) > 0) h += d.length ? '<details class="bcpt-dev"><summary>' + i('rotate-2') + '<span><b>Devuelto ' + q.veces_devuelto + '×</b> · ' + esc(d[0].motivo_devolucion || '') + '</span>' + i('chevron-down') + '</summary>' + d.slice(0, 5).map(function (x) {
      return '<p><b>' + esc(fecha(x.fecha_devolucion)) + (x.cliente_que_devolvio ? ' · ' + esc(x.cliente_que_devolvio) : '') + '</b><br>' + [x.motivo_devolucion, x.problemas_reportados, x.diagnostico_inicial].filter(Boolean).map(esc).join('<br>') + '</p>'; }).join('') + '</details>' : '<div class="bcpt-av mal">' + i('rotate-2') + '<span>Devuelto ' + q.veces_devuelto + '×</span></div>';
    return h;
  }
  function costos() {
    if (!isAdminUser()) return '';
    var s = D.piezas.reduce(function (a, p) { return a + (Number(p.cantidad) || 1) * (Number(p.costo_unitario) || 0); }, 0), c = Number(D.eq.costo_compra) || 0, f = calcularFleteEquipo(D.eq) || 0;
    var l = function (a, b) { return '<div class="ln"><span>' + a + '</span><b>' + plata(b) + '</b></div>'; };
    return '<details class="bcpt-cos"><summary>' + i('cash') + '<span>Costo</span><b>' + plata(c + f + s) + '</b>' + i('chevron-down') + '</summary>' + l('Compra', c) + (f > 0 ? l('Envío', f) : '') + l('Piezas (' + D.piezas.length + ')', s) + _piezasDescuentoHTML(D.piezas) + '</details>';
  }
  function pie() {
    var p = paso(), u = undo && undo.eq === D.eq.id && Date.now() < undo.hasta && ['listo_revision', 'listo_venta', 'vendido'].indexOf(D.estado) < 0 ? '<div class="bcpt-un" role="status">' + i('check') + '<span>Falla lista</span><button type="button" data-pt="un-nota">Nota</button><button type="button" data-pt="un-no">Deshacer</button></div>' : '';
    return u + (p.nota ? '<div class="nota">' + esc(p.nota) + '</div>' : '') + (p.quieto ? '<div class="bcpt-q" role="status">' + esc(p.t) + '</div>' : '<button type="button" class="bcpt-go ' + (p.c || '') + '" data-pt="' + p.a + '" data-id="' + esc(p.id || '') + '">' + (p.ic ? i(p.ic) : '') + '<span>' + esc(p.t) + '</span></button>') +
      (p.dos ? '<button type="button" class="bcpt-2" data-pt="' + p.dos.a + '">' + p.dos.t + '</button>' : '');
  }
  function html() {
    var e = D.estado, q = D.eq, T = D.tareas, h = T.filter(function (t) { return t.estado === 'hecha'; }).length, k = { listo_revision: 2, listo_venta: 3, vendido: 3 }[e];
    if (k === undefined) k = paso().a === 'recibir' || e === 'reasignado' ? 0 : 1;
    var usadas = Object.keys(D.par).map(function (t) { return D.par[t].id; }), otras = D.piezas.filter(function (p) { return usadas.indexOf(p.id) < 0; }), cerr = e === 'vendido';
    return '<div class="bcpt" role="dialog" aria-modal="true" aria-label="Reparación de ' + esc(modelo(q.modelo)) + '"><div class="bcpt-cab"><div class="tt"><h3>' + esc(modelo(q.modelo)) + '</h3><small>' + esc(q.imei || 'Sin IMEI') + (D.tecnico ? ' · ' + esc(corto(D.tecnico.nombre)) : '') + (q.ciclo_actual > 1 ? ' · Ciclo ' + q.ciclo_actual : '') + '</small></div>' +
      (menuEquipo().length ? '<button type="button" class="bcpt-r" data-pt="menu" aria-label="Más opciones" aria-haspopup="menu">' + i('dots') + '</button>' : '') + '<button type="button" class="bcpt-r" onclick="cerrarPanelProceso()" aria-label="Cerrar">' + i('x') + '</button></div>' +
      '<ol class="bcpt-pas">' + ['Recibir', 'Reparar', 'Revisión'].map(function (n, x) { return '<li class="' + (x < k ? 'h' : x === k ? 'a' : '') + '"' + (x === k ? ' aria-current="step"' : '') + '>' + n + '</li>'; }).join('') + '</ol>' +
      '<div class="modal-body bcpt-cu"><div class="bcpt-esim"></div>' + bandas() +
      '<section class="fa"><h4><span>Fallas</span>' + (T.length ? '<em>' + h + ' de ' + T.length + '</em>' : '') + '</h4>' + (D.malCarga ? '<p class="vac">No se pudo cargar</p>' : T.length ? T.map(filaFalla).join('') : '<p class="vac">Sin fallas anotadas</p>') +
      (cerr ? '' : '<div class="bcpt-mas"><button type="button" data-pt="mas-falla">' + i('plus') + ' Falla</button><button type="button" data-pt="mas-pieza">' + i('plus') + ' Pieza</button></div>') + '</section>' +
      (otras.length ? '<section class="op"><h4><span>' + (Object.keys(D.par).length ? 'Otras piezas' : 'Piezas') + '</span></h4>' + otras.map(filaPieza).join('') + '</section>' : '') + costos() + '</div><div class="bcpt-pie">' + pie() + '</div></div>';
  }
  function caja() { return document.querySelector('#modalPanelProceso .bcpt'); }

  window.bcPanelTecnico = function (d) {
    var antes = caja(), mismo = antes && D && D.eq.id === d.eq.id && document.getElementById('modalPanelProceso').classList.contains('active'), y = mismo ? antes.querySelector('.bcpt-cu').scrollTop : 0;
    var abiertos = mismo ? [].map.call(antes.querySelectorAll('details'), function (x) { return x.open; }) : [];
    D = d; D.devsPrev = d.devsPrev || []; D.par = {};
    // La pieza va con su falla: si se llaman igual (así se guarda al pedirla desde la falla) o si son del mismo tipo
    // («Cambiar batería» y «Batería iPhone 11») y no hay otra falla de ese tipo. Solo ordena la vista.
    var usada = {}, une = function (t, f) { if (D.par[t.id]) return; var p = D.piezas.find(function (x) { return viva(x) && !usada[x.id] && f(x); }); if (p) { usada[p.id] = 1; D.par[t.id] = p; } };
    D.tareas.forEach(function (t) { une(t, function (x) { return norm(x.pieza_nombre) === norm(t.descripcion); }); });
    [false, true].forEach(function (costo) { D.tareas.forEach(function (t) {
      var k = sinPieza(t.descripcion) ? '' : tipo(t.descripcion);
      if (k && D.tareas.filter(function (o) { return !sinPieza(o.descripcion) && tipo(o.descripcion) === k; }).length === 1) une(t, function (x) { return soloCosto(x) === costo && tipo(x.pieza_nombre) === k; });
    }); });
    if (undo && (undo.eq !== d.eq.id || !mismo)) undo = null;
    if (mismo) setTimeout(function () { var c = caja(); if (!c) return; c.querySelectorAll('details').forEach(function (x, n) { if (abiertos[n]) x.open = true; }); c.querySelector('.bcpt-cu').scrollTop = y; if (foco) { var b = c.querySelector(foco); if (b) b.focus({ preventScroll: true }); foco = null; } }, 0);
    return html();
  };

  /* ---------- menú de los tres puntos ---------- */
  function hoja(tit, L) {
    cerrarHoja(); var c = caja(); if (!c || !L.length) return;
    var d = document.createElement('div'); d.className = 'bcpt-ho'; d.innerHTML = '<div class="in" role="menu" aria-label="' + esc(tit) + '"><h4>' + esc(tit) + '</h4>' + L.map(function (x) { return '<button type="button" role="menuitem" class="' + (x.c || '') + '" data-pt="' + x.a + '" data-id="' + esc(x.id || '') + '">' + i(x.ic) + ' ' + esc(x.t) + '</button>'; }).join('') + '</div>';
    c.appendChild(d); d.querySelector('button').focus({ preventScroll: true });
  }
  function cerrarHoja() { var h = document.querySelector('.bcpt-ho'); if (h) h.remove(); return !!h; }

  /* ---------- acciones ---------- */
  function refrescar() { return window.abrirPanelProceso(D.eq.id); }
  // Un toque: lista o reabierta. Solo cambia si sigue como se ve; si otra sesión la movió, se actualiza y lo dice.
  async function marcar(id) {
    var t = buscar(D.tareas, id), eqId = D.eq.id; if (!t || !mia(t)) return;
    var h = t.estado === 'hecha', n = h ? { estado: 'pendiente', fecha_completada: null } : { estado: 'hecha', fecha_completada: new Date().toISOString() };
    var r = await supabaseClient.from('tareas_trabajo').update(n).eq('id', id).eq('estado', t.estado).select('id');
    if (r.error) throw r.error;
    if (!r.data || !r.data.length) { toast('No se cambió. Actualizando…', 'error'); await loadAll(); return refrescar(); }
    var c = buscar(cache.tareas, id); if (c) Object.assign(c, n);
    clearTimeout(undoT); undo = h ? null : { eq: eqId, id: id, hasta: Date.now() + 8000 };
    if (undo) undoT = setTimeout(function () { undo = null; var u = document.querySelector('.bcpt-un'); if (u) u.remove(); }, 8000);
    foco = '[data-pt="falla"][data-id="' + id + '"]';
    await refrescar();
    // Lo demás de la pantalla, sin hacer esperar. En fila: enviar a revisión mira cache.tareas y debe esperar la última lectura.
    recarga = recarga.then(function () { return loadAll(); }).catch(function (e) { logError('Actualizar tras la falla', e); });
  }
  async function nota(id) {
    var t = buscar(D.tareas, id); if (!t) return;
    var x = await pedirTexto('Nota', { valor: t.notas || '', multilinea: true }); if (x === null) return;
    var r = await supabaseClient.from('tareas_trabajo').update({ notas: x.trim() || null }).eq('id', id); if (r.error) throw r.error;
    toast('Nota guardada'); await refrescar();
  }
  var A = {
    recargar: function () { return refrescar(); }, recibir: function (_, e) { return cambiarEstadoProceso(e, 'tecnico_recibio'); }, volvio: function (_, e) { return cambiarEstadoProceso(e, 'tecnico_recibio'); }, ir: function (k, e) { return cambiarEstadoProceso(e, k); },
    revision: function (_, e) { return cambiarEstadoProceso(e, 'listo_revision'); }, aprobar: function (_, e) { return aprobarTerminado(e); }, 'volvio-china': function (_, e) { return volvioGarantiaChina(e); },
    'rec-piezas': function (_, e) { return recibirEquipoReasignado(e, 'con_piezas'); }, 'rec-limpio': function (_, e) { return recibirEquipoReasignado(e, 'limpio'); },
    falla: marcar, nota: nota, 'un-nota': function () { return undo && nota(undo.id); }, 'un-no': function () { return undo && marcar(undo.id); },
    pedir: function (id, e) { return solicitarPiezaDeFalla(e, encodeURIComponent(buscar(D.tareas, id).descripcion)); }, pasar: function (id, e) { return reasignarTarea(id, 'equipo', e); }, eliminar: function (id, e) { return eliminarTarea(id, 'equipo', e); },
    'mas-falla': function (_, e) { return agregarFallaAdicional(e); }, 'mas-pieza': function (_, e) { return agregarPiezaExtra(e); },
    'pz-recibir': function (id) { return marcarPiezaRecibida(id); }, 'pz-entregar': function (id) { return marcarPiezaEntregada(id); }, 'pz-aprobar': function (id) { return aprobarPiezaExtra(id); }, 'pz-rechazar': function (id) { return rechazarPiezaExtra(id); },
    'pz-devolver': function (id) { return solicitarDevolucionPieza(id); }, 'pz-devsi': function (id) { return aprobarDevolucionPieza(id); }, 'pz-devno': function (id) { return rechazarDevolucionPieza(id); }, 'pz-editar': function (id) { return editarPiezaInfoPlus(id); }, 'pz-quitar': function (id) { return eliminarPiezaInfoPlus(id); },
    'pz-ip': function (_, e) { return agregarPiezaInfoPlus(e); }, 'pz-ext': function (_, e) { return agregarPiezaExterna(e); }, 'cerrar-salida': function (_, e) { return marcarEquipoCompletado(e); },
    reasignar: function (_, e) { return abrirModalReasignar(e); }, externo: function (_, e) { return enviarRefurbExterno(e); }, china: function (_, e) { return enviarGarantiaChina(e); }, directo: function (_, e) { return marcarListoVentaDirecto(e); }
  };
  document.addEventListener('click', async function (ev) {
    var h = ev.target.closest && ev.target.closest('.bcpt-ho'), b = ev.target.closest && ev.target.closest('.bcpt [data-pt]');
    if (h && !ev.target.closest('.in')) return void cerrarHoja();
    if (!b || !D || b.disabled) return;
    var a = b.getAttribute('data-pt'), id = b.getAttribute('data-id');
    if (a === 'menu') return hoja(modelo(D.eq.modelo), menuEquipo());
    if (a === 'menu-falla') return hoja(frase(buscar(D.tareas, id).descripcion), menuFalla(buscar(D.tareas, id)));
    if (a === 'menu-pieza') return hoja(frase(buscar(D.piezas, id).pieza_nombre || 'Pieza'), accPieza(buscar(D.piezas, id)));
    if (a === 'mostrar') { var f = caja().querySelector('.bcpt-f[data-tid]:not(.on)'); if (f) { f.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); f.classList.remove('mira'); void f.offsetWidth; f.classList.add('mira'); } return; }
    if (ocupado || !A[a]) return; ocupado = true; cerrarHoja(); b.classList.add('esp'); b.setAttribute('aria-busy', 'true');
    var eqId = D.eq.id;
    try { if (a !== 'falla' && a !== 'un-no' && a !== 'nota' && a !== 'un-nota') await recarga; await A[a](id, eqId); } catch (e) { logError('Panel del técnico', e); toastError(getFriendlyError(e)); }
    finally { ocupado = false; b.classList.remove('esp'); b.removeAttribute('aria-busy'); }
  });
  // El aro de foco solo sale al usar el teclado (al abrir, la ventana pone el foco sola).
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') document.documentElement.classList.add('bcpt-kb'); }, true);
  document.addEventListener('pointerdown', function () { document.documentElement.classList.remove('bcpt-kb'); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cerrarHoja()) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
})();
