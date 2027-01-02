/* Movimientos cortos de Prefactura y Factura (dueño, 30-dic-2026: «Sí, las tres»): el botón que guarda, el campo al que le falta
   algo y la fila cobrada. Solo se ven: no deciden ni guardan nada. Con «reducir movimiento», y en PC sencilla (modo ligero), no se
   mueven, pero los textos salen igual. Se usa la animación del navegador porque el modo ligero apaga las de CSS. Apagar todo: localStorage.bc_mov_off='1'. */
(function () {
  'use strict';
  var doc = document, SALE = 'cubic-bezier(.22,1,.36,1)';
  // «Deshacer» va a la izquierda: a la derecha caía justo donde estaba el basurero, y al quitar dos seguidos el segundo toque deshacía.
  // Lo que queda en el sitio de un artículo quitado (dueño, 01-ene-2027). Va antes del apagado: «Deshacer» sirve aunque no se mueva nada.
  var sf = doc.createElement('style'); sf.id = 'bcFueCss';
  sf.textContent = '.bcm-fue{position:relative;display:flex;align-items:center;gap:8px;min-height:56px;padding:4px 16px;box-sizing:border-box;overflow:hidden;border-top:1px solid rgba(15,23,42,.08);background:#f8fafc;color:#475569;font-size:14px}.bcm-fue:first-child{border-top:0}' +
    '.bcm-fue>svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;overflow:visible}.bcm-fue .tapa{transform-box:fill-box;transform-origin:0 100%}.bcm-fue>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.bcm-fue>button{order:-1;flex:none;margin-right:8px;min-height:44px;padding:0 16px;border:1px solid rgba(15,23,42,.14);border-radius:12px;background:#fff;color:#0f172a;font:inherit;font-weight:700;cursor:pointer;touch-action:manipulation}.bcm-fue>button:active{transform:scale(.97)}.bcm-fue>button:focus-visible{outline:3px solid #1d4ed8;outline-offset:1px}' +
    '@media(max-width:760px){#rxArticulos .bcpf-ith+.bcm-fue{border-radius:16px 16px 0 0;border-top:0}#rxArticulos .bcm-fue:last-child{border-radius:0 0 16px 16px}}#rxArticulos .bcpf-vacio+.bcm-fue{border:0;border-radius:16px;margin-top:8px}' +
    '.bcm-fue>.bcm-sombra{position:absolute!important;left:0;right:0;top:0;margin:0!important;background:#fff!important;pointer-events:none}';
  doc.head.appendChild(sf);
  window.bcFue = function (nombre, cual) {
    var t = String(nombre == null ? '' : nombre).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
    return '<div class="bcm-fue" role="status"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="tapa" d="M4 7h16M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><path d="M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12"/></svg><span>' + t + '</span><button type="button" data-desq="' + cual + '" aria-label="Deshacer, volver a poner ' + t + '">Deshacer</button></div>';
  };
  try { if (localStorage.getItem('bc_mov_off') === '1') return; } catch (_e) { /* sin almacenamiento */ }
  function mueve() {
    if (!Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return !doc.documentElement.classList.contains('bc-ligero') || matchMedia('(pointer: coarse)').matches;
  }
  function anima(el, pasos, op) { return el && mueve() ? el.animate(pasos, typeof op === 'number' ? { duration: op, easing: SALE } : op) : null; }
  var st = doc.createElement('style'); st.id = 'bcMovCss';
  st.textContent = '.bcm-dice{color:#b91c1c;font-size:14px;font-weight:600;line-height:1.35;padding-top:6px;text-align:left}.fx-it>.bcm-dice{grid-column:1/4;order:99;text-align:right;padding-top:0}.fx-desc+.bcm-dice{display:block;min-height:0;text-align:right;padding:0 0 6px}' +
    '#v-recepcion .bcpf-clidatos .bcpf-campos:has(>div>.bcm-dice)>div{align-self:start}#v-recepcion .pfc-wa>.bcm-dice{grid-column:1/-1;order:9}' +
    // El aviso de abajo tapaba la barra de guardar: mientras el botón habla, sale encima de ella.
    'html body:has(#v-recepcion.active .bcm-ok) #toast#toast{bottom:calc(92px + env(safe-area-inset-bottom,0px))!important}' +
    '@media(max-width:760px){html body:has(#v-recepcion.active .bcm-ok):has(#v-recepcion .bfac.junto:not([hidden])) #toast#toast{bottom:calc(180px + env(safe-area-inset-bottom,0px))!important}}' +
    '.bcm-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap}.bcm-b svg{width:22px;height:22px;flex:none;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}' +
    '.bcm-pts{display:inline-flex;gap:5px}.bcm-pts i{width:7px;height:7px;border-radius:50%;background:currentColor}' +
    '#app #v-recepcion .bcpf-bar .bb.bcm-va.bcm-va{opacity:1!important}#app #v-recepcion .bcpf-bar .bb.bcm-ok.bcm-ok{opacity:1!important;background:#15803d!important;border-color:#15803d!important;color:#fff!important}' +
    'html body .bcm-dijo.bcm-dijo.bcm-dijo{background:#15803d!important;border-color:#15803d!important;color:#fff!important;opacity:1!important}html body .bcm-solo.bcm-solo{color:#15803d!important}' +
    '.bcm-dijo>svg,.bcm-manda>svg,.bcm-solo>svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;overflow:visible;vertical-align:middle}.bcm-solo>svg{width:1.15em;height:1.15em}' +
    '.bcm-ido{overflow:hidden;pointer-events:none;background:#dcfce7!important}.bcm-ido svg{width:24px;height:24px;color:#15803d;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}';
  doc.head.appendChild(st);

  var VISTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" stroke-dasharray="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function dibuja(caja) { anima(caja.querySelector('svg path'), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 280, delay: 60, easing: SALE, fill: 'backwards' }); }
  function ola(caja) { Array.prototype.forEach.call(caja.querySelectorAll('.bcm-pts i'), function (p, k) { anima(p, [{ transform: 'none', opacity: .55 }, { transform: 'translateY(-5px)', opacity: 1, offset: .3 }, { transform: 'none', opacity: .55, offset: .6 }, { transform: 'none', opacity: .55 }], { duration: 900, delay: k * 120, iterations: Infinity }); }); }

  // La impresora (la pidió el dueño): la hoja sale por la ranura y se va. Es diminuta, así que también se mueve en PC sencilla,
  // que es donde más se imprime; solo la apaga «reducir movimiento». veces = Infinity mientras guarda.
  function papel(svg, veces) { var h = svg && svg.querySelector('.hoja'); if (!h || !h.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return null; return h.animate([{ transform: 'translateY(-9px)', opacity: 1 }, { transform: 'none', opacity: 1, offset: .55, easing: 'linear' }, { transform: 'none', opacity: 1, offset: .75 }, { transform: 'translateY(7px)', opacity: 0 }], { duration: 900, iterations: veces, easing: 'ease-out' }); }
  function imprime(b) { if (!B) papel(b.querySelector('.bcm-imp'), 2); }

  // ---- 1. El campo al que le falta algo: se mueve poquito y lo dice debajo ----
  function sacude(el) { anima(el, [{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 280, easing: 'ease-out' }); }
  var nDice = 0;
  function quita(el) {
    el.classList.remove('bcm-mal'); el.style.removeProperty('border-color'); el.removeAttribute('aria-invalid');
    var d = el._bcm; el._bcm = null; if (d) { if (el.getAttribute('aria-describedby') === d.id) el.removeAttribute('aria-describedby'); d.remove(); }
  }
  // op: { junto: dónde poner el texto (dentro), tras: después de cuál, quieto: sin mover }
  function falta(el, msg, op) {
    op = op || {}; if (!el) return false; if (el._bcm) quita(el);
    var d = doc.createElement('div'); d.className = 'bcm-dice'; d.id = 'bcmDice' + (++nDice); d.setAttribute('role', 'alert'); d.textContent = msg;
    if (op.junto) op.junto.appendChild(d); else (op.tras || el).insertAdjacentElement('afterend', d);
    el._bcm = d; el.classList.add('bcm-mal'); el.style.setProperty('border-color', '#dc2626', 'important'); el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', d.id);
    el.addEventListener('input', function () { quita(el); }, { once: true });
    if (!op.quieto) { sacude(el); anima(d, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], 200); }
    return true;
  }

  // ---- 2. El botón de guardar de Prefactura: «Guardando», y él mismo dice que quedó ----
  var tocado = null, B = null;
  doc.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#v-recepcion .bcpf-bar .bg, #v-recepcion .bcpf-bar .bgi'); if (b) tocado = b; }, true);
  function pon(html, clase) {
    var b = B.b; b.classList.remove('bcm-va', 'bcm-ok'); if (clase) b.classList.add(clase);
    b.innerHTML = '<span class="bcm-b">' + html + '</span>'; anima(b.firstChild, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200);
  }
  function suelta() { if (!B) return; clearTimeout(B.t); B.b.classList.remove('bcm-va', 'bcm-ok'); B.b.style.minWidth = ''; B.b.replaceChildren.apply(B.b, B.era); B = null; }
  doc.addEventListener('prefactura:guardar', function (e) {
    var paso = e.detail && e.detail.paso;
    if (paso === 'va') {
      suelta(); var b = tocado && tocado.isConnected && tocado.offsetWidth ? tocado : doc.querySelector('#v-recepcion .bcpf-bar .bg'); tocado = null; if (!b || !b.offsetWidth) return;
      // Botón corto: cabe la palabra, no los puntos.
      B = { b: b, era: Array.prototype.slice.call(b.childNodes), chico: b.offsetWidth < 150 }; b.style.setProperty('min-width', b.offsetWidth + 'px', 'important');
      var imp = b.querySelector('.bcm-imp'); if (imp) { B.imp = imp.outerHTML; B.dice = b.textContent.trim(); pon(B.imp + (B.chico ? B.dice : 'Guardando'), 'bcm-va'); papel(b.querySelector('.bcm-imp'), Infinity); return; }
      pon('Guardando' + (B.chico ? '' : '<span class="bcm-pts" aria-hidden="true"><i></i><i></i><i></i></span>'), 'bcm-va'); ola(b);
    } else if (paso === 'ok' && B) {
      // Al facturar en Navarrete el botón tocado puede esconderse al guardar: no hay nada que enseñar.
      if (!B.b.offsetWidth) { suelta(); return; }
      if (B.imp) { pon(B.imp + (B.chico ? B.dice : 'Imprimiendo'), 'bcm-ok'); papel(B.b.querySelector('.bcm-imp'), 2); B.t = setTimeout(suelta, 1800); return; }
      pon(VISTO + 'Guardado', 'bcm-ok'); dibuja(B.b); B.t = setTimeout(suelta, 1800);
    } else if (paso === 'fin' && B && !B.b.classList.contains('bcm-ok')) suelta();
  });

  // ---- 3. La fila cobrada: se marca, sale y baja el número ----
  function pulso(el) { anima(el, [{ transform: 'none' }, { transform: 'scale(1.22)' }, { transform: 'none' }], 300); }
  function sale(fila, alCerrar, alFin) {
    var m = fila.querySelector('.m'), alto = fila.offsetHeight; if (m) m.innerHTML = VISTO; dibuja(fila);
    setTimeout(function () {
      if (!fila.isConnected) return; alCerrar();
      fila.style.setProperty('min-height', '0', 'important');
      var a = anima(fila, [{ height: alto + 'px', opacity: 1 }, { height: '0px', opacity: 0, paddingTop: 0, paddingBottom: 0 }], { duration: 280, easing: SALE, fill: 'forwards' });
      setTimeout(function () { if (fila.isConnected) { fila.remove(); alFin(); } }, a ? 290 : 0);
    }, 750);
  }
  // ---- 4. Copiar, enviar y quitar (dueño, 01-ene-2027: «Prepara las cuatro») ----
  // El botón dice algo un momento y vuelve a como estaba. Un botón de solo ícono cambia el ícono, sin crecer.
  var AVION = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14L21 3M21 3l-6.5 18a.55.55 0 0 1-1 0L10 14l-7-3.5a.55.55 0 0 1 0-1z"/></svg>';
  function habla(b, svg, txt, clase) {
    if (!b._dijo) { b._dijo = { era: Array.prototype.slice.call(b.childNodes), ancho: b.style.minWidth, solo: !b.textContent.trim() }; b.style.setProperty('min-width', b.offsetWidth + 'px', 'important'); }
    clearTimeout(b._dijo.t); b.classList.remove('bcm-manda', 'bcm-dijo', 'bcm-solo'); b.classList.add(b._dijo.solo ? 'bcm-solo' : clase); b.innerHTML = svg + (b._dijo.solo ? '' : '<span>' + txt + '</span>');
    if (!b._dijo.solo) anima(b.lastChild, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200);
  }
  function calla(b) { var d = b._dijo; if (!d) return; clearTimeout(d.t); b._dijo = null; b.classList.remove('bcm-manda', 'bcm-dijo', 'bcm-solo'); b.style.minWidth = d.ancho; b.replaceChildren.apply(b, d.era); }
  function hecho(b, txt) { habla(b, VISTO, txt, 'bcm-dijo'); dibuja(b); b._dijo.t = setTimeout(function () { calla(b); }, 1800); }
  function copiado(b) { if (b) hecho(b, 'Copiado'); }
  // manda() contesta true solo si el servidor dijo que salió: sin eso nunca se ve «Enviado». El botón no se puede tocar dos veces.
  function envia(b, manda) {
    if (b._manda) return; b._manda = true;
    var t = setTimeout(function () {   // si se devuelve enseguida (falta el número), ni se llega a ver
      habla(b, AVION, 'Enviando', 'bcm-manda');
      anima(b.querySelector('svg'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(-3px,3px)', opacity: 1, offset: .25 }, { transform: 'translate(22px,-22px)', opacity: 0, offset: .6 }, { transform: 'translate(-14px,14px)', opacity: 0, offset: .61 }, { transform: 'none', opacity: 1 }], { duration: 1100, iterations: Infinity, easing: 'ease-in-out' });
    }, 80);
    var fin = function (ok) { clearTimeout(t); b._manda = false; if (ok === true) hecho(b, 'Enviado'); else calla(b); };
    try { Promise.resolve(manda()).then(fin, function () { fin(false); }); } catch (_e) { fin(false); }
  }
  // El artículo ya salió de la lista; esto solo enseña la salida encima de lo que quedó en su sitio.
  function fue(q, fila) {
    if (!q || !mueve()) return; anima(q.querySelector('.tapa'), [{ transform: 'none' }, { transform: 'rotate(-28deg)', offset: .4 }, { transform: 'none' }], 460);
    if (!fila || !fila.alto) return; var s = fila.nodo; s.classList.add('bcm-sombra'); s.setAttribute('aria-hidden', 'true'); s.inert = true; q.appendChild(s);
    anima(q, [{ height: fila.alto + 'px' }, { height: q.offsetHeight + 'px' }], 260);
    anima(s, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(48px)', opacity: 0 }], { duration: 260, easing: SALE, fill: 'forwards' }); setTimeout(function () { s.remove(); }, 270);
  }
  function calca(fila) { return fila && mueve() ? { nodo: fila.cloneNode(true), alto: fila.offsetHeight } : null; }
  function vuelve(fila) { anima(fila, [{ transform: 'translateX(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); }
  function cierra(q) { var a = anima(q, [{ height: q.offsetHeight + 'px', opacity: 1 }, { height: '0px', minHeight: 0, opacity: 0 }], { duration: 200, easing: SALE, fill: 'forwards' }); if (a) setTimeout(function () { q.remove(); }, 210); else q.remove(); }

  // ---- La ventana de artículos sale del botón que se tocó (dueño, 01-ene-2027) ----
  // El botón se convierte en el campo de buscar y la ventana crece desde ahí. Solo si se abrió con un toque: con F2, el lector o
  // escribiendo, abre como siempre. El campo sirve desde el primer momento; nada espera a la animación.
  var toque = null;
  function anota(e) {   // también al bajar el dedo: el campo de Factura abre al recibir el foco, antes del clic
    var b = e.target.closest && e.target.closest('.bccf-campo,button,a,[role=button],[onclick],.ss-icon');
    var r = b && (e.type !== 'click' || e.detail > 0) ? b.getBoundingClientRect() : null;
    toque = r && r.width ? { b: b, r: r, t: performance.now() } : null;
  }
  doc.addEventListener('pointerdown', anota, true); doc.addEventListener('click', anota, true); doc.addEventListener('keydown', function () { toque = null; }, true);
  function abre(win, campo, velo) {
    var o = toque; toque = null;
    if (!o || !win || !campo || performance.now() - o.t > 700 || !mueve()) return false;
    [win, velo].forEach(function (x) { if (x) x.getAnimations().forEach(function (k) { k.cancel(); }); });   // la entrada de siempre no se suma
    var w = win.getBoundingClientRect(), c = campo.getBoundingClientRect(), r = o.r; if (!w.width || !c.width) return false;
    // Trozo de la ventana que se ve al empezar: el campo, del tamaño del botón tocado, puesto encima de él.
    var an = Math.min(c.width, Math.max(r.width, 44)), al = Math.min(c.height, Math.max(r.height, 44)), iz = c.left - w.left, ar = c.top - w.top;
    var dx = r.left + (r.width - an) / 2 - c.left, dy = r.top + (r.height - al) / 2 - c.top, radio = getComputedStyle(win).borderTopLeftRadius || '0px';
    var op = { duration: 340, easing: 'cubic-bezier(.32,.72,0,1)' };
    anima(win, [{ transform: 'translate(' + dx + 'px,' + dy + 'px)', clipPath: 'inset(' + ar + 'px ' + (w.width - iz - an) + 'px ' + (w.height - ar - al) + 'px ' + iz + 'px round 16px)' },
      { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round ' + radio + ')' }], op);
    Array.prototype.forEach.call(win.children, function (h) { if (h !== campo && !h.contains(campo)) anima(h, [{ opacity: 0 }, { opacity: 0, offset: .25 }, { opacity: 1 }], 300); });
    if (velo) { var v = getComputedStyle(velo); if (velo.contains(win)) { var f = v.backdropFilter || v.webkitBackdropFilter; anima(velo, [Object.assign({ backgroundColor: 'rgba(15,23,42,0)' }, f && f !== 'none' ? { backdropFilter: 'blur(0px)' } : {}), Object.assign({ backgroundColor: v.backgroundColor }, f && f !== 'none' ? { backdropFilter: f } : {})], 260); } else anima(velo, [{ opacity: 0 }, { opacity: 1 }], 220); }
    // Mientras crece, un segundo toque cae en el fondo y la cerraba: hasta que termine, los toques fuera de la ventana no cuentan.
    var guarda = function (e) { if (e.detail > 0 && !win.contains(e.target)) { e.stopPropagation(); e.preventDefault(); } };
    window.addEventListener('click', guarda, true); setTimeout(function () { window.removeEventListener('click', guarda, true); }, 360);
    if (o.b.isConnected && !win.contains(o.b)) anima(o.b, [{ opacity: 0 }, { opacity: 0, offset: .99 }, { opacity: 1 }], 340);
    return true;
  }

  // ---- El toque de «afuera» (dueño, 02-ene-2027: «le doy clic afuera y se desaparece») ----
  // Las ventanas (artículos, IMEI, cliente, catálogo) se cierran y el toque siguiente cae en la venta: Cancelar queda justo debajo y la
  // vaciaba. Si Cancelar es lo primero que se toca en los 6 segundos después de una ventana, el mismo botón pregunta «¿Cancelar?».
  // El segundo toque de un doble toque no pasa de la ventana a la venta, y Guardar y Cobrar no responden en el primer 0.6 s.
  var ultimo = null, cerrada = 0, pregunta = 0;
  function ventana(t) {   // la ventana donde cayó el toque; nada si fue en la pantalla
    if (!t || !t.closest) return null; if (t.closest('.bcrx-ppk, .bcrx-ppk-fondo')) return 'art';
    var v = t.closest('.fx-velo, .modal-backdrop'); if (v || t.closest('#app')) return v;
    while (t.parentNode && t.parentNode !== doc.body) t = t.parentNode; return t === doc.body || t === doc.documentElement || t === doc ? null : t;
  }
  window.addEventListener('click', function (e) {
    if (!(e.detail > 0)) return; var t = e.timeStamp, v = ventana(e.target), u = ultimo;   // la hora del toque, no la de cuando la PC pudo atenderlo
    var doble = u && u.v && u.v !== v && t - u.t < 600 && Math.abs(e.clientX - u.x) < 24 && Math.abs(e.clientY - u.y) < 24;
    var pie = !v && cerrada && t - cerrada < 600 && e.target.closest && e.target.closest('.bcpf-bar, .fx-btns');
    if (doble || pie) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    ultimo = { x: e.clientX, y: e.clientY, t: t, v: v };
    if (v) cerro(); else if (!(e.target.closest && e.target.closest('.bcan, .fx-can'))) cerrada = pregunta = 0;
  }, true);
  function cerro() { cerrada = performance.now(); }
  function preguntando() { return !!pregunta && performance.now() - pregunta < 4000; }
  // true = todavía no cancelar. El mismo botón pregunta (un aviso aparte lo tapaba en el teléfono) y quien lo pinta mira preguntando().
  function recien(b) {
    var h = performance.now(); if (preguntando()) { if (h - pregunta < 600) return true; pregunta = 0; return false; }
    var si = !!cerrada && h - cerrada < 6000; cerrada = 0; if (!si) return false;
    pregunta = h; if (b) b.textContent = '¿Cancelar?';
    setTimeout(function () { if (!preguntando()) doc.querySelectorAll('.bcan, .fx-can').forEach(function (x) { if (x.textContent === '¿Cancelar?') x.textContent = 'Cancelar'; }); }, 4050);
    return true;
  }

  window.bcMov = { abre: abre, cerro: cerro, recien: recien, preguntando: preguntando, copiado: copiado, envia: envia, fue: fue, calca: calca, vuelve: vuelve, cierra: cierra, falta: falta, quita: quita, sacude: sacude, sale: sale, pulso: pulso, mueve: mueve, imprime: imprime, papel: papel };
})();
