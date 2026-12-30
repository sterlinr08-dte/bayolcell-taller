/* BAYOL CELL · Reacondicionados ordenado por modelo (29-dic-2026, dueño: «vamos a poner más ordenado, como centralizado
   todo» → «Dale con B»). Va con bc-reacond-orden.css.
   · Junta los equipos del lote por modelo, con cuántos hay y su costo total (el costo solo lo ve administración).
   · Pone los títulos de las columnas y sube la búsqueda y las fechas al lado de «Equipos del Lote».
   Solo ordena y pinta: mismos botones, ids y onclick; no escribe en la base. El # de cada equipo no cambia.
   Apagar: BC_RORD=false en taller.html o localStorage.bc_reacond_orden_off='1'. */
(function () {
  'use strict';
  var doc = document, raiz = doc.documentElement;
  if (!raiz.classList.contains('bc-rord') || !raiz.classList.contains('bc-rlim') || window.BayolReacondOrden) return;
  var grupos = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function plata(n) { return 'RD$ ' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function admin() { try { return !!isAdminUser(); } catch (e) { return false; } }
  // Mismo modelo aunque venga con o sin «CELULAR», GB o espacios de más.
  function clave(m) {
    return String(m || 'Sin modelo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
      .replace(/^\s*(IPHONE|APPLE|SAMSUNG|ALCATEL|XIAOMI)\s+(?=CELULAR\b)/, '') // «IPHONE CELULAR IPHONE 11» es el mismo modelo
      .replace(/\b(CELULAR|APPLE)\b/g, ' ').replace(/\b\d+\s*(GB|TB)\b/g, ' ').replace(/\s+/g, ' ').trim() || 'SIN MODELO';
  }
  // El mismo costo que muestra cada fila: compra + repuestos + envío.
  function costoDe(eq) { var f = 0; try { f = calcularFleteEquipo(eq); } catch (e) {} return (Number(eq.costo_compra) || 0) + (Number(eq.costo_repuestos) || 0) + (Number(f) || 0); }

  // La llama renderDetalleLoteReacond con lo filtrado, antes de paginar.
  window._reacondOrdenar = function (lista) {
    var orden = []; grupos = {};
    lista.forEach(function (x) {
      var k = clave(x.eq.modelo), g = grupos[k];
      if (!g) { g = grupos[k] = { nombre: String(x.eq.modelo || 'Sin modelo').replace(/^\s*(?:(?:iphone|apple|samsung|alcatel|xiaomi)\s+)?celular\s+/i, ''), items: [], costo: 0 }; orden.push(g); }
      g.items.push(x); g.costo += costoDe(x.eq);
    });
    return orden.reduce(function (a, g) { return a.concat(g.items); }, []);
  };

  function pintar() {
    var L = doc.getElementById('reacondEquiposLista'); if (!L) return;
    var filas = Array.prototype.slice.call(L.querySelectorAll(':scope > .bcf-card'));
    L.classList.toggle('rord', filas.length > 0);
    if (!filas.length || L.querySelector(':scope > .rord-g')) return;
    var conCosto = admin(); L.classList.toggle('rord-sin-costo', !conCosto);
    var cab = doc.createElement('div'); cab.className = 'rord-cab'; cab.setAttribute('aria-hidden', 'true');
    cab.innerHTML = '<span class="e">Equipo</span><span class="t">Estado</span><span class="p">Técnico</span>' + (conCosto ? '<span class="c">Costo</span>' : '') +
      '<span class="g">GB</span><span class="k">Color</span><span class="d">Días</span>';
    var antes = null;
    filas.forEach(function (f) {
      var t = f.querySelector('.bcf-tit'), k = clave(t && t.textContent), g = grupos[k];
      if (k !== antes) {
        var h = doc.createElement('div'); h.className = 'rord-g'; h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '5');
        h.innerHTML = '<span class="n"><b>' + esc(g ? g.nombre : t.textContent.trim()) + '</b>' + (g ? '<em>' + g.items.length + '</em>' : '') + '</span>' +
          (conCosto && g ? '<span class="c" title="Costo de los ' + g.items.length + '">' + esc(plata(g.costo)) + '</span>' : '');
        L.insertBefore(h, f); antes = k;
      }
    });
    L.insertBefore(cab, L.firstChild);
    // Búsqueda y fechas al lado del título (una sola vez).
    var c = doc.querySelector('#reacondDetalleLote .rcu-cab'), fil = doc.querySelector('#reacondDetalleLote .rcu-filtros');
    if (c && fil && fil.parentElement !== c) c.appendChild(fil);
  }
  function envolver() {
    var o = window.renderDetalleLoteReacond; if (typeof o !== 'function' || o.__rord) return;
    var w = function () { var r = o.apply(this, arguments); try { pintar(); } catch (e) { console.warn('[reacond-orden]', e); } return r; };
    Object.keys(o).forEach(function (k) { w[k] = o[k]; }); w.__rord = true; window.renderDetalleLoteReacond = w;
  }
  window.BayolReacondOrden = { pintar: pintar, clave: clave };
  envolver();
})();
