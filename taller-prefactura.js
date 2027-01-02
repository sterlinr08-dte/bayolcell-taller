/* BAYOL CELL · Pantalla «Prefactura» con el diseño de la Prefactura de STUDIO (19-oct-2026).
   Dueño: «vamos a cambiar donde dice recepción … ponerle prefactura … rediseñar esa parte para que se parezca a la de
   estudio … que se vea igual … reestructurarla».
   · Un solo documento (como STUDIO): cabecera (BAYOL CELL · PREFACTURA · Nº · fecha) → «Facturar a» + «Condiciones»
     → «Equipo recibido» + «Falla reportada» → buscador → artículos en 2 líneas → accesos + totales → barra fija abajo.
   · Solo MUEVE los campos que ya existen (mismos id, mismos onchange) y vuelve a pintar el carrito con las mismas funciones
     (_rpCant, _rpPrecio, _rpQuitar, _rpDesc, _rpImeiKey, _rpQuitarImei). Guardar sigue siendo _rpGuardar.
     No toca Info Plus, la base ni los cálculos.
   · 20-oct-2026: pantalla limpia como STUDIO. Lo que no es de la prefactura (equipo, falla, datos del cliente,
     técnico, seguridad, rifa) queda plegado en «Equipo, falla y más datos (opcional)». Comentario al pie.
   · Capa reversible: sin html.bc-pf no hace nada (vuelve la Recepción anterior). Apagar: BC_PF=false o localStorage bc_pf_off='1'. */
