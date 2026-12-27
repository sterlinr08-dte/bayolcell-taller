/* Rueda de fecha (dueño, 27-dic-2026: reel Dg2ygzhi3j-, «la opción 3» y «C»). Mismo archivo en BAYOL CELL y NEXUS PRO.
   En pantallas táctiles, tocar un campo de fecha abre tres ruedas (día, mes, año) en vez del calendario del teléfono. En la PC no cambia
   nada: la fecha se escribe. Los «Desde / Hasta» de los reportes se quedan con su calendario. El campo sigue siendo el mismo
   <input type="date">: recibe el valor y avisa con input y change. Va aislada (shadow DOM): ni toma ni deja estilos en la página.
   Apagar en un equipo: localStorage.rueda_fecha_off='1'. */
(function () {
  'use strict';
  if (window.RuedaFecha) return;
  try { if (localStorage.getItem('rueda_fecha_off') === '1') return; } catch (e) {}
  var tactil = window.matchMedia('(pointer: coarse)'), calma = window.matchMedia('(prefers-reduced-motion: reduce)');
  var MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  var DIA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], ALTO = 44;
  var CSS = ':host{all:initial;position:fixed;inset:0;z-index:2147483000;display:block;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Plus Jakarta Sans",Geist,system-ui,sans-serif;color:#0f172a}' +
    '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}button{font-family:inherit;cursor:pointer;border:0;padding:0;margin:0}' +
    '.velo{position:absolute;inset:0;background:rgba(15,23,42,.38);display:grid;align-items:end;justify-items:center;opacity:0;transition:opacity .2s}' +
    '.velo.on{opacity:1}.rf{width:100%;max-width:440px;max-height:100%;overflow:hidden;background:#fff;border-radius:22px 22px 0 0;padding:8px 16px calc(16px + env(safe-area-inset-bottom,0px));transform:translateY(100%);transition:transform .3s cubic-bezier(.22,1,.36,1)}.velo.on .rf{transform:none}' +
    'header{display:flex;align-items:center;gap:8px;min-height:52px}h2{flex:1;min-width:0;margin:0;font-size:17px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.rd{min-height:44px;min-width:44px;border-radius:999px;font-size:14px;font-weight:700;display:grid;place-items:center}.hoy{padding:0 16px;background:rgba(37,99,235,.1);color:#1d4ed8}.hoy:disabled{opacity:.45}.x{background:#eef0f3;color:#475569}' +
    '.ruedas{position:relative;display:grid;grid-template-columns:1fr 1.7fr 1.2fr;height:220px}.banda{position:absolute;left:0;right:0;top:88px;height:44px;border-radius:12px;background:#eff6ff;box-shadow:inset 0 0 0 1px #bfdbfe}' +
    '.col{position:relative;overflow-y:auto;scroll-snap-type:y mandatory;padding:88px 0;scrollbar-width:none;overscroll-behavior:contain;border-radius:12px;outline:none;-webkit-mask:linear-gradient(transparent,#000 34%,#000 66%,transparent);mask:linear-gradient(transparent,#000 34%,#000 66%,transparent)}.col::-webkit-scrollbar{display:none}' +
    '.it{height:44px;display:grid;place-items:center;scroll-snap-align:center;font-size:17px;font-weight:500;color:#64748b;font-variant-numeric:tabular-nums;user-select:none;-webkit-user-select:none}.it.on{color:#0f172a;font-weight:800;font-size:20px}.it.no{color:#cbd5e1}' +
    '.dice{text-align:center;font-size:15px;font-weight:700;color:#1d4ed8;margin:12px 0 14px;min-height:20px}.pie{display:flex;gap:10px}.listo,.quita{min-height:54px;border-radius:14px;font-size:17px;font-weight:700}.listo{flex:1;background:#2563eb;color:#fff}.quita{padding:0 18px;background:#f1f5f9;color:#475569;font-size:15px}.listo:disabled{opacity:.45}.listo:active,.quita:active{transform:translateY(1px)}' +
    '' +
    '.osc .rf{background:#1b1d2b;color:#f1f5f9;box-shadow:0 0 0 1px rgba(255,255,255,.08)}.osc .hoy{background:rgba(96,165,250,.16);color:#93c5fd}.osc .x,.osc .quita{background:rgba(255,255,255,.09);color:#cbd5e1}.osc .banda{background:rgba(96,165,250,.13);box-shadow:inset 0 0 0 1px rgba(96,165,250,.32)}.osc .it{color:#94a3b8}.osc .it.on{color:#fff}.osc .it.no{color:#475569}.osc .dice{color:#93c5fd}' +
    'button:focus-visible{outline:3px solid rgba(37,99,235,.45);outline-offset:2px}@media(min-width:760px){.velo{align-items:center}.rf{border-radius:22px;transform:translateY(12px)}}@media(prefers-reduced-motion:reduce){.velo,.rf{transition:none}}';

  var p2 = function (n) { return (n < 10 ? '0' : '') + n; }, p4 = function (n) { return ('000' + n).slice(-4); };
  var junta = function (f) { return p4(f.a) + '-' + p2(f.m) + '-' + p2(f.d); };
  var parte = function (s) { var x = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return x && { a: +x[1], m: +x[2], d: +x[3] }; };
  var dias = function (a, m) { return new Date(a, m, 0).getDate(); };
  var hoy = function () { var d = new Date(); return junta({ a: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }); };
  function largo(f) { return DIA[new Date(f.a, f.m - 1, f.d).getDay()] + ' ' + f.d + ' de ' + MES[f.m - 1].toLowerCase() + ' de ' + f.a; }

  function esRango(i) { return /desde|hasta|rango/i.test([i.id, i.name, i.title, i.getAttribute('aria-label'), i.getAttribute('onchange')].join(' ')); }
  function sirve(i) { return !!i && i.tagName === 'INPUT' && i.type === 'date' && !i.disabled && !i.readOnly && !esRango(i) && !i.hasAttribute('data-sin-rueda'); }
  function titulo(i) {
    var l = (i.labels && i.labels[0]) || null, t = l ? l.textContent : '';
    if (!t.trim() && i.previousElementSibling && i.previousElementSibling.tagName === 'LABEL') t = i.previousElementSibling.textContent;
    if (!t.trim() && i.parentNode) { var s = i.parentNode.querySelector('label'); if (s && !s.htmlFor && i.parentNode.querySelectorAll('input,select,textarea').length === 1) t = s.textContent; }
    t = (t || '').replace(/\s+/g, ' ').replace(/[*:]+\s*$/, '').trim() || i.getAttribute('aria-label') || i.title || 'Fecha';
    return t.length > 40 ? 'Fecha' : t;
  }

  // Letra clara en el campo = pantalla oscura.
  function oscuro(i) { var c = (getComputedStyle(i).color.match(/[\d.]+/g) || []).map(Number); return c.length >= 3 && (c[0] * .299 + c[1] * .587 + c[2] * .114) > 150; }

  var v = null;   // la ventana abierta
  function abrir(inp) {
    if (v || !sirve(inp)) return;
    var nac = /nac/i.test(inp.id + ' ' + inp.name) || /nacim/i.test(titulo(inp)), min = parte(inp.min) ? inp.min : '', max = parte(inp.max) ? inp.max : '', H = hoy(), hA = +H.slice(0, 4);
    if (nac && !max) max = H;
    var antes = parte(inp.value) ? inp.value : '', f = parte(antes) || (nac ? { a: 1990, m: 1, d: 1 } : parte(H));
    if (!antes) { if (min && junta(f) < min) f = parte(min); if (max && junta(f) > max) f = parte(max); }
    var ini = min ? Math.max(+min.slice(0, 4), hA - 120) : nac ? hA - 110 : hA - 60, fin = max ? Math.min(+max.slice(0, 4), hA + 30) : hA + 15;
    ini = Math.min(ini, f.a); fin = Math.max(fin, f.a);
    var host = document.createElement('div'); host.id = 'ruedaFecha'; var r = host.attachShadow({ mode: 'open' });
    r.innerHTML = '<style>' + CSS + '</style><div class="velo' + (oscuro(inp) ? ' osc' : '') + '"><div class="rf" role="dialog" aria-modal="true" aria-label="Elegir fecha"><header><h2></h2><button type="button" class="rd hoy">Hoy</button><button type="button" class="rd x" aria-label="Cerrar"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button></header>' +
      '<div class="ruedas"><div class="banda"></div><div class="col" data-c="d" tabindex="0" role="spinbutton" aria-label="Día"></div><div class="col" data-c="m" tabindex="0" role="spinbutton" aria-label="Mes"></div><div class="col" data-c="a" tabindex="0" role="spinbutton" aria-label="Año"></div></div>' +
      '<div class="dice" aria-live="polite"></div><div class="pie">' + (antes && !inp.required ? '<button type="button" class="quita">Quitar</button>' : '') + '<button type="button" class="listo">Listo</button></div></div></div>';
    var q = function (s) { return r.querySelector(s); }, col = { d: q('[data-c=d]'), m: q('[data-c=m]'), a: q('[data-c=a]') }, vivo = false;
    q('h2').textContent = titulo(inp);
    var llena = function (c, l) { col[c].innerHTML = l.map(function (x) { return '<div class="it" data-n="' + x[0] + '">' + x[1] + '</div>'; }).join(''); };
    var llenaDias = function () { var n = dias(f.a, f.m), l = []; for (var i = 1; i <= n; i++) l.push([i, i]); if (col.d.children.length !== n) llena('d', l); if (f.d > n) f.d = n; };
    var idx = function (c) { return c === 'a' ? f.a - ini : f[c] - 1; };
    // Mientras la mueve el código («Hoy», un toque en una fila, un límite) manda «f» y no lo que va pasando por la banda.
    var guia = 0;
    // Un nacimiento vacío no se guarda sin girar nada: quedaría un 1 de enero de 1990 que nadie escogió.
    var falta = nac && !antes, elegido = function () { if (falta) { falta = false; pinta(); } };
    var va = function (c, suave) { var y = idx(c) * ALTO, s = suave && !calma.matches && Math.abs(col[c].scrollTop - y) <= 6 * ALTO; if (s) guia = Date.now() + 500; col[c].scrollTo({ top: y, behavior: s ? 'smooth' : 'auto' }); }, todas = function (s) { va('d', s); va('m', s); va('a', s); };
    var pinta = function () {
      Object.keys(col).forEach(function (c) {
        Array.prototype.forEach.call(col[c].children, function (e) {
          var n = +e.dataset.n, s = c === 'a' ? p4(n) : c === 'm' ? p4(f.a) + '-' + p2(n) : p4(f.a) + '-' + p2(f.m) + '-' + p2(n);
          e.classList.toggle('on', n === f[c]); e.classList.toggle('no', !!((min && s < min.slice(0, s.length)) || (max && s > max.slice(0, s.length))));
        });
        col[c].setAttribute('aria-valuenow', f[c]); col[c].setAttribute('aria-valuetext', c === 'm' ? MES[f.m - 1] : f[c]);
      });
      q('.dice').textContent = falta ? 'Gire para elegir' : largo(f); q('.listo').disabled = falta; q('.hoy').disabled = junta(f) === H || !!(min && H < min) || !!(max && H > max);
    };
    var ajusta = function () { var s = junta(f), b = min && s < min ? min : max && s > max ? max : ''; if (b) { f = parte(b); llenaDias(); pinta(); todas(true); } };
    var cambia = function (c, n) { if (f[c] === n) return; f[c] = n; falta = false; if (c !== 'd') { var a = f.d; llenaDias(); if (a !== f.d) va('d'); } pinta(); };
    // Lo que se ve en la banda es lo que vale, aunque la rueda siga girando cuando se toca «Listo».
    var lee = function () { if (Date.now() > guia) ['a', 'm', 'd'].forEach(function (c) { var k = col[c].children, i = Math.max(0, Math.min(k.length - 1, Math.round(col[c].scrollTop / ALTO))); cambia(c, +k[i].dataset.n); }); ajusta(); };
    var cierra = function () { if (!v) return; v = null; vivo = false; document.removeEventListener('keydown', tecla, true); q('.velo').classList.remove('on'); host.style.pointerEvents = 'none'; setTimeout(function () { host.remove(); }, calma.matches ? 0 : 260); };
    var pone = function (s) { cierra(); if (!inp.isConnected || inp.value === s) return; inp.value = s; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); };
    var listo = function () { lee(); if (!falta) pone(junta(f)); };
    var tecla = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cierra(); return; }
      var a = r.activeElement;
      if (e.key === 'Tab') { var t = Array.prototype.filter.call(r.querySelectorAll('button,.col'), function (x) { return !x.disabled; }), i = t.indexOf(a), n = i + (e.shiftKey ? -1 : 1); if (i < 0 || n < 0 || n >= t.length) { e.preventDefault(); t[n < 0 ? t.length - 1 : 0].focus(); } return; }
      if (!a || !a.classList.contains('col')) return;
      var c = a.getAttribute('data-c'), k = { ArrowDown: 1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[e.key], o = ['d', 'm', 'a'];
      if (k) { e.preventDefault(); var j = Math.max(0, Math.min(a.children.length - 1, idx(c) + k)); cambia(c, +a.children[j].dataset.n); va(c); ajusta(); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var y = o[o.indexOf(c) + (e.key === 'ArrowRight' ? 1 : -1)]; if (y) { e.preventDefault(); col[y].focus({ preventScroll: true }); } }
      if (e.key === 'Enter') { e.preventDefault(); listo(); }
    };
    Object.keys(col).forEach(function (c) {
      var t;
      col[c].addEventListener('scroll', function () {
        if (!vivo || Date.now() < guia) return; var k = col[c].children, i = Math.max(0, Math.min(k.length - 1, Math.round(col[c].scrollTop / ALTO)));
        cambia(c, +k[i].dataset.n); clearTimeout(t); t = setTimeout(function () { if (vivo) ajusta(); }, 160);
      }, { passive: true });
      col[c].addEventListener('click', function (e) { var it = e.target.closest('.it'); if (it) { elegido(); cambia(c, +it.dataset.n); va(c, true); ajusta(); } });
      col[c].addEventListener('touchstart', function () { guia = 0; }, { passive: true }); col[c].addEventListener('wheel', function () { guia = 0; }, { passive: true });
    });
    // Nada de lo que pasa aquí llega a la página: sus ventanas se cierran al tocar fuera.
    ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'input', 'change'].forEach(function (n) { host.addEventListener(n, function (e) { e.stopPropagation(); }); });
    q('.velo').addEventListener('touchmove', function (e) { if (!(e.target.closest && e.target.closest('.col'))) e.preventDefault(); }, { passive: false });
    q('.velo').addEventListener('click', function (e) { if (e.target === q('.velo')) cierra(); });
    q('.x').addEventListener('click', cierra); q('.listo').addEventListener('click', listo);
    if (q('.quita')) q('.quita').addEventListener('click', function () { pone(''); });
    q('.hoy').addEventListener('click', function () { f = parte(H); falta = false; llenaDias(); pinta(); todas(true); });
    document.addEventListener('keydown', tecla, true);
    v = { cerrar: cierra };
    var act = document.activeElement; if (act && act !== document.body && act.blur) act.blur();   // baja el teclado
    (inp.closest('dialog[open]') || document.body).appendChild(host);
    llenaDias(); llena('m', MES.map(function (m, i) { return [i + 1, m]; })); var l = []; for (var a = ini; a <= fin; a++) l.push([a, a]); llena('a', l);
    pinta(); todas(); void host.offsetWidth; q('.velo').classList.add('on');
    requestAnimationFrame(function () { requestAnimationFrame(function () { todas(); vivo = true; }); }); col.d.focus({ preventScroll: true });
  }

  // El toque se detiene en touchend: si el campo llega a recibir el foco, el teléfono abre su propio calendario.
  var campoDe = function (t) { if (!t || !t.closest) return null; var i = t.closest('input[type="date"]'), l = i ? null : t.closest('label'); if (!i && l && !t.closest('button,a,input,select,textarea')) i = l.control; return sirve(i) ? i : null; };
  var toque = null;
  document.addEventListener('touchstart', function (e) { var t = e.touches[0]; toque = tactil.matches && e.touches.length === 1 && campoDe(e.target) ? { x: t.clientX, y: t.clientY, i: campoDe(e.target) } : null; }, { passive: true, capture: true });
  document.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (toque && (Math.abs(t.clientX - toque.x) > 10 || Math.abs(t.clientY - toque.y) > 10)) toque = null; }, { passive: true, capture: true });
  document.addEventListener('touchcancel', function () { toque = null; }, true);
  document.addEventListener('touchend', function (e) { var x = toque; toque = null; if (!x || !tactil.matches) return; e.preventDefault(); abrir(x.i); }, { passive: false, capture: true });
  document.addEventListener('click', function (e) { if (!tactil.matches || v) return; var i = campoDe(e.target); if (i) { e.preventDefault(); abrir(i); } }, true);
  window.RuedaFecha = { abrir: abrir, cerrar: function () { if (v) v.cerrar(); } };
})();
