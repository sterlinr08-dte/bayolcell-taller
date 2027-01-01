/* Movimientos cortos de Prefactura y Factura (dueño, 30-dic-2026: «Sí, las tres»): el botón que guarda, el campo al que le falta
   algo y la fila cobrada. Solo se ven: no deciden ni guardan nada. Con «reducir movimiento», y en PC sencilla (modo ligero), no se
   mueven, pero los textos salen igual. Se usa la animación del navegador porque el modo ligero apaga las de CSS. Apagar todo: localStorage.bc_mov_off='1'. */
(function () {
  'use strict';
  var doc = document, SALE = 'cubic-bezier(.22,1,.36,1)';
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
  window.bcMov = { falta: falta, quita: quita, sacude: sacude, sale: sale, pulso: pulso, mueve: mueve, imprime: imprime, papel: papel };
})();