(function () {
  'use strict';
  var doc = document;
  if (!doc.documentElement.classList.contains('bc-pf')) return;

  function q(sel, root) { return (root || doc).querySelector(sel); }
  function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plata(n) { try { return money(n); } catch (e) { return 'RD$ ' + Number(n || 0).toFixed(2); } }
  function val(id) { var e = doc.getElementById(id); return e ? String(e.value || '').trim() : ''; }
  function st() { try { return (typeof _rpState !== 'undefined' && _rpState) || null; } catch (e) { return null; } }
  function campo(id) { var e = doc.getElementById(id); return e ? (e.closest('.rx-body > div') || e.parentElement) : null; }
  // 2-nov-2026 (dueño: «donde va el precio poner las comas y los puntos»): mientras se escribe, 10000000 → 10,000,000;
  // un solo punto para los centavos (máx. 2). El cursor se queda en su sitio. _rpPrecio quita las comas al guardar.
  window.bcFmtDinero = function (el) {
    if (!el) return;
    var v = el.value, pos = el.selectionStart == null ? v.length : el.selectionStart;
    var antes = v.slice(0, pos).replace(/[^0-9.]/g, '').length; // cifras y punto antes del cursor
    var limpio = v.replace(/[^0-9.]/g, ''), k = limpio.indexOf('.');
    if (k >= 0) limpio = limpio.slice(0, k + 1) + limpio.slice(k + 1).replace(/\./g, '').slice(0, 2);
    var partes = limpio.split('.'), ent = partes[0].replace(/^0+(?=\d)/, '');
    var nuevo = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (partes.length > 1 ? '.' + partes[1] : '');
    if (nuevo === v) return;
    el.value = nuevo;
    var n = 0, p2 = 0; while (p2 < nuevo.length && n < antes) { if (/[0-9.]/.test(nuevo[p2])) n++; p2++; }
    try { el.setSelectionRange(p2, p2); } catch (e) {}
  };
  function num2(n) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function tot(items) { try { return _rpTotales(items); } catch (e) { var t = (items || []).reduce(function (a, it) { return a + Number(it.precio) * Number(it.cant); }, 0); return { subtotal: t, descuento: 0, total: t }; } }
  function importe(it) { try { return _rpImporte(it); } catch (e) { return Number(it.precio) * Number(it.cant); } }
  function fechaHoy() { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); }

  var R = {}; // referencias a las piezas del documento

  function organizar() {
    var v = doc.getElementById('v-recepcion');
    if (!v || v.dataset.bcPf === '1') return !!v;
    var cols = q('.rx-cols', v);
    var cards = cols ? Array.prototype.slice.call(cols.children).filter(function (c) { return c.classList.contains('rx-card'); }) : [];
    if (cards.length < 4 || !doc.getElementById('rxArticulos') || !doc.getElementById('rxResumen')) return false;
    var cli = cards[0], equ = cards[1], adi = cards[2], fal = cards[3];
    var layout = q('.rx-layout', v);
    var art = layout && Array.prototype.slice.call(cols.parentElement.children).filter(function (c) { return c !== cols && c.classList.contains('rx-card'); })[0];
    if (!art) return false;
    v.dataset.bcPf = '1';
    v.classList.add('bcpf');

    // ── Documento ──
    var docu = el('div', 'bcpf-doc');
    var pad = el('div', 'bcpf-pad');
    docu.appendChild(pad);

    // Cabecera
    var dh = el('div', 'bcpf-dh',
      '<div class="dhl"><div class="emp">BAYOL CELL</div><div class="empsub">Prefactura de Info Plus</div></div>' +
      '<div class="dhr"><span class="dtit">Prefactura</span>' +
      '' +
      // 23-oct-2026 (dueño: «habilitar un icono para configurar la impresora, los empleados no tienen acceso»): abre Configuración → Impresora. Va antes de la lupa (dueño, 23-oct).
      // 24-oct-2026 (auditoría visual): engranaje en vez de impresora, para que no parezca que imprime.
      '<button type="button" class="ibtn ibtn-imp" aria-label="Configurar impresora" title="Impresora: configurar"><i class="ti ti-settings" aria-hidden="true"></i></button>' +
      '<button type="button" class="ibtn" aria-label="Buscar prefacturas" title="Buscar prefacturas"><i class="ti ti-search" aria-hidden="true"></i></button>' +
      '<span class="dno">Nº</span><span class="dnum">Nueva</span><span class="dfec">' + fechaHoy() + '</span></div>' +
      '<div class="dest"></div>');
    pad.appendChild(dh);
    R.num = q('.dnum', dh); R.est = q('.dest', dh); q('.dhl', dh).appendChild(R.est); // estado debajo de «Prefactura de Info Plus», sin fila propia
    // Lupa de arriba (dueño: «no es copiar, es una lupa»): busca las prefacturas guardadas. Es la única entrada.
    q('.ibtn:not(.ibtn-imp)', dh).addEventListener('click', function () { try { _rpHistorial(); } catch (e) {} });
    q('.ibtn-imp', dh).addEventListener('click', function () { try { nav('configImpresora', doc.getElementById('menu-configImpresora')); } catch (e) {} });

    // Facturar a + Condiciones. 20-oct-2026 (dueño): «ponerla como la tenemos en estudio y quitar todo lo otro … para
    // irle agregando». En «Facturar a» queda solo la tarjeta del cliente; los campos del cliente bajan a «Más datos».
    var p1 = el('div', 'bcpf-partes');
    var cCli = el('div', 'pcol', '<div class="plab">Cliente</div>'); // 22-oct-2026 (dueño): «Cliente», no «Facturar a»
    var tarjeta = el('button', 'pcli', '<span class="pav" aria-hidden="true"><i class="ti ti-user"></i></span>' +
      '<span class="pinfo"><span class="pnom">CONTADO: 1</span><span class="pdet"></span></span>' +
      '<span class="pchev">Cambiar <i class="ti ti-chevron-right" aria-hidden="true"></i></span>');
    tarjeta.type = 'button'; tarjeta.setAttribute('aria-label', 'Cambiar el cliente de Info Plus');
    tarjeta.addEventListener('click', function () { try { _rpBuscarCliente(); } catch (e) {} });
    cCli.appendChild(tarjeta);
    R.pav = q('.pav', tarjeta); R.pnom = q('.pnom', tarjeta); R.pdet = q('.pdet', tarjeta);
    var camposCli = el('div', 'bcpf-campos');
    var bodyCli = q('.rx-body', cli);
    Array.prototype.slice.call(bodyCli.children).forEach(function (c, i) {
      if (i === 0 || c.id === 'rxClienteChip') { c.classList.add('bcpf-oculto'); return; } // buscador y chip viejos: los reemplaza la tarjeta
      camposCli.appendChild(c);
    });
    // 20-oct-2026 (dueño: «ahorrar espacio»): una sola franja con 4 casillas en PC: Facturar a · Precio del cliente · Almacén · Vendedor
    p1.classList.add('bcpf-franja');
    var nivel = doc.getElementById('rxNivel');
    var fNivel = null;
    if (nivel) { fNivel = el('div', 'pcol bcpf-campos'); var fN = el('div', '', '<label for="rxNivel">Precio</label>'); fN.appendChild(nivel); fNivel.appendChild(fN); }
    // «Tipo de cliente» y «Precio» decían lo mismo (dueño: «veo que se repite»): queda solo «Precio del cliente».
    // El tipo (final / tienda) se sigue guardando igual: se deriva del precio elegido.
    var selTipo = q('#c_tipo', camposCli), fTipo = selTipo && selTipo.parentElement; if (fTipo) fTipo.classList.add('bcpf-oculto'); // (aún fuera del documento: se busca dentro del bloque)
    if (nivel) nivel.addEventListener('change', tipoDesdeNivel);
    p1.appendChild(cCli); if (fNivel) p1.appendChild(fNivel);
    ['rxAlmacen', 'rxVendedor'].forEach(function (id) { var l = doc.querySelector('label[for="' + id + '"]') || (campo(id) && campo(id).querySelector('label')); if (l) Array.prototype.slice.call(l.childNodes).forEach(function (n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/\s*\(Info Plus\)/i, ''); }); });
    var fAlm = campo('rxAlmacen'); if (fAlm) { var cAlm = el('div', 'pcol bcpf-campos'); cAlm.appendChild(fAlm); p1.appendChild(cAlm); }
    // 23-oct-2026 (dueño: «más compacto y ahorra palabras»): las opciones del almacén sin «Localidad» / «Oficina» / «Almacén».
    function acortarAlm() { var sa = doc.getElementById('rxAlmacen'); if (!sa) return; Array.prototype.forEach.call(sa.options, function (o) { var t = o.textContent.replace(/^\s*(Localidad|Oficina|Almacén)\s+/i, '').trim().toUpperCase(); if (t && t !== o.textContent) o.textContent = t; }); } // dueño: «NAVARRETE», en mayúsculas
    acortarAlm(); setTimeout(acortarAlm, 1500); setTimeout(acortarAlm, 4000);
    // 22-oct-2026 (dueño: «vendedor arriba también»): el Vendedor vuelve a la franja, como 4.ª casilla.
    var fVenArriba = campo('rxVendedor');
    if (fVenArriba) { var cVenArriba = el('div', 'pcol bcpf-campos bcpf-vend'); cVenArriba.appendChild(fVenArriba); p1.appendChild(cVenArriba); }
    // 20-oct-2026 (dueño): el «Vendedor» va al pie, al lado de «Pedir reseña» (fijo para cada empleada; lo decide _rpInit)
    var fVen = campo('rxVendedor'), avisoV = doc.getElementById('rxVendAviso');
    pad.appendChild(p1);
    // 22-oct-2026 (dueño: «ponlo arriba»): los datos del cliente de contado (nombre, WhatsApp, cédula) van debajo de
    // «Facturar a», no en el plegable. Son los que viajan a Info Plus con el código 1.
    var lNom = q('#c_nombre', camposCli) && q('#c_nombre', camposCli).parentElement.querySelector('label'); if (lNom) lNom.textContent = 'Nombre';
    var lWa = q('#c_whatsapp', camposCli) && q('#c_whatsapp', camposCli).parentElement.querySelector('label'); if (lWa) lWa.textContent = 'WhatsApp';
    // 23-oct-2026 (dueño: «Debajo del nombre es opcional»): la cédula va justo debajo del nombre, marcada como opcional.
    var fCed = q('#c_cedula', camposCli), filaCed = fCed && fCed.closest('.bcpf-campos > div'), fNom = q('#c_nombre', camposCli) && q('#c_nombre', camposCli).parentElement;
    if (filaCed && fNom) { camposCli.insertBefore(filaCed, fNom.nextSibling); filaCed.classList.add('bcpf-ced'); var lCed = fCed.parentElement.querySelector('label'); if (lCed) lCed.textContent = 'Cédula'; }
    var cliDatos = el('div', 'bcpf-clidatos'); cliDatos.appendChild(camposCli); pad.appendChild(cliDatos);
    // 23-oct-2026 (Opción B PC): cuando la capa de marketing cuelga su casilla «Recibir promociones por WhatsApp» (llega después,
    // por su propio observador), se le agrega el texto corto «Promos» para la píldora de PC. En celular sigue la tarjeta completa.
    var fWaCell = q('#c_whatsapp', camposCli) && q('#c_whatsapp', camposCli).parentElement;
    function promoCorto() {
      var box = fWaCell && fWaCell.querySelector('.bc-mkt-consent'); if (!box || box.querySelector('.bcpf-promo-t')) return !!box;
      var t = box.querySelector('.bc-mkt-title'); if (!t) return false;
      var s = el('span', 'bcpf-promo-t', 'Promos'); t.parentNode.insertBefore(s, t.nextSibling);
      box.title = 'Recibir promociones por WhatsApp. Pase el ratón para ver la sucursal y el estado.';
      return true;
    }
    if (fWaCell && !promoCorto() && typeof MutationObserver === 'function') {
      var moWa = new MutationObserver(function () { if (promoCorto()) moWa.disconnect(); });
      moWa.observe(fWaCell, { childList: true, subtree: true });
    }

    // Equipo, falla y lo demás: opcional (dueño: «la falla … opcional, no obligatorio. Y … los equipos también»).
    var camposEq = el('div', 'bcpf-campos');
    Array.prototype.slice.call(q('.rx-body', equ).children).forEach(function (c) { camposEq.appendChild(c); });
    var camposFa = el('div', 'bcpf-campos');
    var fComent = campo('o_observaciones'); // el comentario sube al pie del documento (como la nota de STUDIO)
    Array.prototype.slice.call(q('.rx-body', fal).children).forEach(function (c) { if (c !== fComent) camposFa.appendChild(c); });
    var chk = doc.getElementById('checksFisico');
    var fallasCard = chk ? chk.closest('.card') : null;
    var seg = q('.rx-seg', v);
    var camposAd = el('div', 'bcpf-campos');
    Array.prototype.slice.call(q('.rx-body', adi).children).forEach(function (c) { camposAd.appendChild(c); });
    // Sin asteriscos: ya nada de esto es obligatorio para la prefactura
    [camposCli, camposEq].forEach(function (b) {
      Array.prototype.slice.call(b.querySelectorAll('label')).forEach(function (l) {
        Array.prototype.slice.call(l.childNodes).forEach(function (n) { if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/\s*\*\s*$/, ' ').replace(/\s+$/, ''); });
      });
    });

    // Buscador de artículos (el de STUDIO que ya existía) + Servicio / falla
    var zona = q('.rx-art-search', art);
    var busc = el('div', 'bcpf-busc');
    if (zona) busc.appendChild(zona);
    pad.appendChild(busc);
    if (typeof window.bcRxBuscador === 'function') window.bcRxBuscador(v, busc);
    var nota = q('.rx-art-search > span', busc); if (nota) nota.classList.add('bcpf-oculto');
    busc.classList.add('bcpf-busc-fila'); // «Servicio / falla» en la misma línea del buscador
    var bSrv = q('.bcrx-srv', busc); if (bSrv) { bSrv.innerHTML = '<i class="ti ti-tool" aria-hidden="true"></i><span>Servicio</span>'; bSrv.setAttribute('aria-label', 'Agregar servicio o falla'); }
    // 31-oct-2026 (dueño): accesos rápidos en una fila encima de «Buscar artículo»: Delivery, Servicio, Activación y
    // Recarga (artículos de Info Plus 1161, 1121, 1187 y 1186). El botón Servicio de siempre queda escondido y la fila lo usa.
    if (bSrv && !q('.bcpf-rapidos', pad)) {
      bSrv.classList.add('bcpf-oculto');
      var fila = el('div', 'bcpf-rapidos'); fila.setAttribute('role', 'group'); fila.setAttribute('aria-label', 'Accesos rápidos');
      // 31-oct-2026 (dueño: «organizar los íconos»): ti-sim no existe en Tabler 2.47 (Activar salía sin ícono) → ti-device-sim;
      // Recarga con un celular (no una moneda, que se confundía con pago). Cada ícono va en su cuadrito y todos tienen 2 líneas.
      [['1161', 'ti-truck-delivery', 'Delivery'], ['srv', 'ti-tool', 'Servicio'], ['1187', 'ti-device-sim', 'Activar'], ['1186', 'ti-device-mobile-up', 'Recarga']].forEach(function (b) {
        var x = el('button', 'bcpf-rap'); x.type = 'button'; x.setAttribute('data-rap', b[0]);
        x.innerHTML = '<span class="ic" aria-hidden="true"><i class="ti ' + b[1] + '"></i></span><span class="tx"><span class="nm">' + b[2] + '</span><small class="rp"></small></span>';
        x.addEventListener('click', function () { if (b[0] === 'srv') { try { _rpAgregarServicio(); } catch (e) {} } else tocarRapido(b[0]); });
        fila.appendChild(x);
      });
      pad.insertBefore(fila, busc);
      var fFalla = doc.getElementById('o_falla'); if (fFalla) fFalla.addEventListener('input', function () { actualizarRapidos(); });
      setTimeout(actualizarRapidos, 0);
    }

    // Artículos
    var lista = doc.getElementById('rxArticulos');
    var envLista = lista.parentElement; // el div con overflow-x
    pad.appendChild(lista);
    R.cnt = el('div', 'bcpf-cnt'); pad.appendChild(R.cnt);

    // Pie: accesos + comentario | totales
    var pie = el('div', 'bcpf-pie');
    var otras = el('div', 'bcpf-otras');
    var qs = el('div', 'bcpf-qs');
    function pildora(ic, txt, fn) { var b = el('button', 'bcpf-q', '<i class="ti ' + ic + '" aria-hidden="true"></i><span>' + txt + '</span>'); b.type = 'button'; b.addEventListener('click', fn); qs.appendChild(b); return b; }
    pildora('ti-file-plus', 'Nueva', function () { nueva(); });
    // 23-oct-2026 (dueño): la prefactura se envía sola al guardar (si hay WhatsApp). El botón pasa a mandar las CUENTAS DE PAGO.
    pildora('ti-brand-whatsapp', 'Enviar cuentas de pago', function () { var m = window.bcMov && window.bcMov.envia; if (m) m(this, function () { return _rpEnviarCuentasWhatsApp(true); }); else try { _rpEnviarCuentasWhatsApp(); } catch (e) {} });
    // Herramientas rápidas: queda solo «Pedir reseña» a mano (dueño: «puede dejar el asunto de la reseña»); la rifa baja a «Más datos».
    var tools = q('.rx-toolsbox', v);
    var resCard = doc.getElementById('resenaWa') && doc.getElementById('resenaWa').closest('.card');
    var rifaCard = doc.getElementById('rifaNombre') && doc.getElementById('rifaNombre').closest('.card');
    var detRes = null;
    if (resCard) {
      detRes = el('details', 'bcpf-det bcpf-resena');
      detRes.innerHTML = '<summary hidden></summary>';
      detRes.appendChild(resCard);
      pildora('ti-star', 'Pedir reseña', function () { detRes.open = !detRes.open; if (detRes.open) { var i = doc.getElementById('resenaWa'); if (i) i.focus(); } });
    }
    var qrow = el('div', 'bcpf-qrow'); qrow.appendChild(qs);
    if (avisoV) { avisoV.classList.add('bcpf-vaviso'); qrow.appendChild(avisoV); }
    otras.appendChild(qrow);
    R.qrow = qrow;
    if (detRes) otras.appendChild(detRes);
    // Comentario (como «Agregar nota o condiciones al documento» de STUDIO)
    var detCom = el('details', 'bcpf-det bcpf-coment');
    detCom.innerHTML = '<summary><i class="ti ti-note" aria-hidden="true"></i><span>Comentario</span><i class="ti ti-chevron-down bcpf-chev" aria-hidden="true"></i></summary>';
    if (fComent) {
      var lCom = q('label', fComent); if (lCom) lCom.innerHTML = 'Comentario';
      var tCom = doc.getElementById('o_observaciones'); if (tCom) tCom.placeholder = 'Nota';
      detCom.appendChild(fComent);
      detCom.appendChild(el('p', 'bcpf-nota', 'Sale impreso y va a Info Plus.'));
    }
    otras.appendChild(detCom);
    R.com = detCom;
    var tot = el('div', 'bcpf-tot',
      '<div class="tr"><span>Artículos</span><b class="t-art">0</b></div>' +
      '<div class="tr"><span>Subtotal</span><b class="t-sub">RD$ 0.00</b></div>' +
      '<div class="tr td" hidden><span>Descuento por línea</span><b class="t-des">RD$ 0.00</b></div>' +
      '<div class="tr tdm"><label><span>Descuento RD$</span><span class="dmw"><i>RD$</i><input class="dm" inputmode="decimal" autocomplete="off" placeholder="0.00" enterkeyhint="done" aria-label="Descuento en pesos sobre toda la prefactura" onfocus="this.select()" onkeydown="if(event.key===&quot;Enter&quot;){event.preventDefault();this.blur();}" onchange="this.blur();_rpDescMonto(this.value)"></span></label></div>' +
      '<div class="tr tt"><span>Total</span><b class="t-tot">RD$ 0.00</b></div>' +
      '<div class="t-info"></div>');
    R.tArt = q('.t-art', tot); R.tSub = q('.t-sub', tot); R.tDes = q('.t-des', tot); R.tDesF = q('.td', tot); R.tTot = q('.t-tot', tot); R.tInfo = q('.t-info', tot); R.tDm = q('.dm', tot); R.tDmF = q('.tdm', tot);
    pie.appendChild(otras); pie.appendChild(tot);
    pad.appendChild(pie);

    // «Equipo, falla y más datos (opcional)»: todo lo que salió de la pantalla principal, plegado
    var mas = el('details', 'bcpf-mas');
    mas.innerHTML = '<summary><i class="ti ti-device-mobile" aria-hidden="true"></i><span class="mt">Equipo y falla</span>' +
      '<span class="bcpf-res"></span><i class="ti ti-chevron-down bcpf-chev" aria-hidden="true"></i></summary>';
    var cuerpo = el('div', 'bcpf-mas-body');
    cuerpo.appendChild(el('p', 'bcpf-nota', 'Con equipo, se crea también la orden.'));
    function seccion(tit, nodos) { var s = el('section', 'bcpf-sec', '<h4>' + tit + '</h4>'); nodos.forEach(function (n) { if (n) s.appendChild(n); }); cuerpo.appendChild(s); return s; }
    seccion('Equipo recibido', [camposEq]);
    var sFa = seccion('Falla reportada', [camposFa]);
    [fallasCard, seg].forEach(function (c) { if (c) { c.classList.add('bcpf-plegable'); sFa.appendChild(c); } });
    seccion('Orden de reparación', [camposAd]);
    if (rifaCard) seccion('Otras herramientas', [rifaCard]);
    mas.appendChild(cuerpo);
    pad.appendChild(mas);
    docu.appendChild(el('div', 'bcpf-keys', '<span><kbd>F2</kbd> Buscar artículo</span><span><kbd>F9</kbd> Guardar</span><span><kbd>F10</kbd> Nueva prefactura</span>'));
    doc.addEventListener('keydown', function (e) {
      if (!v.classList.contains('active')) return;
      if (e.key === 'F9') { e.preventDefault(); guardarYa(false); }
      else if (e.key === 'F10') { e.preventDefault(); nueva(); }
    });
    R.mas = mas; R.res = q('.bcpf-res', mas);
    q('summary', mas).addEventListener('click', function () { mas.dataset.tocado = '1'; }); // solo el toque del usuario (no cuando el sistema la abre)
    if (tools) tools.classList.add('bcpf-oculto');

    // Armar: el documento, y la lista de prefacturas realizadas debajo
    layout.parentNode.insertBefore(docu, layout);
    layout.classList.add('bcpf-oculto'); // queda #rxResumen dentro (lo usa _rpRenderResumen); no se ve
    [cli, equ, adi, fal, art].forEach(function (c) { c.classList.add('bcpf-oculto'); });
    if (envLista && envLista !== lista && !envLista.children.length) envLista.classList.add('bcpf-oculto');
    var titLista = q('#recepcionesLista') && q('#recepcionesLista').closest('.card');
    // 22-oct-2026 (dueño): «quitar Prefacturas realizadas». El historial queda en la ficha del cliente (pestaña Compras) y en la píldora «Prefacturas».
    if (titLista) { titLista.classList.add('bcpf-hist', 'bcpf-oculto'); var h = q('h3', titLista); if (h) h.lastChild.nodeValue = ' Prefacturas realizadas'; var hb = q('button[onclick*="_rpHistorial"]', titLista); if (hb) hb.classList.add('bcpf-oculto'); } // «Historial de prefacturas» repetía la píldora «Prefacturas»

    // Barra fija abajo: Total · Cancelar · Guardar · Guardar con la impresora (dueño, 01-ene-2027: «guardar más el icono de la
    // impresora y la animación de imprimir»). La hoja de abajo va en su propio svg para que salga por la ranura.
    var bar = el('div', 'bcpf-bar', '<div class="bt"><span class="bl">Total</span><b class="bn">RD$ 0.00</b></div>' +
      '<button type="button" class="bb bcan" hidden>Cancelar</button>' +
      '<button type="button" class="bb bg"><i class="ti ti-device-floppy" aria-hidden="true"></i><span>Guardar</span></button>' +
      '<button type="button" class="bb bgi">' + IMPRESORA + '<span>Guardar</span></button>' +
      '<button type="button" class="bb bfac" hidden><i class="ti ti-receipt" aria-hidden="true"></i><span></span></button>' +
      '<span class="bfin" hidden>Ya facturada</span>');
    v.appendChild(bar); v.classList.add('bcpf-con-barra');
    R.bar = bar; R.bn = q('.bn', bar);
    q('.bg', bar).addEventListener('click', function () { guardarYa(false); });
    // Facturada o sin cambios: solo imprime. Así no se vuelve a mandar a Info Plus ni por WhatsApp al cliente.
    q('.bgi', bar).addEventListener('click', function () { if (soloImprimir(st())) { try { if (window.bcMov && window.bcMov.imprime) window.bcMov.imprime(this); _rpImprimir(); } catch (e) {} } else guardarYa(true); });
    q('.bcan', bar).addEventListener('click', function () { cancelar(); });
    q('.bfac', bar).addEventListener('click', function () { var n = this.dataset.num; if (n && window.abrirCajaFactura) window.abrirCajaFactura(n); });
    v.addEventListener('focusin', function (e) { if (e.target.matches('input,textarea,select') && matchMedia('(max-width: 760px)').matches) bar.classList.add('bcpf-oculta'); });
    v.addEventListener('focusout', function () { setTimeout(function () { var a = doc.activeElement; if (!a || !v.contains(a) || !a.matches('input,textarea,select')) bar.classList.remove('bcpf-oculta'); }, 60); });

    // Repintar al escribir datos del cliente o al cambiar los datos adicionales
    ['c_nombre', 'c_whatsapp', 'c_cedula', 'c_rnc', 'e_marca', 'e_modelo', 'e_imei', 'o_falla', 'o_observaciones'].forEach(function (id) { var e = doc.getElementById(id); if (e) e.addEventListener('input', pintarDoc); });
    mas.addEventListener('change', pintarDoc);
    enganchar();
    pintarCarrito(); pintarDoc();
    setTimeout(pintarDoc, 1500);
    return true;
  }

  // ── Carrito en 2 líneas (como STUDIO) con las mismas funciones de siempre ──
  // 20-oct-2026 (dueño: «en STUDIO los artículos con IMEI tienen un ícono, es mejor»): en la línea va un botón «IMEI n»
  // (como `nxFacSerial` de STUDIO) que abre una ventanita para escanear o escribir los IMEI; la cantidad se ajusta sola.
  // Usa las mismas funciones de siempre (_rpImeiKey → _rpAgregarImei, _rpQuitarImei).
  function filaImeis(it, i) {
    if (!it.serial) return '<div class="bcpf-imei nada" aria-hidden="true">—</div>';
    var n = (it.imeis || []).length;
    return '<div class="bcpf-imei"><button type="button" class="bcpf-imeib' + (n ? '' : ' falta') + '" data-imei="' + i + '" title="Escanear o ver los IMEI">' +
      '<i class="ti ti-barcode" aria-hidden="true"></i><span>' + (n ? 'IMEI ' + n : 'Escanear IMEI') + '</span></button></div>';
  }
  function imvLista(i) {
    var s = st(), it = s && s.items[i]; if (!it) return '';
    var ims = it.imeis || [];
    return ims.length ? ims.map(function (m, k) {
      return '<span class="imc">' + esc(m) + '<button type="button" aria-label="Quitar IMEI ' + esc(m) + '" onclick="_rpQuitarImei(' + i + ',' + k + ')"><i class="ti ti-x" aria-hidden="true"></i></button></span>';
    }).join('') : '<span class="imf">Sin IMEI: no se puede facturar este equipo.</span>';
  }
  function cerrarImei() { var o = doc.getElementById('bcpfImv'); if (o) { o.remove(); if (window.bcMov && window.bcMov.cerro) window.bcMov.cerro(); } }
  function abrirImei(i) {
    cerrarImei();
    var s = st(), it = s && s.items[i]; if (!it || !it.serial) return;
    var o = el('div', 'bcpf-imv');
    o.id = 'bcpfImv'; o.setAttribute('data-i', i);
    o.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-label="IMEI de ' + esc(it.desc) + '">' +
      '<div class="hd"><b><i class="ti ti-barcode" aria-hidden="true"></i> IMEI · ' + esc(it.desc) + '</b><button type="button" class="vol"><i class="ti ti-arrow-left" aria-hidden="true"></i> Volver</button></div>' +
      '<p>Escanee o escriba el IMEI y presione Enter, o tóquelo en la lista. <b>La cantidad se ajusta sola.</b> El IMEI escrito se comprueba en Info Plus: tiene que existir en ' + esc(almNom()) + ' y ser de este artículo.</p>' +
      '<input id="rpImei_' + i + '" inputmode="numeric" autocomplete="off" placeholder="IMEI del equipo" aria-label="IMEI" onkeydown="_rpImeiKey(event,' + i + ')">' +
      '<div class="lst">' + imvLista(i) + '</div>' +
      '<div class="ims"><div class="imsh">Elegir de la lista</div><div class="imsl"><span class="imsv">Cargando IMEI…</span></div></div>' +
      '<div class="ft"><button type="button" class="ok">Listo</button></div></div>';
    doc.body.appendChild(o);
    cargarElegibles(i);
    o.querySelector('input').addEventListener('input', function () { pintarElegibles(); });
    o.addEventListener('click', function (e) {
      var b = e.target.closest('[data-elegir]'); if (!b) return;
      try { _rpAgregarImei(i, b.getAttribute('data-elegir'), true); } catch (er) {} // viene de Info Plus: ya comprobado
    });
    o.addEventListener('click', function (e) { if (e.target === o || e.target.closest('.vol, .ok')) cerrarImei(); });
    setTimeout(function () { var x = doc.getElementById('rpImei_' + i); if (x) x.focus(); }, 40);
  }
  function refrescarImei() {
    var o = doc.getElementById('bcpfImv'); if (!o) return;
    var l = o.querySelector('.lst'); if (l) { l.innerHTML = imvLista(Number(o.getAttribute('data-i'))); l.scrollTop = l.scrollHeight; }
    // Listo para el próximo IMEI, sin mover la ventana. En el teléfono el cursor solo sigue ahí si ya estaba: tocar la lista no abre el teclado.
    var x = o.querySelector('input'); if (x) { x.value = ''; if (doc.activeElement === x || window.matchMedia('(min-width:1024px)').matches) x.focus({ preventScroll: true }); }
    pintarElegibles();
  }
  // 20-oct-2026 · «Elegir de la lista». Regla del dueño: «7 almacenes, 7 iPhone, uno en cada almacén: la empleada del
  // almacén 1 solo ve el IMEI del iPhone que está en el almacén 1». La lista viene de Info Plus por la función
  // infoplus-imei-almacen (artículo + almacén de la prefactura; para las empleadas, el fijo de su sucursal). Solo trae
  // IMEI que Info Plus confirme de ESE almacén; si no lo confirma, la lista sale vacía y se escanea o escribe.
  var eleg = { clave: null, lista: [], error: '' };
  function almPf() { var a = doc.getElementById('rxAlmacen'); return a ? String(a.value || '') : ''; }
  function almNom() { try { return _rpAlmNombre(); } catch (e) { return 'este almacén'; } }
  function cargarElegibles(i) {
    var s = st(), it = s && s.items[i]; if (!it) return;
    var cod = String(it.cod), alm = almPf(), clave = cod + '@' + alm;
    if (eleg.clave === clave && !eleg.cargando && !eleg.error) { pintarElegibles(); return; }
    eleg = { clave: clave, lista: [], error: '', cargando: true };
    pintarElegibles();
    try {
      supabaseClient.functions.invoke('infoplus-imei-almacen', { body: { codarticulo: cod, codalmacen: alm } }).then(function (r) {
        if (eleg.clave !== clave) return;
        eleg.cargando = false;
        var d = r && r.data;
        if (!d || !d.ok) eleg.error = 'No se pudo consultar Info Plus. Escanee o escriba el IMEI.';
        // 22-oct-2026 · «Lista prudente»: si los IMEI de Info Plus no cuadran con la existencia por tienda, no se listan.
        else if (d.prudente === 'no_cuadra') eleg.error = 'Este equipo se ha movido entre tiendas y Info Plus no confirma cuáles IMEI están aquí. Escanee o escriba el IMEI.';
        else eleg.lista = (d.imeis || []).map(function (m) { return String(m).trim(); }).filter(Boolean);
        pintarElegibles();
      }, function () { if (eleg.clave !== clave) return; eleg.cargando = false; eleg.error = 'No se pudo consultar Info Plus. Escanee o escriba el IMEI.'; pintarElegibles(); });
    } catch (e) { eleg.cargando = false; eleg.error = 'No se pudo consultar Info Plus. Escanee o escriba el IMEI.'; pintarElegibles(); }
  }
  function pintarElegibles() {
    var o = doc.getElementById('bcpfImv'); if (!o) return;
    var box = o.querySelector('.imsl'); if (!box) return;
    o.classList.toggle('larga', eleg.lista.length > 6);   // los elegidos tienen su espacio fijo y no empujan la lista
    var h = o.querySelector('.imsh'); if (h) h.textContent = 'IMEI en ' + almNom();
    if (eleg.cargando) { box.innerHTML = '<span class="imsv">Buscando los IMEI en ' + esc(almNom()) + '…</span>'; return; }
    if (eleg.error) { box.innerHTML = '<span class="imsv">' + esc(eleg.error) + '</span>'; return; }
    var s = st(), usados = {}; ((s && s.items) || []).forEach(function (x) { (x.imeis || []).forEach(function (m) { usados[m] = 1; }); });
    var f = ((o.querySelector('input') || {}).value || '').replace(/\D/g, '');
    var l = eleg.lista.filter(function (m) { return !usados[m] && (!f || m.indexOf(f) >= 0); });
    if (!eleg.lista.length) { box.innerHTML = '<span class="imsv">Info Plus no dio IMEI de este artículo en ' + esc(almNom()) + '. Escanee o escriba el IMEI.</span>'; return; }
    if (!l.length) { box.innerHTML = '<span class="imsv">' + (f ? 'Ningún IMEI de la lista tiene «' + esc(f) + '».' : 'Ya agregó todos los IMEI de la lista.') + '</span>'; return; }
    box.innerHTML = l.slice(0, 60).map(function (m) {
      return '<button type="button" class="imse" data-elegir="' + esc(m) + '" aria-label="Agregar IMEI ' + esc(m) + '"><i class="ti ti-plus" aria-hidden="true"></i>' + esc(m) + '</button>';
    }).join('') + (l.length > 60 ? '<span class="imsv">Mostrando 60 de ' + l.length + '. Escriba los últimos números para afinar.</span>' : '');
  }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#v-recepcion .bcpf-imeib');
    if (b) abrirImei(Number(b.getAttribute('data-imei')));
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarImei(); });
  var IMPRESORA = '<svg class="bcm-imp" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 17h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2M17 9V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v4"/>' +
    '<svg x="0" y="12" width="24" height="12" viewBox="0 12 24 12"><path class="hoja" d="M7 15a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/></svg></svg>';
  window.bcImpresora = IMPRESORA;   // la misma en Factura
  function filaStock(it) {
    var s = null; try { s = _rpStockItem(it); } catch (e) {}
    if (s === null || Number(it.cant) <= s) return '';
    var alm = ''; try { alm = _rpAlmNombre(); } catch (e) {}
    if (_rpEnCero(it)) return '<div class="bcpf-stk cero"><i class="ti ti-alert-triangle" aria-hidden="true"></i> Sin existencia: no se podrá facturar</div>';
    return '<div class="bcpf-stk"><i class="ti ti-alert-triangle" aria-hidden="true"></i> Solo hay ' + s + ' en ' + esc(alm) + '. No se puede facturar esta cantidad.</div>';
  }
  // Quitar un artículo (dueño, 01-ene-2027): sale en el acto —lo que se guarde ya va sin él— y en su sitio queda «Deshacer» 10 segundos.
  // Se acaba antes si cambia algo de la venta o se guarda. Las líneas de un premio se quitan como siempre, sin deshacer.
  var Q = null;
  function firmaQ(s) { return JSON.stringify([(s.items || []).map(function (x) { return [x.cod, x.desc, x.precio, x.cant, x.descPct || 0, x.imeis || []]; }), s.nivel, s.codcliente, s.codprefactura, s.descMonto || 0, val('rxAlmacen')]); }
  function vivaQuita() { if (Q && (Q.s !== st() || Q.s.estado === 'facturada' || guardando() || Q.firma !== firmaQ(Q.s))) { clearTimeout(Q.t); Q = null; } return Q; }
  function barraQuita(s) { return s && vivaQuita() && window.bcFue ? window.bcFue(Q.it.desc, 'pf') : ''; }
  function conQuita(s, filas) { var b = barraQuita(s); if (b) filas.splice(Q.i, 0, b); return filas.join(''); }
  function verQuita() {
    var b = doc.querySelector('#rxArticulos .bcm-fue'); if (!b) return;
    if (!vivaQuita()) { b.remove(); return; }
    if (Q.nuevo) { Q.nuevo = false; if (window.bcMov && window.bcMov.fue) window.bcMov.fue(b, Q.fila); Q.fila = null; }
  }
  window.bcpfQuitar = function (i) {
    var s = st(), it = s && s.items[i]; if (!it || (Q && Date.now() - Q.v < 350)) return;   // el segundo toque de un doble toque caía en la fila siguiente
    if (Q) { clearTimeout(Q.t); Q = null; }
    if (it.raspa) { _rpQuitar(i); return; }
    var q = { s: s, it: it, i: i, estado: s.estado, v: Date.now(), nuevo: true, fila: window.bcMov && window.bcMov.calca ? window.bcMov.calca(doc.querySelectorAll('#rxArticulos .bcpf-it')[i]) : null };
    q.firma = firmaQ(Object.assign({}, s, { items: s.items.filter(function (x) { return x !== it; }) })); Q = q; _rpQuitar(i);
    q.t = setTimeout(function () { if (Q !== q) return; Q = null; var b = doc.querySelector('#rxArticulos .bcm-fue'); if (b) { if (window.bcMov && window.bcMov.cierra) window.bcMov.cierra(b); else b.remove(); } }, window.__bcpfDeshacer || 10000);
  };
  doc.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-desq="pf"]')) return; var q = Q; if (q && Date.now() - q.v < 500) return;
    if (!vivaQuita()) { verQuita(); return; }
    clearTimeout(q.t); Q = null; q.s.items.splice(q.i, 0, q.it); q.s.estado = q.estado; if (!(q.s.firma && q.s.firma === firma(q.s))) _rpMarcarCambio(); _rpRenderCart(); _rpRenderResumen();
    if (window.bcMov && window.bcMov.vuelve) window.bcMov.vuelve(doc.querySelectorAll('#rxArticulos .bcpf-it')[q.i]);
  });

  // «CELULAR IPHONE 14 PRO MAX · 256GB»: el nombre en negrita y el detalle de Info Plus en letra fina debajo. Se guarda e imprime completo.
  function nomDe(it) { var d = String(it.desc || ''), i = it.servicio ? -1 : d.indexOf(' · '); return i < 0 ? [d, ''] : [d.slice(0, i), d.slice(i + 3)]; }
  function pintarCarrito() {
    var c = doc.getElementById('rxArticulos'); if (!c) return;
    var s = st();
    if (!s || !s.items.length) { c.innerHTML = '<div class="bcpf-vacio">Sin artículos</div>' + barraQuita(s); verQuita(); actualizarRapidos(); return; }
    c.innerHTML = '<div class="bcpf-items"><div class="bcpf-ith" aria-hidden="true"><span>Código</span><span>Artículo</span><span>IMEI / serie</span><span>Precio</span><span>Desc.</span><span>Cant.</span><span>Importe</span><span></span></div>' + conQuita(s, s.items.map(function (it, i) {
      var cant = it.serial
        ? '<span class="stp fijo" title="La cantidad sale del número de IMEI">' + it.cant + '</span>'
        : '<span class="stp"><button type="button" aria-label="Quitar una unidad" onclick="_rpCant(' + i + ',' + (Number(it.cant) - 1) + ')">−</button>' +
          '<input type="number" min="1" step="1" value="' + it.cant + '" aria-label="Cantidad" onchange="_rpCant(' + i + ',this.value)">' +
          '<button type="button" aria-label="Agregar una unidad" onclick="_rpCant(' + i + ',' + (Number(it.cant) + 1) + ')">+</button></span>';
      return '<div class="bcpf-it">' +
        // 23-oct-2026 (dueño: «quitar #, mejor que salgan los códigos»): en PC la primera columna es el código; en celular sigue el 01, 02.
        '<span class="n"><em class="ni">' + ('0' + (i + 1)).slice(-2) + '</em><em class="nc" title="' + esc(it.cod) + '">' + esc(it.cod) + '</em></span>' +
        '<div class="d"><button type="button" class="dnb" data-ver="' + i + '" title="Ver precios y cambiar la descripción">' + esc(nomDe(it)[0]) + '</button>' +
        '<div class="dsub"><span class="cod">' + esc(it.cod) + '</span>' + (nomDe(it)[1] ? '<span class="fin">' + esc(nomDe(it)[1]) + '</span>' : '') + (it.servicio ? '<span class="srv">Servicio</span>' : '') + (esRapido(it) ? '<span class="srv dlv">' + RAPIDOS[String(it.cod)].nom + '</span>' : '') + '</div></div>' +
        '<b class="imp">' + plata(importe(it)) + (Number(it.descPct) ? '<s>' + plata(Number(it.precio) * Number(it.cant)) + '</s>' : '') + '</b>' +
        '<button type="button" class="del" aria-label="Quitar ' + esc(it.desc) + '" onclick="bcpfQuitar(' + i + ')"><i class="ti ti-trash" aria-hidden="true"></i></button>' +
        // 24-oct-2026 (dueño: «bloquea el precio libre para empleados, solamente en servicio»): el empleado solo escribe el
        // precio en las líneas de Servicio; en artículos del catálogo la casilla es de solo lectura. El administrador, libre.
        '<div class="l2"><label><span>Precio</span><input class="pin" inputmode="decimal" autocomplete="off" value="' + num2(it.precio) + '" aria-label="Precio"' + ' onfocus="this.select()" oninput="bcFmtDinero(this)" onchange="_rpPrecio(' + i + ',this.value)"' + (precioLibre(it) ? '' : precioTope(it)) + '></label>' +
        '<label class="ldc"><span>Desc.</span><span class="dcw"><input class="dc" inputmode="decimal" autocomplete="off" value="' + (Number(it.descPct) || 0) + '" aria-label="Descuento en por ciento" onfocus="this.select()" onchange="_rpDescPct(' + i + ',this.value)"><i>%</i></span></label>' +
        '<div class="lq"><span>Cant.</span>' + cant + '</div></div>' +
        filaImeis(it, i) + filaStock(it) + '</div>';
    })) + '</div>' + sugerenciaDelivery(); verQuita();
    actualizarRapidos();
  }

  // 2-nov-2026 (dueño): en artículos del catálogo el empleado sube el precio libre y lo baja hasta el mínimo (lo controla _rpPrecio).
  function precioTope(it) {
    var m = 0; try { m = typeof _rpPrecioMin === 'function' ? _rpPrecioMin(it) : 0; } catch (e) {}
    return m > 0 ? ' title="Mínimo ' + esc(money(m)) + '"' : '';
  }
  function precioLibre(it) { try { if (typeof isAdminUser === 'function' && isAdminUser()) return true; } catch (e) {} return !!(it && (it.servicio || esRapido(it))); }
  // ---------- Delivery (dueño 30-oct-2026) ----------
  // Artículo 1161 de Info Plus «ENVIO - MENSAJERIA». Precio según el tipo de cliente (Cliente final 100, Por mayor 50,
  // según Info Plus); cualquiera puede escribir otro precio en su línea. Si el cliente es Por mayor y hay artículos sin
  // delivery, sale el botón «+ Delivery RD$ 50» debajo de los artículos.
  var COD_DELIV = '1161';
  function esDelivery(it) { return !!it && String(it.cod) === COD_DELIV; }
  // Accesos rápidos (31-oct-2026): mismas reglas que el delivery (precio libre, sin existencia, sin duplicar).
  var RAPIDOS = {
    '1161': { desc: 'DELIVERY', nom: 'Delivery', def: { 1: 100, 2: 50, 3: 200 } },
    '1187': { desc: 'ACTIVACIÓN CHIP', nom: 'Activación', def: { 1: 100, 2: 100 } },
    '1186': { desc: 'RECARGA', nom: 'Recarga', def: { 1: 25, 2: 25 }, monto: true }
  };
  function esRapido(it) { return !!it && Object.prototype.hasOwnProperty.call(RAPIDOS, String(it.cod)); }
  function agregarRapido(cod) {
    if (cod === COD_DELIV) return agregarDelivery();
    var r = RAPIDOS[cod]; if (!r) return;
    try { if (!st()) _rpInit(); } catch (e) {}
    var s = st(); if (!s) return;
    for (var k = 0; k < s.items.length; k++) if (String(s.items[k].cod) === cod) { try { toast('Ya tiene ' + r.nom.toLowerCase()); } catch (e) {} enfocarPrecio(k); return; }
    var nv = r.def; try { var a = _findInfoplusArt(cod); if (a && a.niveles) nv = a.niveles; } catch (e) {}
    var it = { cod: cod, desc: r.desc, niveles: nv, precio: 0, cant: 1 };
    try { it.precio = _rpNivelPrecio(it); } catch (e) { it.precio = Number(nv['1']) || 0; }
    s.items.push(it);
    try { _rpMarcarCambio(); } catch (e) {}
    try { _rpRenderCart(); _rpRenderResumen(); } catch (e) {}
    enfocarPrecio(s.items.length - 1, !r.monto); // en la recarga el cursor va al monto
  }
  window.bcAgregarRapido = agregarRapido;
  window.bcPrefPrecioLibre = function (it) { return !!(it && (esRapido(it) || esDelivery(it))); };
  // ---- Smart (dueño 31-oct-2026: «que sea smart») ----
  // · Cada botón dice el precio que va a poner según el cliente (Delivery RD$ 50 si es por mayor).
  // · Si ya está en la prefactura queda marcado con ✓ y otro toque lo quita (un solo botón para poner y quitar).
  // · Sugerido (punto naranja): Delivery con cliente por mayor; Activación si hay un chip o Turbo SIM en la lista;
  //   Servicio si se escribió una falla y todavía no hay servicio.
  function precioRapido(cod) {
    var r = RAPIDOS[cod]; if (!r) return 0; var nv = r.def;
    try { var a = _findInfoplusArt(cod); if (a && a.niveles) nv = a.niveles; } catch (e) {}
    try { return _rpNivelPrecio({ niveles: nv, precio: 0 }); } catch (e) { return Number(nv['1']) || 0; }
  }
  function idxCod(cod) { var s = st(); if (!s) return -1; for (var i = 0; i < s.items.length; i++) if (String(s.items[i].cod) === cod && !s.items[i].servicio) return i; return -1; }
  function tocarRapido(cod) {
    if (guardando()) { toast('Guardando…'); return; }
    var k = idxCod(cod);
    if (k >= 0) { window.bcpfQuitar(k); return; }   // con su «Deshacer», como la basurita
    agregarRapido(cod);
  }
  function sugerido(cod) {
    var s = st(); if (!s || !s.items.length) return cod === 'srv' && !!val('o_falla') && !(s && s.items.some(function (x) { return x.servicio; }));
    if (cod === '1161') return idxCod('1161') < 0 && String(s.nivel || 1) === '2' && !s.sinDelivery;
    if (cod === '1187') return idxCod('1187') < 0 && s.items.some(function (x) { return !esRapido(x) && /\b(SIM|CHIP|E-SIM|ESIM)\b/i.test(String(x.desc || '')); });
    if (cod === 'srv') return !!val('o_falla') && !s.items.some(function (x) { return x.servicio; });
    return false;
  }
  function actualizarRapidos() {
    Array.prototype.forEach.call(doc.querySelectorAll('#v-recepcion .bcpf-rap'), function (b) {
      var cod = b.getAttribute('data-rap'), puesto = cod === 'srv' ? false : idxCod(cod) >= 0, sug = !puesto && sugerido(cod);
      var rp = b.querySelector('.rp');
      if (rp) rp.textContent = cod === 'srv' ? 'Precio libre' : (puesto ? '✓ Agregado' : plata(precioRapido(cod)));
      b.classList.toggle('puesto', puesto); b.classList.toggle('sug', !!sug);
      b.setAttribute('aria-pressed', String(puesto));
      b.title = puesto ? 'Tocar para quitar' : (sug ? 'Sugerido' : '');
    });
  }
  window.bcActualizarRapidos = actualizarRapidos;
  function idxDelivery() { var s = st(); if (!s) return -1; for (var i = 0; i < s.items.length; i++) if (esDelivery(s.items[i])) return i; return -1; }
  function nivelesDelivery() { try { var a = _findInfoplusArt(COD_DELIV); if (a && a.niveles) return a.niveles; } catch (e) {} return { 1: 100, 2: 50, 3: 200 }; }
  function precioDelivery() { var it = { niveles: nivelesDelivery(), precio: 0 }; try { return _rpNivelPrecio(it); } catch (e) { return Number(it.niveles['1']) || 0; } }
  function agregarDelivery() {
    try { if (!st()) _rpInit(); } catch (e) {}
    var s = st(); if (!s) return;
    var k = idxDelivery();
    if (k >= 0) { try { toast('Ya tiene delivery'); } catch (e) {} enfocarPrecio(k); return; }
    var it = { cod: COD_DELIV, desc: 'DELIVERY', niveles: nivelesDelivery(), precio: 0, cant: 1 };
    try { it.precio = _rpNivelPrecio(it); } catch (e) { it.precio = Number(it.niveles['1']) || 0; }
    s.items.push(it); s.sinDelivery = false;
    try { _rpMarcarCambio(); } catch (e) {}
    try { _rpRenderCart(); _rpRenderResumen(); } catch (e) {}
    enfocarPrecio(s.items.length - 1, true);
  }
  function enfocarPrecio(i, soloMarcar) {
    setTimeout(function () { var f = doc.querySelectorAll('#rxArticulos .bcpf-it')[i]; if (!f) return; f.classList.add('bcpf-nuevo'); setTimeout(function () { f.classList.remove('bcpf-nuevo'); }, 1200); if (!soloMarcar) { var inp = f.querySelector('.pin'); if (inp) inp.focus(); } }, 40);
  }
  window.bcAgregarDelivery = agregarDelivery;
  function sugerenciaDelivery() {
    if (doc.querySelector('#v-recepcion .bcpf-rap')) return ''; // con la fila de accesos, la sugerencia va en el botón Delivery
    var s = st(); if (!s || !s.items.length || idxDelivery() >= 0 || s.sinDelivery) return '';
    if (String(s.nivel || 1) !== '2') return '';
    // 30-oct-2026 (dueño: «simplificar, no ser tan descriptivo»): un solo botón, sin pregunta.
    return '<button type="button" class="bcpf-deliv-sug" onclick="bcAgregarDelivery()" aria-label="Agregar delivery"><i class="ti ti-truck-delivery" aria-hidden="true"></i> + Delivery <b>' + plata(precioDelivery()) + '</b></button>';
  }
  // Clic en el nombre del artículo: sus precios por nivel (Cliente final · Por mayor · Extremo); tocar uno lo usa.
  // Aquí también se cambia la descripción (antes el nombre era un campo de texto).
  var NIV = [['1', 'Cliente final'], ['2', 'Por mayor'], ['3', 'Extremo']];
  function cerrarPop() { var p = doc.querySelector('#v-recepcion .bcpf-pop'); if (p) p.remove(); }
  function abrirPop(i, btn) {
    cerrarPop();
    var s = st(); var it = s && s.items[i]; if (!it) return;
    var nv = it.niveles || {}, act = String((s && s.nivel) || 1);
    // 24-oct-2026 (dueño: «un cliente final puede ponerse precio al por mayor o extremo» y «se puede modificar la
    // descripción»): solo el administrador elige otro nivel o cambia la descripción. El empleado ve los precios de los
    // demás niveles solo como referencia, y únicamente puede «usar» el del nivel elegido en la cabecera.
    var admin = false; try { admin = typeof isAdminUser === 'function' && !!isAdminUser(); } catch (e) {}
    var filas = NIV.map(function (n) {
      var v = Number(nv[n[0]]) || 0, puede = admin || n[0] === act;
      return '<tr' + (n[0] === act ? ' class="act"' : '') + '><td>' + n[1] + '</td><td>' + (v > 0 ? (puede ? '<button type="button" data-usar="' + v + '" aria-label="Usar ' + plata(v) + '">' + plata(v) + '</button>' : '<span class="ppro">' + plata(v) + '</span>') : '—') + '</td></tr>';
    }).join('');
    var pop = el('div', 'bcpf-pop', '<div class="pph"><b>' + esc(it.desc) + '</b><span>' + esc(it.cod) + '</span></div>' +
      (it.niveles ? '<table><tbody>' + filas + '</tbody></table><p class="ppx">' + (admin ? 'Toque un precio para usarlo en esta línea.' : 'Solo se puede usar el precio del nivel elegido arriba.') + '</p>' : '') +
      (admin ? '<label class="ppd"><span>Descripción</span><input value="' + esc(it.desc) + '" autocomplete="off"></label>' : ''));
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Precios de ' + it.desc);
    btn.parentElement.appendChild(pop);
    pop.addEventListener('click', function (e) {
      var u = e.target.closest('[data-usar]'); if (!u) return;
      cerrarPop(); try { _rpPrecio(i, u.getAttribute('data-usar')); } catch (er) {}
    });
    var inp = q('.ppd input', pop);
    if (inp) {
      inp.addEventListener('change', function () { try { _rpDesc(i, inp.value); } catch (er) {} pintarCarrito(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    }
  }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#v-recepcion .dnb');
    if (b) { var abierta = b.parentElement.querySelector('.bcpf-pop'); if (abierta) cerrarPop(); else abrirPop(Number(b.getAttribute('data-ver')), b); return; }
    if (!(e.target.closest && e.target.closest('.bcpf-pop'))) cerrarPop();
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarPop(); });

  // ── Cabecera, cliente, totales y barra ──
  function iniciales(n) { var p = String(n || '').trim().split(/\s+/).filter(Boolean); return ((p[0] || '')[0] || '').toUpperCase() + ((p[1] || '')[0] || '').toUpperCase(); }
  var tDoc = 0;
  function escribiendo() { var a = doc.activeElement; return !!(a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && doc.documentElement.classList.contains('bc-pcr')); }
  function pintarDocLuego() { clearTimeout(tDoc); tDoc = setTimeout(function () { tDoc = 0; try { pintarDoc(); } catch (e) {} }, 120); }
  function pintarDocYa() { if (tDoc) { clearTimeout(tDoc); tDoc = 0; } pintarDoc(); }
  // Pendiente → se pinta antes de cualquier toque o tecla especial (Guardar, imprimir, Enter, Tab…)
  doc.addEventListener('pointerdown', function () { if (tDoc) pintarDocYa(); }, true);
  doc.addEventListener('keydown', function (e) { if (tDoc && e.key && e.key.length > 1) pintarDocYa(); }, true);
  window.addEventListener('beforeprint', function () { if (tDoc) pintarDocYa(); });
  function pintarDoc() {
    var s = st(); if (!R.num) return;
    // El aviso «usuario no enlazado» lo crea _rpInit junto al vendedor: va debajo, a todo el ancho
    var av = doc.getElementById('rxVendAviso'); if (av && R.qrow && av.parentElement !== R.qrow) { av.classList.add('bcpf-vaviso'); R.qrow.appendChild(av); }
    avisoNivel(s);
    var items = (s && s.items) || [];
    var tt = tot(items), total = tt.total;
    var unidades = items.reduce(function (a, it) { return a + Number(it.cant); }, 0);
    // Nº y estado
    R.num.textContent = (s && s.codprefactura) ? String(s.codprefactura) : 'Nueva';
    R.num.classList.toggle('nueva', !(s && s.codprefactura));
    // Estado corto (dueño: «quitar "pendiente de crear", solo "crear", y ponlo smart»): punto de color + una palabra
    var est = (s && s.estado) || 'pendiente';
    var EST = { pendiente: ['crear', 'Crear'], cambios: ['cambios', 'Cambios sin enviar'], sincronizada: ['ok', 'En Info Plus'], actualizando: ['act', 'Actualizando…'], error: ['err', 'Error'], error_historial: ['err', 'Sin guardar en el taller'], facturada: ['fact', 'Facturada'] };
    var e2 = EST[est] || EST.pendiente;
    R.est.innerHTML = '<span class="bcpf-est ' + e2[0] + '"><i aria-hidden="true"></i>' + e2[1] + '</span>';
    // Cliente
    var info = s && s.codcliente && String(s.codcliente) !== '1';
    var nombre = (typeof _rpNombreInfoplus === 'function' && (val('c_nombre') || info)) ? _rpNombreInfoplus(val('c_nombre')) : 'CONTADO: 1';
    R.pnom.textContent = nombre;
    // Como STUDIO: código y documento en una línea; teléfono y dirección (de Info Plus) en otra
    var ip = info ? ((cache && cache.infoplusClientes) || []).find(function (c) { return String(c.codcliente) === String(s.codcliente); }) || {} : {};
    var l1 = [info ? 'Cód. ' + s.codcliente : '', (val('c_cedula') || ip.cedula) ? 'Céd. ' + (val('c_cedula') || ip.cedula) : ((val('c_rnc') || ip.rnc) ? 'RNC ' + (val('c_rnc') || ip.rnc) : '')].filter(Boolean).join(' · ');
    var l2 = [val('c_whatsapp') || ip.telefono, ip.direccion].filter(Boolean).join(' · ');
    R.pdet.innerHTML = esc(l1) + (l2 ? '<span class="pdet2">' + esc(l2) + '</span>' : '');
    var ini = (val('c_nombre') || info) ? iniciales(nombre) : '';
    R.pav.innerHTML = ini ? esc(ini) : '<i class="ti ti-user"></i>';
    // Datos adicionales (resumen en una línea)
    var sel = function (id) { var e = doc.getElementById(id); return e && e.selectedIndex >= 0 ? (e.options[e.selectedIndex].textContent || '').trim() : ''; };
    var tec = sel('rxTecnico').replace(/^[—–-]\s*|\s*[—–-]$/g, ''); if (/^sin asignar$/i.test(tec)) tec = 'Sin técnico';
    var equipo = [val('e_marca'), val('e_modelo')].filter(Boolean).join(' ');
    var falla = val('o_falla');
    // Si se empezó a llenar el equipo, la orden pide nombre, WhatsApp y modelo: se marcan y se dice qué falta
    var conEq = !!(val('e_marca') || val('e_modelo') || val('e_imei'));
    ['c_nombre', 'c_whatsapp', 'e_modelo'].forEach(function (id) { var e = doc.getElementById(id), d = e && (e.closest('.bcpf-campos > div') || e.parentElement), l = d && d.querySelector('label'); if (l) l.classList.toggle('bcpf-req', conEq); });
    var faltan = conEq ? [!val('c_nombre') && 'nombre', !val('c_whatsapp') && 'WhatsApp', !val('e_modelo') && 'modelo'].filter(Boolean) : [];
    if (R.res) {
      R.res.classList.toggle('falta', faltan.length > 0);
      R.res.textContent = faltan.length ? 'Para la orden falta: ' + faltan.join(', ') : (equipo || falla ? [equipo, falla, tec !== 'Sin técnico' ? tec : ''].filter(Boolean).join(' · ') : '');
    }
    // Se abre solo si ya trae equipo o falla (por ejemplo, al crear la prefactura desde una orden)
    if (R.mas && !R.mas.dataset.tocado && (equipo || falla || val('e_imei'))) R.mas.open = true;
    if (R.com && !R.com.dataset.abierto && val('o_observaciones')) { R.com.open = true; R.com.dataset.abierto = '1'; }
    // Totales
    R.cnt.textContent = items.length ? items.length + (items.length === 1 ? ' artículo' : ' artículos') + ' · ' + unidades + (unidades === 1 ? ' unidad' : ' unidades') : '';
    R.tArt.textContent = String(unidades);
    R.tSub.textContent = plata(tt.subtotal); R.tTot.textContent = plata(total); R.bn.textContent = plata(total);
    var dl = tt.descLineas != null ? tt.descLineas : tt.descuento, dm = tt.descMonto || 0;
    R.tDesF.hidden = !(dl > 0); R.tDes.textContent = '− ' + plata(dl);
    var facturada = s && s.estado === 'facturada';
    if (R.tDm && doc.activeElement !== R.tDm) R.tDm.value = dm > 0 ? num2(dm) : '';
    if (R.tDmF) R.tDmF.hidden = !!facturada && !(dm > 0);
    R.tInfo.innerHTML = facturada ? '<div class="t-fac">Esta prefactura ya fue convertida en factura y no puede modificarse.</div>'
      : (s && s.codprefactura ? 'Prefactura Nº <b>' + esc(s.codprefactura) + '</b> en Info Plus' +
        // 22-oct-2026 (dueño): Info Plus no toma cambios de descuento ni de comentario en una prefactura ya enviada.
        '<div class="t-aviso"><i class="ti ti-alert-triangle" aria-hidden="true"></i> Esta prefactura no se modificará en Info Plus. Los cambios quedan solo en este sistema.</div>'
        : 'No cobra ni descuenta inventario: se factura en Info Plus.');
    var bgi = R.bar.querySelector('.bgi'), bgt = bgi.querySelector('span:not(.bcm-b)'); bgi.hidden = false; if (bgt) bgt.textContent = facturada ? 'Imprimir' : 'Guardar'; bgi.title = facturada ? 'Imprimir' : 'Guardar e imprimir'; bgi.setAttribute('aria-label', bgi.title);
    R.bar.querySelector('.bg').hidden = !!facturada;
    // 23-oct-2026 (dueño: «cuando pongo descuento el botón de guardar e imprimir desaparece»): al cambiar precio,
    // cantidad o descuento se redibuja el carrito y el campo con el foco desaparece sin avisar (el navegador no manda
    // focusout), así que la barra se quedaba escondida. Después de cada pintado se vuelve a mirar quién tiene el foco.
    if (R.bar.classList.contains('bcpf-oculta')) { var af = doc.activeElement; if (!af || !doc.getElementById('v-recepcion').contains(af) || !af.matches('input,textarea,select')) R.bar.classList.remove('bcpf-oculta'); }
    R.bar.querySelector('.bfin').hidden = !facturada;
    var bcan = R.bar.querySelector('.bcan'), hayA = hayAlgo(s); if (R.desh && (hayA || facturada)) quitarDesh();
    bcan.hidden = !!facturada || !(hayA || R.desh); bcan.textContent = R.desh ? 'Deshacer' : (window.bcMov && window.bcMov.preguntando && window.bcMov.preguntando() ? '¿Cancelar?' : 'Cancelar');
    R.bar.classList.toggle('con-desh', !!R.desh); R.bar.querySelector('.bl').textContent = R.desh ? (R.desh.s && R.desh.s.codprefactura ? 'Prefactura ' + R.desh.s.codprefactura + ' sigue en Info Plus' : 'Prefactura cancelada') : 'Total';
    pintarFacturar(s, items, facturada, conEq || !!val('c_nombre') || !!val('c_whatsapp') || !!val('o_observaciones') || !!falla);
  }

  // 23-dic-2026 (dueño: seguir la sincronización con Facturar y ponerlo smart): el paso que sigue a guardar es cobrar.
  // Sale solo con el permiso de facturar y en Navarrete (7), la única tienda que factura desde el sistema por ahora.
  // Recién guardada: «Facturar 122390» en vez de Guardar, hasta que se empieza otra. Con una guardada abierta: junto a Guardar.
  function pintarFacturar(s, items, facturada, escrito) {
    var b = R.bar.querySelector('.bfac'), puede = false; if (!b) return;
    try { puede = typeof window.puedeCajaFactura === 'function' && window.puedeCajaFactura() && typeof window.abrirCajaFactura === 'function'; } catch (e) {}
    var abierta = !!(s && s.codprefactura && s.estado === 'sincronizada' && String(val('rxAlmacen')) === '7');
    if (items.length || escrito || (s && s.codprefactura)) R.porFacturar = '';
    var num = !puede || facturada ? '' : abierta ? String(s.codprefactura) : (R.porFacturar || '');
    b.hidden = !num; b.dataset.num = num; b.classList.toggle('junto', abierta);
    b.lastChild.textContent = 'Facturar' + (num && !abierta ? ' ' + num : '');
    b.setAttribute('aria-label', 'Facturar la prefactura ' + num);
    if (num && !abierta) R.bar.querySelector('.bgi').hidden = R.bar.querySelector('.bg').hidden = true;
  }
  doc.addEventListener('caja:facturada', function (e) {
    var n = String((e && e.detail && e.detail.codprefactura) || ''), s = st(); if (!n) return;
    try { (cache.recepcionPrefacturas || []).forEach(function (p) { if (String(p.codprefactura) === n) p.estado = 'facturada'; }); } catch (er) {}
    if (R.porFacturar === n) R.porFacturar = '';
    if (s && String(s.codprefactura || '') === n) { s.estado = 'facturada'; try { _rpRenderResumen(); } catch (er) {} }
    if (R.num) pintarCarrito(), pintarDoc();
  });

  // «Cancelar» (dueño, 31-dic-2026: «ponlo smart»): limpia de una vez y el mismo botón dice «Deshacer» unos segundos, hasta que se empiece
  // otra. Solo limpia aquí: la que ya está en Info Plus no se anula.
  // Mientras se guarda no se puede.
  function hayAlgo(s) { return !!((s && ((s.items && s.items.length) || s.codprefactura || s.ordenId || String(s.codcliente || '1') !== '1')) || ['c_nombre', 'c_whatsapp', 'c_cedula', 'c_rnc', 'e_marca', 'e_modelo', 'e_imei', 'o_falla', 'o_observaciones'].some(val)); }
  function guardando() { try { return !!R.va || !!_rpGuardando; } catch (e) { return !!R.va; } }
  function verGuardando() { verQuita(); var b = R.bar && R.bar.querySelector('.bcan'); if (b) b.disabled = guardando(); }
  // Lo que se guarda de una prefactura, para saber si cambió algo desde que se abrió.
  function firma(s) { return JSON.stringify([s.codprefactura, s.codcliente, s.descMonto || 0, (s.items || []).map(function (i) { return [i.cod, i.desc, i.precio, i.cant, i.descPct || 0, i.imeis || []]; }), ['c_nombre', 'c_whatsapp', 'c_cedula', 'c_rnc', 'e_marca', 'e_modelo', 'e_imei', 'o_falla', 'o_observaciones', 'rxNivel', 'rxAlmacen', 'rxVendedor', 'rxTecnico'].map(val)]); }
  function soloImprimir(s) { return !!(s && s.codprefactura && (s.estado === 'facturada' || (s.estado === 'sincronizada' && s.firma && s.firma === firma(s)))); }
  async function guardarYa(imprimir) { R.va = (R.va || 0) + 1; verGuardando(); try { await _rpGuardar(imprimir); } catch (e) {} finally { R.va--; verGuardando(); } }
  doc.addEventListener('prefactura:guardar', function () { verGuardando(); setTimeout(verGuardando, 0); });
  function cancelar() {
    var s = st(); if (guardando()) return;
    if (R.desh && Date.now() - R.vDesh < 500) return;   // el segundo clic de un doble clic
    if (R.desh) { var v = R.desh; quitarDesh(); if (!hayAlgo(s)) reponer(v); return; }
    if (!hayAlgo(s)) return;
    if (window.bcMov && window.bcMov.recien && window.bcMov.recien(R.bar.querySelector('.bcan'))) return;   // venía de cerrar la ventana de artículos
    var d = foto(s), alm = val('rxAlmacen'), ven = val('rxVendedor'); enBlanco(); if (!(s && s.codprefactura)) mismaTienda(alm, ven); R.porFacturar = ''; R.desh = d; R.vDesh = Date.now();
    clearTimeout(R.tDesh); R.tDesh = setTimeout(function () { if (R.desh === d) { R.desh = null; pintarDoc(); } }, window.__bcpfDeshacer || 10000); pintarDoc();
  }
  function quitarDesh() { R.desh = null; clearTimeout(R.tDesh); }
  // Todo lo escrito, solo en memoria y por unos segundos.
  function foto(s) {
    var campos = [].map.call(doc.querySelectorAll('#v-recepcion input[id], #v-recepcion textarea[id], #v-recepcion select[id]'), function (e) { return e.type === 'file' ? null : [e.id, e.value, !!e.checked]; }).filter(Boolean);
    var chip = doc.getElementById('rxClienteChip'), alm = doc.getElementById('rxAlmacen'), patron = ''; try { patron = getPatternSequence() || ''; } catch (e) {}
    return { s: s, campos: campos, chip: chip && chip.innerHTML, tocado: alm && alm.dataset.tocado, patron: patron, mas: R.mas && R.mas.open, com: R.com && R.com.open, leyendo: s && (s.nivelLee || s.nivelFalta) };
  }
  function reponer(d) {
    d.campos.forEach(function (c) {
      var e = doc.getElementById(c[0]); if (!e) return;
      if (c[0] === 'rxVendedor') { _rpPonerVendedor(c[1]); return; }
      if (e.type === 'checkbox' || e.type === 'radio') e.checked = c[2];
      else if (e.tagName !== 'SELECT' || [].some.call(e.options, function (o) { return o.value === c[1]; })) e.value = c[1];
    });
    var chip = doc.getElementById('rxClienteChip'), alm = doc.getElementById('rxAlmacen'); if (chip && d.chip != null) chip.innerHTML = d.chip; if (alm && d.tocado) alm.dataset.tocado = d.tocado;
    try { toggleRncRecepcion(); togglePatternPanel(); if (d.patron) setPatternSequence(d.patron); } catch (e) {}
    _rpState = d.s; if (R.mas) R.mas.open = !!d.mas; if (R.com) R.com.open = !!d.com;
    try { _rpRenderCart(); _rpRenderResumen(); } catch (e) {}
    if (d.s && d.leyendo && String(d.leyendo) === String(d.s.codcliente)) leerNivel(d.leyendo, 'nuevo');   // se canceló mientras se leía su precio
    pintarCarrito(); pintarDoc();
  }

  // «Nueva» / F10: empieza otra prefactura (pregunta si hay algo escrito)
  async function nueva() {
    var s = st();
    var hay = (s && s.items && s.items.length) || ['c_nombre', 'c_whatsapp', 'e_marca', 'e_modelo', 'e_imei', 'o_falla', 'o_observaciones'].some(val);
    if (hay && !(s && s.codprefactura && s.estado === 'sincronizada')) {
      var ok = true; try { ok = await confirmar('¿Empezar una prefactura nueva?\n\nSe borra lo que no se ha guardado.'); } catch (e) { ok = confirm('¿Empezar una prefactura nueva?'); }
      if (!ok) return;
    }
    enBlanco();
  }
  function enBlanco() {
    try { limpiarRecepcion(); } catch (e) {}
    try { _rpInit(); } catch (e) {}
    if (R.mas) { R.mas.open = false; delete R.mas.dataset.tocado; }
    if (R.com) { R.com.open = false; delete R.com.dataset.abierto; }
    pintarCarrito(); pintarDoc();
    var sc = doc.querySelector('#v-recepcion .bcpf-doc'); if (sc) sc.scrollIntoView({ block: 'start' });
  }

  window.bcPrefacturaNueva = nueva; // la usan los botones «Nueva prefactura» de Inicio y Atención

  // 21-oct-2026 (dueño, «Limpiar sola»): al guardar una prefactura SOLO de artículos, la pantalla queda lista para la siguiente.
  // Se conservan el almacén y el vendedor; «Facturar a» vuelve a CONTADO (1). La guardada se vuelve a ver con la lupa.
  // Con equipo no se toca: guardarRecepcion ya limpia y lleva a Órdenes.
  function mismaTienda(alm, ven) {
    [['rxAlmacen', alm], ['rxVendedor', ven]].forEach(function (p) {
      var el = doc.getElementById(p[0]); if (!el || !p[1] || el.value === p[1]) return;
      if (![].some.call(el.options || [], function (o) { return o.value === p[1]; })) return;
      el.value = p[1]; el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  function limpiarTrasGuardar(num, eraUpdate) {
    var alm = val('rxAlmacen'), ven = val('rxVendedor');
    try { limpiarRecepcion(); } catch (e) {}
    try { _rpInit(); } catch (e) {}
    mismaTienda(alm, ven);
    if (R.mas) { R.mas.open = false; delete R.mas.dataset.tocado; }
    if (R.com) { R.com.open = false; delete R.com.dataset.abierto; }
    R.porFacturar = String(alm) === '7' ? String(num) : '';
    pintarCarrito(); pintarDoc();
    var sc = doc.querySelector('#v-recepcion .bcpf-doc'); if (sc) sc.scrollIntoView({ block: 'start' });
    try { toast('✅ Prefactura Nº ' + num + ' ' + (eraUpdate ? 'actualizada' : 'creada') + ' en Info Plus. Lista para la siguiente.'); } catch (e) {}
  }

  // Tipo de cliente según el precio: Por mayor o Extremo → tienda; Cliente final → final
  function tipoDesdeNivel() {
    var n = doc.getElementById('rxNivel'), t = doc.getElementById('c_tipo'); if (!n || !t) return;
    var tipo = Number(n.value) >= 2 ? 'tienda' : 'final';
    if (t.value !== tipo) { t.value = tipo; try { toggleRncRecepcion(); } catch (e) {} }
  }
  // Dueño (19-oct-2026): «en Info Plus el cliente con código viene asignado el código de al por mayor».
  // 24-dic-2026 (dueño): el cliente ya trae su nivel (final, por mayor o extremo). Se pone «Por mayor» mientras se lee y se corrige al
  // llegar; guardar espera esa lectura (_rpComprobando). Con el de contado (1), «Cliente final». Se puede cambiar a mano después.
  // 26-dic-2026 (dueño: «La B es mejor pero prepara una técnica para que sí se tenga que leer»): sin leerlo no se guarda ni se imprime.
  // El sistema lo vuelve a leer solo (5, 10, 20 y luego cada 30 s) y al tocar Guardar. Escogerlo a mano, solo un administrador.
  // s.nivelLee = código que se está leyendo; s.nivelFalta = código que no se pudo leer.
  var tNivel = 0;
  function nivelAdmin() { try { return !!isAdminUser(); } catch (e) { return false; } }
  function nivelFalta(s) { return !!(s && s.nivelFalta && String(s.nivelFalta) === String(s.codcliente)); }
  function avisoNivel(s) {
    var n = doc.getElementById('rxNivel'), a = q('#v-recepcion .bcpf-nivfalta'), hay = nivelFalta(s), adm = nivelAdmin();
    if (n) { var tranca = !adm && !!s && (hay || (!!s.nivelLee && String(s.nivelLee) === String(s.codcliente))); if (tranca) { n.disabled = true; n.setAttribute('data-nivlee', '1'); } else if (n.hasAttribute('data-nivlee')) { n.disabled = false; n.removeAttribute('data-nivlee'); } }
    if (!hay) { if (a) a.remove(); return; }
    if (!a && R.qrow) {
      a = el('div', 'bcpf-nivfalta', '<b></b><button type="button" data-otra>Reintentar</button>' + (adm ? NIV.map(function (n) { return '<button type="button" data-nv="' + n[0] + '">' + n[1] + '</button>'; }).join('') : ''));
      a.setAttribute('role', 'status');
      a.addEventListener('click', function (e) {
        var b = e.target.closest('button'), s2 = st(), n2 = doc.getElementById('rxNivel'); if (!b || !s2 || !n2 || !s2.nivelFalta) return;
        if (b.hasAttribute('data-otra')) { leerNivel(s2.nivelFalta, 0); return; }
        if (!nivelAdmin()) return;
        clearTimeout(tNivel); s2.nivelFalta = null; n2.value = b.getAttribute('data-nv'); _rpNivelCambio(); tipoDesdeNivel(); pintarDoc();
      });
      R.qrow.appendChild(a);
    }
    if (a) { var t = s.nivelLee ? 'Leyendo el precio del cliente…' : s.nivelSin ? (adm ? 'Este cliente no tiene precio en Info Plus. Escójalo' : 'Este cliente no tiene precio en Info Plus. Avise al administrador') : 'No se leyó el precio del cliente', b = q('b', a); if (b.textContent !== t) b.textContent = t; q('[data-otra]', a).disabled = !!s.nivelLee; }
  }
  function leerNivel(cod, vez) {
    clearTimeout(tNivel); cod = String(cod);
    var s = st(), n = doc.getElementById('rxNivel'); if (!s || !n || (s.nivelLee === cod && vez !== 'nuevo')) return;
    var turno = s.nivelTurno = (s.nivelTurno || 0) + 1; s.nivelLee = cod;
    var corte, p = Promise.race([supabaseClient.functions.invoke('infoplus-clientes', { body: { nivel_de: cod } }), new Promise(function (_r, no) { corte = setTimeout(no, 12000); })]).then(function (r) { return r && r.data ? (r.data.ok ? Number(r.data.nivel) || 0 : r.data.sin_nivel ? -1 : 0) : 0; }, function () { return 0; }).then(function (k) {
      clearTimeout(corte); n = doc.getElementById('rxNivel') || n; _rpComprobando.delete(p);
      if (s.nivelTurno !== turno) return;
      s.nivelLee = null;
      if (st() !== s || String(s.codcliente) !== cod) return;   // ya es otra prefactura u otro cliente
      if (nivelAdmin() && !s.nivelFalta && n.value !== '2') { pintarDoc(); return; }   // un administrador lo escogió a mano
      if (!(k > 0)) {
        var i = typeof vez === 'number' ? vez : 0;
        if (!s.nivelFalta) toast('No se leyó el precio del cliente.', 'error');
        s.nivelFalta = cod; s.nivelSin = k < 0; pintarDoc();
        if (s.nivelSin) return;   // Info Plus contestó: repetir no lo cambia. Queda «Reintentar» por si lo corrigen en la ficha.
        tNivel = setTimeout(function otra() {
          if (st() !== s || !nivelFalta(s) || s.nivelFalta !== cod) return;
          if (doc.hidden || !q('#v-recepcion') || !q('#v-recepcion').offsetParent) { tNivel = setTimeout(otra, 5000); return; }   // solo con la pantalla a la vista
          leerNivel(cod, i + 1);
        }, [5000, 10000, 20000][i] || 30000);
        return;
      }
      s.nivelFalta = null;
      if (String(s.nivel) !== String(k) || n.value !== String(k)) { n.value = String(k); _rpNivelCambio(); }
      tipoDesdeNivel(); pintarDoc();
    });
    _rpComprobando.add(p); pintarDoc();
  }
  // Antes de guardar: espera la lectura, o la intenta otra vez. Si el precio cambió, no guarda: se revisa el total nuevo.
  async function nivelListo() {
    var s = st(), antes = s && s.nivel;
    if (nivelFalta(s) && !s.nivelLee) leerNivel(s.nivelFalta, 0);
    while (_rpComprobando.size) { toast('Comprobando…'); await Promise.all(Array.from(_rpComprobando)); }
    if (st() !== s) return false;
    if (nivelFalta(s)) { pintarDoc(); toast(s.nivelSin ? 'Cliente sin precio. No se guardó.' : 'No se leyó el precio. No se guardó.', 'error'); var a = q('#v-recepcion .bcpf-nivfalta'); if (a) a.scrollIntoView({ block: 'center' }); return false; }
    if (s && s.nivel !== antes) { toast('Cambió el precio. Revise y guarde.', 'error'); return false; }
    return true;
  }
  doc.addEventListener('change', function (e) { var s = st(); if (e.target && e.target.id === 'rxNivel' && s && s.nivelFalta && nivelAdmin()) { clearTimeout(tNivel); s.nivelFalta = null; pintarDoc(); } });
  function nivelDesdeCliente(cod) {
    var n = doc.getElementById('rxNivel'), s = st(); if (!n || !s) return;
    clearTimeout(tNivel); s.nivelFalta = null; s.nivelSin = false; s.nivelLee = null; s.nivelTurno = (s.nivelTurno || 0) + 1;
    var nv = String(cod) === '1' ? '1' : '2';
    if (n.value !== nv) { n.value = nv; try { _rpNivelCambio(); } catch (e) {} }
    tipoDesdeNivel();
    if (nv === '2') leerNivel(cod, 'nuevo'); else pintarDoc();
  }

  // Envolver las funciones que pintan para que el documento se actualice solo
  function enganchar() {
    if (typeof window._rpStockItem === 'function' && !window._rpStockItem._bcdl) {
      var origS = window._rpStockItem;
      var envS = function (it) { if (esRapido(it)) return null; return origS.apply(this, arguments); }; // el envío no lleva existencia
      envS._bcdl = true; window._rpStockItem = envS;
    }
    if (typeof window._rpDescInfoplus === 'function' && !window._rpDescInfoplus._bcdl) {
      var origD = window._rpDescInfoplus; // la línea del delivery va limpia a Info Plus (sin equipo, IMEI ni falla pegados)
      var envD = function (it) { if (esRapido(it)) return String(it.desc || RAPIDOS[String(it.cod)].desc).trim().slice(0, 100); return origD.apply(this, arguments); };
      envD._bcdl = true; window._rpDescInfoplus = envD;
    }
    if (typeof window._rpPrecio === 'function' && !window._rpPrecio._bcdl) {
      var origP = window._rpPrecio;
      var envP = function (i, v) {
        var s = st(), it = s && s.items[i];
        if (esRapido(it)) { // cualquiera puede poner el precio de los accesos rápidos; queda fijo aunque cambie el tipo de cliente
          it.precio = Math.max(0, parseFloat(String(v).replace(/,/g, '')) || 0); delete it.niveles;
          try { _rpMarcarCambio(); } catch (e) {} try { _rpRenderCart(); _rpRenderResumen(); } catch (e) {} return;
        }
        return origP.apply(this, arguments);
      };
      envP._bcdl = true; window._rpPrecio = envP;
    }
    // 1-nov-2026: la línea entra al instante y Info Plus confirma detrás; si resulta que lleva IMEI, se abre la ventana del IMEI.
    if (!doc.documentElement._bcpfSerial) { doc.documentElement._bcpfSerial = true; doc.addEventListener('rp:serial', function (e) { try { var i = e && e.detail && e.detail.i; if (i >= 0) abrirImei(i); } catch (er) {} }); }
    if (typeof window._rpRenderCart === 'function' && !window._rpRenderCart._bcpf) {
      var envC = function () { pintarCarrito(); pintarDoc(); refrescarImei(); };
      envC._bcpf = true; window._rpRenderCart = envC;
    }
    if (typeof window._rpGuardar === 'function' && !window._rpGuardar._bcpf) {
      var origG = window._rpGuardar;
      var envG = async function (imp) {
        var s0 = st(), antes = s0 && s0.codprefactura, conEquipo = !!(val('e_marca') || val('e_modelo') || val('e_imei'));
        var soloPref = !!(s0 && s0.soloPrefactura);
        if (s0 && (s0.items || []).length && !await nivelListo()) return;
        var r = await origG.apply(this, arguments);
        try {
          var s = st();
          if ((soloPref || !conEquipo) && s && s.estado === 'sincronizada' && s.codprefactura && (s.items || []).length) {
            var num = s.codprefactura, eraUpdate = !!antes;
            setTimeout(function () { limpiarTrasGuardar(num, eraUpdate); }, imp ? 600 : 0); // deja salir la impresión primero
          }
        } catch (e) {}
        return r;
      };
      envG._bcpf = true; window._rpGuardar = envG;
    }
    if (typeof window._rpRenderResumen === 'function' && !window._rpRenderResumen._bcpf) {
      var orig = window._rpRenderResumen;
      // PC lenta (1-nov-2026): al escribir en un campo, la hoja se repinta 120 ms después de la última tecla (no en cada
      // tecla). Cualquier toque, Guardar o imprimir la pinta al instante (pintarDocYa), así nunca sale una hoja vieja.
      var envR = function () { var r = orig.apply(this, arguments); try { if (escribiendo()) pintarDocLuego(); else pintarDocYa(); } catch (e) {} return r; };
      envR._bcpf = true; window._rpRenderResumen = envR;
    }
    if (typeof window._rpAgregarArticulo === 'function' && !window._rpAgregarArticulo._bcpf) {
      var origA = window._rpAgregarArticulo;
      var envA = async function (a) {
        if (guardando()) { toast('Guardando…'); return false; }   // lo que entraba mientras se guardaba se perdía al limpiar
        var r = await origA.apply(this, arguments);
        try {
          var s = st(), i = s && a ? s.items.findIndex(function (x) { return String(x.cod) === String(a.codigo) && !x.servicio; }) : -1;
          if (i >= 0 && s.items[i].serial) setTimeout(function () { abrirImei(i); }, 80);
        } catch (e) {}
        return r;
      };
      envA._bcpf = true; window._rpAgregarArticulo = envA;
    }
    if (typeof window._rpAplicarCargaPref === 'function' && !window._rpAplicarCargaPref._bcpf) {
      var origCarga = window._rpAplicarCargaPref;   // no llamarla origP: pisaba a la de _rpPrecio y cambiar un precio vaciaba la venta
      var envCarga = function () { var r = origCarga.apply(this, arguments); try { var s = st(); if (s) s.firma = firma(s); } catch (e) {} return r; };
      envCarga._bcpf = true; window._rpAplicarCargaPref = envCarga;
    }
    if (typeof window._rpCliElegir === 'function' && !window._rpCliElegir._bcpf) {
      var origC = window._rpCliElegir;
      var envE = function (cod) { var r = origC.apply(this, arguments); try { nivelDesdeCliente(cod); pintarDoc(); } catch (e) {} return r; };
      envE._bcpf = true; window._rpCliElegir = envE;
    }
  }

  // Buscador como ventana emergente: la ✕ con ícono de cerrar, tocar el fondo cierra y en la PC se mueve arrastrando la barra.
  new MutationObserver(function () {
    var x = doc.querySelector('.bcrx-ppk-x:not([data-bcpf])');
    if (x) { x.setAttribute('data-bcpf', '1'); x.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>'; x.setAttribute('aria-label', 'Cerrar'); }
  }).observe(doc.documentElement, { childList: true, subtree: true });
  doc.addEventListener('click', function (e) {
    var s = e.target && e.target.classList && e.target.classList.contains('bcrx-ppk-slot') ? e.target : null;
    if (s && s.querySelector('.bcrx-ppk')) { var x = s.querySelector('.bcrx-ppk-x'); if (x) x.click(); }
  });
  // Temática NEXUS: las filas entran en cascada al escribir, no al moverse con flechas ni al tocar una fila.
  doc.addEventListener('keydown', function (e) {
    var w = e.target.closest && e.target.closest('.bcrx-ppk'); if (!w) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') w.classList.add('quieto');
  }, true);
  doc.addEventListener('input', function (e) { var w = e.target.closest && e.target.closest('.bcrx-ppk'); if (w) w.classList.remove('quieto'); }, true);
  doc.addEventListener('pointerdown', function (e) { var r = e.target.closest && e.target.closest('.bcrx-ppk-row'); if (r) r.closest('.bcrx-ppk').classList.add('quieto'); }, true);
  doc.addEventListener('pointerdown', function (e) {
    var top = e.target.closest && e.target.closest('.bcrx-ppk-top');
    if (!top || e.button !== 0 || e.target.closest('button') || matchMedia('(max-width: 760px)').matches) return;
    var win = top.closest('.bcrx-ppk'); if (!win) return;
    e.preventDefault(); top.setPointerCapture(e.pointerId);
    var dx = Number(win.dataset.dx || 0), dy = Number(win.dataset.dy || 0), x0 = e.clientX - dx, y0 = e.clientY - dy;
    var r = win.getBoundingClientRect(), bx = r.left - dx, by = r.top - dy;
    function mover(ev) {
      dx = Math.min(innerWidth - 80 - bx, Math.max(-bx - r.width + 120, ev.clientX - x0));
      dy = Math.min(innerHeight - 60 - by, Math.max(-by, ev.clientY - y0));
      win.dataset.dx = dx; win.dataset.dy = dy; win.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    }
    function soltar() { top.removeEventListener('pointermove', mover); top.removeEventListener('pointerup', soltar); top.removeEventListener('pointercancel', soltar); top.classList.remove('arr'); }
    top.classList.add('arr'); top.addEventListener('pointermove', mover); top.addEventListener('pointerup', soltar); top.addEventListener('pointercancel', soltar);
  });

  window.bcPfPintar = function () { pintarCarrito(); pintarDocYa(); };
  if (!organizar()) {
    var mo = new MutationObserver(function () { if (organizar()) mo.disconnect(); });
    mo.observe(doc.documentElement, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 20000);
  }
})();
