/* taller-arqueo.js · 30-nov-2026
   Arqueo ordenado (dueño: mandó la foto del arqueo AR1981 de Info Plus, «organízala mejor»; eligió A pantalla + B ticket).
   Lee los arqueos de Info Plus con la función del servidor infoplus-arqueo (solo lectura) y los muestra ordenados:
   cifras grandes, cómo se cobró, para depositar, transferencias por banco (se llenará con las facturas hechas desde
   el taller), ventas, cuadre y conteo de billetes. «Imprimir» saca el ticket ordenado de 80 mm (QZ Tray si está, o ventana).
   Opción «Arqueo» de la barra lateral, debajo de Facturar (dueño, 24-dic-2026; antes, un botón en Mi trabajo): administrador, «Cierre de caja» o «Facturar prefacturas (cajera)».
   Apagar: localStorage.bc_arqueo_off = '1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_arqueo_off') === '1') return; } catch (_e) { /* sin almacenamiento */ }

  var BANCOS = ['Popular ···0755', 'Banreservas ···9868', 'BHD ···0011', 'Ahorros ···0029'];
  var EST = { lista: [], tienda: '', sel: null, det: null };

  function puede() { try { return typeof tienePermiso === 'function' && (tienePermiso('ventas_cierre_caja') || tienePermiso('ventas_facturar')); } catch (_e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function num(n, dec) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: dec === 0 ? 0 : 2, maximumFractionDigits: dec === 0 ? 0 : 2 }); }
  function rd(n, dec) { return 'RD$ ' + num(n, dec); }
  function titulo(s) { return String(s || '').toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  var COLOR_TIENDA = { '1': '#2563eb', '7': '#16a34a', '4': '#d97706' };
  function hoyRD() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santo_Domingo' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function sumarDias(f, n) { var d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function diaLargo(f) { var p = String(f || '').split('-'); if (p.length !== 3) return f; var d = new Date(f + 'T12:00:00Z'); var ds = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][d.getUTCDay()]; var m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']; return ds + ' ' + Number(p[2]) + ' ' + m[Number(p[1]) - 1]; }
  function fechaLarga(f) { var p = String(f || '').split('-'); var m = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']; return p.length === 3 ? Number(p[2]) + '-' + m[Number(p[1]) - 1] + '-' + p[0] : f; }
  function hora12(h) { var p = String(h || '').split(':'); if (p.length < 2) return h; var H = Number(p[0]); return ((H % 12) || 12) + ':' + p[1] + (H < 12 ? ' a. m.' : ' p. m.'); }
  function cli() { return window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null); }
  function llamar(body) {
    var c = cli(); if (!c) return Promise.reject(new Error('Sin conexión'));
    return c.functions.invoke('infoplus-arqueo', { body: body }).then(function (r) {
      if (r && r.data && r.data.ok) return r.data;
      if (r && r.error && r.error.context && typeof r.error.context.json === 'function') return r.error.context.json().then(function (j) { throw new Error((j && j.error) || 'No se pudo leer Info Plus.'); });
      throw new Error((r && r.data && r.data.error) || 'No se pudo leer Info Plus.');
    });
  }

  function css() {
    if (document.getElementById('bcArqCss')) return;
    var st = document.createElement('style'); st.id = 'bcArqCss';
    st.textContent = [
      // Vista propia del taller (dueño, 24-dic-2026). Las medidas salen del ancho de la vista: la barra lateral cuenta.
      '.bcaq-fondo{container:bcaq/inline-size}.bcaq-det{container:bcaqdet/inline-size}',
      '.bcaq-hoja,.bcaq-hoja *{box-sizing:border-box}',
      '.bcaq-hoja{width:100%;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}',
      '@container bcaq (min-width:860px){.bcaq-hoja{display:flex;flex-direction:column;overflow:hidden;height:max(520px,calc(100dvh - var(--bcaq-y,94px)));background:#f8fafc;border:1px solid rgba(15,23,42,.08);border-radius:24px}}',
      '.bcaq-btn{min-height:44px;min-width:44px;border-radius:999px;border:1px solid rgba(15,23,42,.12);background:#fff;color:#0f172a;font-size:14px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 14px;cursor:pointer}',
      '.bcaq-btn:active{transform:scale(.96)}.bcaq-btn.pri{background:#e4572e;border-color:#e4572e;color:#fff}.bcaq-x{width:44px;padding:0;background:#f1f5f9;border:0}',
      '.bcaq-main{flex:1;min-height:0;display:grid;grid-template-columns:1fr}',
      '@container bcaq (min-width:860px){.bcaq-main{grid-template-columns:300px minmax(0,1fr)}}',
      '.bcaq-lado{overflow:auto;border-right:1px solid rgba(15,23,42,.08);background:#fff;padding:12px 12px calc(12px + env(safe-area-inset-bottom,0px))}',
      '.bcaq-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}',
      '.bcaq-dia{margin-bottom:10px}.bcaq-dia-cab{position:sticky;top:-12px;z-index:1;display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:10px 10px 6px;background:#fff;border-bottom:1px solid rgba(15,23,42,.08);margin-bottom:4px}',
      '.bcaq-dia-cab b{font-size:13px;font-weight:700;color:#0f172a}.bcaq-dia-cab b::first-letter{text-transform:uppercase}.bcaq-dia-cab span{font-size:13px;font-weight:600;color:#64748b;font-variant-numeric:tabular-nums}',
      '.bcaq-pt{width:10px;height:10px;border-radius:50%;flex:none}',
      '.bcaq-chip{min-height:44px;padding:0 12px;border-radius:999px;border:1px solid rgba(15,23,42,.12);background:#fff;font-size:14px;font-weight:600;color:#475569;cursor:pointer}',
      '.bcaq-chip[aria-pressed="true"]{background:#0f172a;color:#fff;border-color:#0f172a}',
      '.bcaq-it{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:8px 10px;border:0;border-radius:14px;background:transparent;text-align:left;cursor:pointer;color:inherit;font:inherit}',
      '.bcaq-it:hover{background:rgba(59,130,246,.06)}.bcaq-it[aria-current="true"]{background:rgba(59,130,246,.1)}',
      '.bcaq-it .t{flex:1;min-width:0}.bcaq-it b{display:block;font-size:14px}.bcaq-it .t span .bcaq-at{display:inline;font-size:13px;font-weight:600;color:#b45309}.bcaq-it span{font-size:12px;color:#64748b}.bcaq-it .m{font-weight:700;font-size:14px;font-variant-numeric:tabular-nums}',
      '.bcaq-det{overflow:auto;padding:16px 18px calc(24px + env(safe-area-inset-bottom,0px))}',
      '@container bcaq (max-width:859.98px){.bcaq-main.ver .bcaq-lado{display:none}.bcaq-main:not(.ver) .bcaq-det{display:none}.bcaq-lado,.bcaq-det{overflow:visible}.bcaq-lado{border:1px solid rgba(15,23,42,.08);border-radius:20px}.bcaq-det{padding:0 0 12px}.bcaq-dia-cab{position:static}}',
      '.bcaq-cab{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}.bcaq-cab h2{margin:0;font-size:20px;flex:1;min-width:200px}.bcaq-cab small{display:block;font-size:13px;color:#64748b;font-weight:400;margin-top:2px}',
      '.bcaq-pill{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:600;white-space:nowrap}.bcaq-pill:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}',
      '.bcaq-ok{background:#f0fdf4;color:#15803d}.bcaq-mal{background:#fef2f2;color:#b91c1c}.bcaq-am{background:#fef3c7;color:#b45309}',
      '.bcaq-kpis{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:14px}@container bcaqdet (min-width:640px){.bcaq-kpis{grid-template-columns:repeat(4,1fr)}}',
      '.bcaq-kpi{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:18px;padding:12px 14px}.bcaq-kpi small{color:#64748b;font-size:13px}.bcaq-kpi b{display:block;font-size:22px;margin-top:2px;font-variant-numeric:tabular-nums}',
      '.bcaq-kpi.dep{background:#0f172a;color:#fff;border:0}.bcaq-kpi.dep small{color:#cbd5e1}',
      '.bcaq-grid{display:grid;grid-template-columns:1fr;gap:12px}@container bcaqdet (min-width:640px){.bcaq-grid{grid-template-columns:1fr 1fr}}',
      '.bcaq-card{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:18px;padding:14px 16px}.bcaq-card.ancha{grid-column:1/-1}',
      '.bcaq-card h4{margin:0 0 8px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#94a3b8;display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.bcaq-f{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid rgba(15,23,42,.06);font-size:15px}.bcaq-card h4+.bcaq-f,.bcaq-barra+.bcaq-f{border-top:0}',
      '.bcaq-f i{width:32px;height:32px;border-radius:10px;background:#f1f5f9;display:grid;place-items:center;color:#475569;font-size:17px;flex:none}',
      '.bcaq-f .l{flex:1}.bcaq-f .v{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.bcaq-f.cero{color:#94a3b8}.bcaq-f.cero .v{font-weight:500}',
      '.bcaq-f.tot{border-top:2px solid #0f172a;margin-top:2px;font-weight:800}',
      '.bcaq-barra{display:flex;height:10px;border-radius:5px;overflow:hidden;margin:4px 0 10px;background:#f1f5f9}.bcaq-barra div{height:100%}',
      '.bcaq-bil{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.bcaq-bil div{background:#f8fafc;border-radius:12px;padding:8px 10px;font-size:13px;color:#475569;font-variant-numeric:tabular-nums}.bcaq-bil b{display:block;color:#0f172a;font-size:15px}',
      '.bcaq-tabs{display:flex;gap:4px;padding:4px;background:rgba(15,23,42,.05);border-radius:14px;margin-bottom:12px;overflow-x:auto}',
      '.bcaq-tabs button{flex:1;min-height:44px;border:0;border-radius:11px;background:transparent;display:flex;align-items:center;justify-content:center;gap:6px;font:inherit;font-size:14px;font-weight:600;color:#475569;cursor:pointer;white-space:nowrap;padding:0 12px}',
      '@container bcaqdet (max-width:560px){.bcaq-tabs{display:grid;grid-template-columns:1fr 1fr;overflow:visible}.bcaq-tabs button{padding:0 6px;font-size:13px}}',
      '.bcaq-tabs button[aria-selected="true"]{background:#fff;color:#0f172a;box-shadow:0 2px 8px rgba(15,23,42,.12)}',
      '.bcaq-sep{margin-top:18px!important}',
      '.bcaq-ip{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.bcaq-ip div{background:#f8fafc;border:1px solid rgba(15,23,42,.08);border-radius:14px;padding:10px 12px;min-width:0}',
      '.bcaq-ip small{display:block;font-size:12px;font-weight:700;color:#1d4ed8}.bcaq-ip b{display:block;font-size:18px;font-variant-numeric:tabular-nums;margin:2px 0}.bcaq-ip span{display:block;font-size:11.5px;color:#94a3b8}',
      '.bcaq-ip .am{background:#fef3c7;border-color:#fde68a}.bcaq-ip .am small{color:#92400e}.bcaq-ip .mal{background:#fee2e2;border-color:#fecaca}.bcaq-ip .mal small{color:#991b1b}.bcaq-ip .ok small{color:#166534}',
      '.bcaq-rep{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:60px;padding:6px 0;border-top:1px solid rgba(15,23,42,.06);font-size:15px}',
      '.bcaq-rep>span:first-child{display:flex;flex-direction:column;gap:2px;min-width:0}.bcaq-rep b{font-weight:500;display:flex;align-items:center;gap:8px}.bcaq-rep b i{color:#0891b2;font-size:18px}.bcaq-rep small{font-size:12px;color:#64748b}',
      '.bcaq-rep .in{display:flex;align-items:center;gap:6px;color:#64748b;font-weight:600;font-size:14px}',
      '.bcaq-rep input{height:48px;width:150px;max-width:38vw;border:1px solid rgba(15,23,42,.16);border-radius:12px;padding:0 12px;font:inherit;font-size:16px;text-align:right;color:#0f172a;background:#fff}',
      '.bcaq-rep input#bcaqNota{text-align:left;width:220px}',
      '.bcaq-rep input:focus{outline:0;border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.18)}',
      '.bcaq-cerrar{width:100%;min-height:54px;margin-top:14px;border:0;border-radius:16px;background:#0f172a;color:#fff;font:inherit;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer}.bcaq-cerrar:disabled{opacity:.4;cursor:not-allowed}',
      '.bcaq-conf{margin-top:14px;border:2px solid #0f172a;border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;font-size:15px;background:#fff}',
      '.bcaq-conf-bt{display:grid;grid-template-columns:1fr 2fr;gap:8px}.bcaq-conf-bt .bcaq-btn{min-height:54px;justify-content:center}',
      '.bcaq-res{margin-top:12px;border-radius:14px;padding:12px 14px;font-weight:700;font-size:15px;display:flex;align-items:center;gap:8px}.bcaq-res.ok{background:#dcfce7;color:#166534}.bcaq-res.am{background:#fef3c7;color:#92400e}.bcaq-res.mal{background:#fee2e2;color:#991b1b}',
      '.bcaq-res.dep{background:#0f172a;color:#fff;justify-content:space-between}.bcaq-res.dep b{font-size:20px;font-variant-numeric:tabular-nums}',
      '.bcaq-nota{font-size:12px;color:#64748b;margin-top:6px;display:flex;gap:6px;align-items:center}',
      '.bcaq-atr summary{min-height:44px;display:flex;align-items:center;gap:8px;cursor:pointer}.bcaq-atr div{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid rgba(146,64,14,.18);font-size:14px;font-weight:500}.bcaq-atr b{white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.bcaq-pb{margin:0 0 8px;font-size:13px;color:#475569}.bcaq-pb summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600;color:#1d4ed8}.bcaq-pb div{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid rgba(15,23,42,.06)}.bcaq-pb b{font-variant-numeric:tabular-nums}',
      '.bcaq-banco{display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-top:1px dashed rgba(15,23,42,.12);font-size:14px;color:#94a3b8}',
      '.bcaq-vacio{text-align:center;color:#64748b;font-size:14px;padding:40px 12px}.bcaq-vacio i{display:block;font-size:42px;color:#cbd5e1;margin-bottom:6px}',
      '.bcaq-spin{width:18px;height:18px;border-radius:50%;border:2px solid #cbd5e1;border-top-color:#1d4ed8;animation:bcaqR .8s linear infinite;display:inline-block;vertical-align:middle;margin-right:8px}@keyframes bcaqR{to{transform:rotate(360deg)}}',
      '.bcaq-volver{display:none}@container bcaq (max-width:859.98px){.bcaq-volver{display:inline-flex}}',
      // Los estilos generales del taller cambian botones y campos dentro de #app: aquí mandan las medidas de esta pantalla.
      '#app #v-arqueo#v-arqueo#v-arqueo#v-arqueo :is(.bcaq-cerrar,.bcaq-conf-bt .bcaq-btn){min-height:54px!important}#app #v-arqueo#v-arqueo#v-arqueo#v-arqueo .bcaq-it{min-height:56px!important}',
      '#app #v-arqueo#v-arqueo#v-arqueo#v-arqueo :is(.bcaq-chip,.bcaq-btn,.bcaq-tabs button){font-size:14px!important}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function ancho() { var f = document.getElementById('bcArqFondo'); return !!f && f.offsetWidth >= 860; }
  // Alto en PC: hasta el borde de abajo, midiendo dónde empieza la vista.
  function medir() { var f = document.getElementById('bcArqFondo'), v = document.getElementById('v-arqueo'); if (f && v && v.classList.contains('active')) f.style.setProperty('--bcaq-y', Math.round(f.getBoundingClientRect().top + 16) + 'px'); }

  // La llama la barra lateral. Lo que ya estaba abierto se queda; solo se actualiza la lista.
  function abrir() {
    if (!puede()) { if (typeof toast === 'function') toast('No tiene permiso para ver los arqueos.', 'error'); return; }
    var vista = document.getElementById('v-arqueo'), caja = document.getElementById('arqueoContenido'); if (!vista || !caja) return;
    if (!vista.classList.contains('active') && typeof nav === 'function') { nav('arqueo'); return; }
    css();
    var nuevo = !document.getElementById('bcArqFondo');
    if (nuevo) {
      EST.sel = null;
      caja.innerHTML = '<div class="bcaq-fondo" id="bcArqFondo"><div class="bcaq-hoja">' +
        '<div class="bcaq-main" id="bcaqMain"><div class="bcaq-lado" id="bcaqLado"><div class="bcaq-vacio"><span class="bcaq-spin"></span>Cargando arqueos…</div></div>' +
        '<div class="bcaq-det" id="bcaqDet"><div class="bcaq-vacio"><i class="ti ti-coins"></i>Elija un arqueo de la lista.</div></div></div></div></div>';
    }
    medir();
    llamar({ accion: 'lista', dias: 14 }).then(function (d) {
      EST.lista = d.lista || []; EST.leida = true; EST.fija = d.tienda || ''; if (EST.fija) EST.tienda = '';
      pintarLista();
      var prim = EST.lista.filter(function (x) { return !EST.tienda || x.codtienda === EST.tienda; })[0];
      if (prim && !EST.sel && ancho()) ver(prim.codarqueo);
    }, function (e) {
      if (!nuevo && EST.leida) { if (typeof toast === 'function') toast('No se actualizó la lista. Intente de nuevo.', 'error'); return; }
      var l = document.getElementById('bcaqLado'); if (!l) return;
      l.innerHTML = '<div class="bcaq-vacio" role="alert">' + esc(e.message) + '<br><button type="button" class="bcaq-btn" id="bcaqRe" style="margin-top:12px"><i class="ti ti-refresh"></i>Reintentar</button></div>';
      document.getElementById('bcaqRe').onclick = function () { document.getElementById('arqueoContenido').innerHTML = ''; abrir(); };
    });
  }

  function pintarLista() {
    var l = document.getElementById('bcaqLado'); if (!l) return;
    var tiendas = [['', 'Todas'], ['1', 'Santiago'], ['7', 'Navarrete'], ['4', 'Moca']];
    var h = '<div class="bcaq-chips" role="group" aria-label="Tienda">';
    tiendas.forEach(function (t) { h += '<button type="button" class="bcaq-chip" data-t="' + t[0] + '" aria-pressed="' + (EST.tienda === t[0]) + '">' + t[1] + '</button>'; });
    h = EST.fija ? '' : h + '</div>';   // un empleado solo recibe los de su sucursal: no hay nada que filtrar
    var items = EST.lista.filter(function (x) { return !EST.tienda || x.codtienda === EST.tienda; });
    if (!items.length) h += '<div class="bcaq-vacio">No hay arqueos en los últimos 14 días.</div>';
    // 30-nov-2026 (dueño: «organiza mejor la pantalla lateral izquierda por fecha»): un grupo por día, con el total del día.
    var dias = [], porDia = {};
    items.forEach(function (x) { if (!porDia[x.fecha]) { porDia[x.fecha] = []; dias.push(x.fecha); } porDia[x.fecha].push(x); });
    dias.sort().reverse();
    var hoy = hoyRD(), ayer = sumarDias(hoy, -1), ORDEN = { '1': 1, '7': 2, '4': 3 };
    dias.forEach(function (f) {
      var g = porDia[f].sort(function (a, b) { return (ORDEN[a.codtienda] || 9) - (ORDEN[b.codtienda] || 9); });
      var tot = g.reduce(function (s2, x) { return s2 + (Number(x.total) || 0); }, 0);
      h += '<section class="bcaq-dia" aria-label="' + esc(diaLargo(f)) + '"><div class="bcaq-dia-cab"><b>' + (f === hoy ? 'Hoy · ' : f === ayer ? 'Ayer · ' : '') + esc(diaLargo(f)) + '</b><span>' + rd(tot, 0) + '</span></div>';
      g.forEach(function (x) {
        h += '<button type="button" class="bcaq-it" data-c="' + esc(x.codarqueo) + '" aria-current="' + (EST.sel === x.codarqueo) + '"><i class="bcaq-pt" style="background:' + (COLOR_TIENDA[x.codtienda] || '#94a3b8') + '"></i><div class="t"><b>' + esc(x.tienda) + '</b><span>' + esc(x.codarqueo) + (x.atrasadas ? ' · <b class="bcaq-at">' + x.atrasadas + (x.atrasadas === 1 ? ' atrasada' : ' atrasadas') + '</b>' : '') + '</span></div><span class="m">' + rd(x.total, 0) + '</span></button>';
      });
      h += '</section>';
    });
    l.innerHTML = h;
    Array.prototype.forEach.call(l.querySelectorAll('.bcaq-chip'), function (b) { b.onclick = function () { EST.tienda = b.getAttribute('data-t'); pintarLista(); }; });
    Array.prototype.forEach.call(l.querySelectorAll('.bcaq-it'), function (b) { b.onclick = function () { ver(b.getAttribute('data-c')); }; });
  }

  function ver(cod) {
    EST.sel = cod; pintarLista();
    var m = document.getElementById('bcaqMain'); if (m) m.classList.add('ver'); if (!ancho()) window.scrollTo(0, 0);
    var d = document.getElementById('bcaqDet'); if (!d) return;
    d.innerHTML = '<div class="bcaq-vacio"><span class="bcaq-spin"></span>Leyendo el arqueo ' + esc(cod) + '…</div>';
    llamar({ accion: 'ver', codarqueo: cod }).then(function (r) { if (EST.sel !== cod) return; EST.det = r.arqueo; EST.x = r; pintarDetalle(r.arqueo); }, function (e) { if (EST.sel !== cod) return; d.innerHTML = '<div class="bcaq-vacio" role="alert">' + esc(e.message) + '</div>'; });
  }

  function fila(icono, color, etiqueta, valor, extra) {
    var cero = !(Number(valor) > 0) && !(extra && extra.siempre);
    return '<div class="bcaq-f' + (cero ? ' cero' : '') + (extra && extra.tot ? ' tot' : '') + '">' + (icono ? '<i class="ti ' + icono + '"' + (color ? ' style="color:' + color + '"' : '') + '></i>' : '') + '<span class="l">' + etiqueta + '</span><span class="v">' + num(valor) + '</span></div>';
  }

  // Como Info Plus: si entró más dinero del que dicen las ventas es «Sobrante»; si entró menos, «Faltante».
  function sobFal(dif) { return (dif > 0 ? 'Sobrante ' : 'Faltante ') + rd(Math.abs(dif)); }
  function pintarDetalle(a) {
    var d = document.getElementById('bcaqDet'); if (!d) return;
    var tot = a.total || 0, pc = function (v) { return tot > 0 ? Math.max(0, v / tot * 100) : 0; };
    var dif = Number(a.cuadre_diferencia || 0);
    var X = (EST.x && EST.x.arqueo && EST.x.arqueo.codarqueo === a.codarqueo) ? EST.x : {}, cuadre = X.cuadre || null;
    var cuad = Math.abs(dif) < 0.01 ? '<span class="bcaq-pill bcaq-ok">Cuadra</span>' : '<span class="bcaq-pill ' + (dif > 0 ? 'bcaq-am' : 'bcaq-mal') + '">' + sobFal(dif) + '</span>';
    var h = '<div class="bcaq-cab"><button type="button" class="bcaq-btn bcaq-volver" id="bcaqVolver" aria-label="Volver a la lista"><i class="ti ti-arrow-left"></i></button>' +
      '<h2>Arqueo ' + esc(a.codarqueo) + ' · ' + esc(a.tienda) + '<small>' + esc(fechaLarga(a.fecha)) + (a.hora ? ' · cerrado a las ' + esc(hora12(a.hora)) : '') + (a.cajera ? ' · Cajera: ' + esc(titulo(a.cajera)) : '') + '</small></h2>' +
      cuad + (cuadre ? '<span class="bcaq-pill bcaq-ok"><i class="ti ti-lock"></i>Cerrado</span>' : '') + '<button type="button" class="bcaq-btn pri" id="bcaqImp"><i class="ti ti-printer"></i>Imprimir</button></div>';
    if (cuadre && (cuadre.cambios || []).length) h += '<div class="bcaq-res mal" role="alert" style="margin:0 0 12px"><i class="ti ti-alert-triangle"></i><span>Info Plus cambió este arqueo después del cierre: ' + cuadre.cambios.map(function (c) { return esc(NOMBRE_CAMPO[c.campo] || c.campo) + ' ' + num(c.al_cerrar) + ' → ' + num(c.ahora); }).join(' · ') + '</span></div>';
    h += avisoAtrasadas(X.atrasadas);
    h += '<div class="bcaq-kpis"><div class="bcaq-kpi"><small>Total recibido</small><b>' + rd(a.total, 0) + '</b></div>' +
      '<div class="bcaq-kpi"><small>Efectivo</small><b>' + rd(a.efectivo, 0) + '</b></div>' +
      '<div class="bcaq-kpi"><small>Transferencias</small><b>' + rd(a.transferencia, 0) + '</b></div>' +
      '<div class="bcaq-kpi dep"><small>Efectivo a depositar</small><b>' + rd(a.deposito, 0) + '</b></div></div>';
    // 30-nov-2026 (dueño eligió «B · Pestañas como Info Plus»): Dinero · Ventas · Billetes, sin repetir datos.
    var tabs = [['dinero', 'ti-cash', 'Dinero'], ['ventas', 'ti-receipt', 'Detalle (cuadre)'], ['billetes', 'ti-coins', 'Billetes'], ['cierre', 'ti-lock', 'Depósito y cierre']];
    if (!EST.tab) EST.tab = 'dinero';
    h += '<div class="bcaq-tabs" role="tablist" aria-label="Partes del arqueo">';
    tabs.forEach(function (t) { h += '<button type="button" role="tab" id="bcaqTab-' + t[0] + '" aria-controls="bcaqPan" aria-selected="' + (EST.tab === t[0]) + '" data-tab="' + t[0] + '"><i class="ti ' + t[1] + '"></i>' + t[2] + '</button>'; });
    h += '</div><div class="bcaq-card bcaq-pan" id="bcaqPan" role="tabpanel" aria-labelledby="bcaqTab-' + EST.tab + '">';
    if (EST.tab === 'dinero') {
      h += '<h4>Cómo se cobró</h4><div class="bcaq-barra"><div style="width:' + pc(a.efectivo) + '%;background:#16a34a"></div><div style="width:' + pc(a.transferencia) + '%;background:#0891b2"></div><div style="width:' + pc(a.tarjeta + a.cheques) + '%;background:#7c3aed"></div><div style="width:' + pc(a.promocion) + '%;background:#f59e0b"></div></div>' +
        fila('ti-cash', '#16a34a', 'Efectivo <small style="color:#94a3b8">(contado en billetes)</small>', a.efectivo) +
        fila('ti-building-bank', '#0891b2', 'Transferencias <small style="color:#94a3b8">(ya en el banco)</small>', a.transferencia) +
        fila('ti-credit-card', '#7c3aed', 'Tarjeta', a.tarjeta) + fila('ti-file-dollar', '', 'Cheques', a.cheques) +
        fila('ti-device-mobile-down', '#b45309', 'Equipo recibido / promoción <small style="color:#94a3b8">(no se deposita)</small>', a.promocion) +
        (a.fondo ? fila('ti-coins', '', 'Fondo de caja', a.fondo) : '') +
        fila('', '', 'Total recibido', a.total, { tot: true, siempre: true });
      if (a.transferencia > 0) h += '<div class="bcaq-nota"><i class="ti ti-info-circle"></i>Info Plus solo da el total de transferencias. El reparto por banco se hace en «Depósito y cierre».</div>';
    } else if (EST.tab === 'ventas') {
      // 01-dic-2026 (dueño: «ese cuadre tiene que cerrar con el formato de Info Plus»): mismos nombres y cuentas que la
      // pestaña «Detalle» del Arqueo de Caja de Info Plus (Total Ing. General, Total Venta General, Sobrante, Desembolsos).
      var ing = (Number(a.contado_fac) || 0) + (Number(a.cobros) || 0) - (Number(a.devoluciones) || 0);
      var cl = Math.abs(dif) < 0.01 ? 'ok' : dif > 0 ? 'am' : 'mal';
      h += '<h4>Detalle · como Info Plus</h4>' +
        fila('ti-receipt', '', 'Factura Contado', a.contado_fac, { siempre: true }) +
        fila('ti-receipt-2', '', 'Factura Crédito <small style="color:#94a3b8">(no entra a caja)</small>', a.credito_fac, { siempre: true }) +
        fila('ti-coin', '', 'Cobros (ingresos)', a.cobros, { siempre: true }) +
        fila('ti-arrow-back-up', '', 'Total DSV (devoluciones)', a.devoluciones, { siempre: true }) +
        fila('ti-cash-banknote-off', '', 'Desembolsos', a.desembolso, { siempre: true }) +
        '<div class="bcaq-ip">' +
        '<div><small>Total Ing. General</small><b>' + num(ing) + '</b><span>contado + cobros − DSV</span></div>' +
        '<div><small>Total Venta General</small><b>' + num(a.total_venta) + '</b><span>contado + crédito</span></div>' +
        '<div class="' + cl + '"><small>' + (Math.abs(dif) < 0.01 ? 'Sobrante' : dif > 0 ? 'Sobrante' : 'Faltante') + '</small><b>' + num(Math.abs(dif)) + '</b><span>recibido ' + num(a.total) + ' − ingreso ' + num(ing) + '</span></div>' +
        '<div><small>Desembolsos</small><b>' + num(a.desembolso) + '</b><span>&nbsp;</span></div></div>' +
        '<div class="bcaq-res ' + cl + '">' + (Math.abs(dif) < 0.01 ? '<i class="ti ti-circle-check"></i>Cuadra con Info Plus' : '<i class="ti ti-alert-triangle"></i>' + sobFal(dif)) + '</div>' +
        '<div class="bcaq-nota"><i class="ti ti-info-circle"></i>La lista de facturas y de facturas anuladas no viene en la API de Info Plus; se ve en la pestaña «Detalle» de Info Plus.</div>';
    } else if (EST.tab === 'cierre') {
      // 01-dic-2026 (dueño eligió «A · reparto al cerrar»): como la pestaña «Depósito» de Info Plus. La cajera reparte el
      // total de transferencias entre los bancos; tiene que sumar igual. Al cerrar se guarda la foto del cuadre.
      var cuentas = X.cuentas || [], tpb = X.taller_por_banco || {};
      var sumaTaller = Object.keys(tpb).reduce(function (s2, k) { return s2 + (Number(tpb[k]) || 0); }, 0);
      h += '<div class="bcaq-res dep" style="margin-top:0"><span>Efectivo a depositar</span><b>' + rd(a.deposito, 0) + '</b></div>';
      h += '<h4 class="bcaq-sep">Transferencias y depósitos por banco · ' + rd(a.transferencia) + '</h4>';
      if (cuadre) {
        (cuadre.reparto || []).forEach(function (x) { h += fila('ti-building-bank', '#0891b2', esc(x.etiqueta || x.cuenta), x.monto, { siempre: true }) + detBanco(x.taller); });
        if (!(cuadre.reparto || []).length) h += '<div class="bcaq-nota">No hubo transferencias.</div>';
        h += '<div class="bcaq-res ok"><i class="ti ti-lock"></i>Cerrado por ' + esc(titulo(cuadre.cerrado_por || '')) + ' · ' + esc(fechaHora(cuadre.cerrado_en)) + '</div>';
        if (cuadre.nota) h += '<div class="bcaq-nota"><i class="ti ti-note"></i>' + esc(cuadre.nota) + '</div>';
        if (X.puede_reabrir) h += '<button type="button" class="bcaq-btn" id="bcaqReabrir" style="margin-top:14px"><i class="ti ti-lock-open"></i>Reabrir</button>';
      } else {
        if (!EST.rep || EST.rep.cod !== a.codarqueo) { EST.rep = { cod: a.codarqueo, m: {}, nota: '' }; cuentas.forEach(function (c) { var v = Number(tpb[c.id.slice(0, 4)]) || 0; if (v) EST.rep.m[c.id] = v; }); }
        if (sumaTaller > a.transferencia + 0.009) h += '<div class="bcaq-res mal" role="alert"><i class="ti ti-alert-triangle"></i><span>El taller registró ' + rd(sumaTaller) + ' en transferencias y Info Plus dice ' + rd(a.transferencia) + '. Revise antes de cerrar.</span></div>';
        if (a.transferencia > 0) {
          if (!cuentas.length) h += '<div class="bcaq-nota" role="alert">No se pudo leer la lista de bancos de Info Plus. Vuelva a abrir el arqueo.</div>';
          cuentas.forEach(function (c) {
            var v = EST.rep.m[c.id], t = Number(tpb[c.id.slice(0, 4)]) || 0;
            h += '<label class="bcaq-rep"><span><b><i class="ti ti-building-bank"></i>' + esc(c.etiqueta) + '</b>' + (t ? '<small>Cobrado en el taller: ' + num(t) + '</small>' : '') + '</span><span class="in">RD$<input inputmode="decimal" autocomplete="off" data-cta="' + esc(c.id) + '" value="' + (v ? Number(v).toFixed(2) : '') + '" aria-label="Transferencias que entraron a ' + esc(c.etiqueta) + '"></span></label>' + detBanco((X.taller_banco_detalle || {})[c.id.slice(0, 4)]);
          });
          h += '<div id="bcaqRepFalta" class="bcaq-res" role="status"></div>';
        } else h += '<div class="bcaq-nota">No hubo transferencias: no hay nada que repartir.</div>';
        h += '<label class="bcaq-rep"><span><b><i class="ti ti-note"></i>Nota (opcional)</b></span><span class="in"><input id="bcaqNota" maxlength="300" autocomplete="off" value="' + esc(EST.rep.nota || '') + '" aria-label="Nota del cierre"></span></label>';
        if (X.puede_cerrar) h += '<button type="button" class="bcaq-cerrar" id="bcaqCierreBtn"><i class="ti ti-lock"></i>Cerrar cuadre</button>';
        else h += '<div class="bcaq-nota"><i class="ti ti-info-circle"></i>Cerrar el cuadre lo hace el administrador o quien tenga el permiso «Cierre de caja».</div>';
        h += '<div class="bcaq-nota"><i class="ti ti-info-circle"></i>Al cerrar se guarda una foto del cuadre con los números de Info Plus. Para cambiarlo, un administrador lo reabre.</div>';
      }
      (X.historial || []).forEach(function (x) { h += '<div class="bcaq-nota"><i class="ti ti-lock-open"></i>Reabierto por ' + esc(titulo(x.por || '')) + ' · ' + esc(fechaHora(x.en)) + ' · ' + esc(x.motivo) + '</div>'; });
    } else {
      h += '<h4>Billetes contados</h4>';
      if ((a.billetes || []).length) { h += '<div class="bcaq-bil">'; a.billetes.forEach(function (b) { h += '<div>' + num(b.den, 0) + ' × ' + b.cant + '<b>' + num(b.den * b.cant, 0) + '</b></div>'; }); h += '</div>'; }
      else h += '<div class="bcaq-nota">No se registró conteo de billetes.</div>';
      h += fila('', '', 'Total contado', a.billetes_total, { tot: true, siempre: true }) +
        fila('ti-device-desktop', '', 'El sistema esperaba', a.efectivo_sistema, { siempre: true }) +
        (a.fondo ? fila('ti-coins', '', '− Fondo de caja (se queda)', a.fondo) : '') +
        '<div class="bcaq-res dep"><span>Efectivo a depositar</span><b>' + rd(a.deposito, 0) + '</b></div>';
    }
    if (a.observacion) h += '<div class="bcaq-nota"><i class="ti ti-note"></i>' + esc(a.observacion) + '</div>';
    h += '</div>';
    d.innerHTML = h; d.scrollTop = 0;
    var v = document.getElementById('bcaqVolver'); if (v) v.onclick = function () { var m = document.getElementById('bcaqMain'); if (m) m.classList.remove('ver'); window.scrollTo(0, 0); };
    document.getElementById('bcaqImp').onclick = function () { imprimir(a); };
    Array.prototype.forEach.call(d.querySelectorAll('.bcaq-tabs button'), function (b) { b.onclick = function () { EST.tab = b.getAttribute('data-tab'); var y = d.scrollTop; pintarDetalle(a); d.scrollTop = y; }; });
    if (EST.tab === 'cierre' && !cuadre) enlazarCierre(a);
    var re = document.getElementById('bcaqReabrir'); if (re) re.onclick = function () { reabrir(a, re); };
  }

  // Solo administrador (el servidor lo revisa). El cierre anterior queda guardado con el motivo.
  function reabrir(a, b) {
    Promise.resolve(typeof pedirTexto === 'function' ? pedirTexto('Motivo para reabrir ' + a.codarqueo) : null).then(function (m) {
      if (m == null) return;
      if (String(m).trim().length < 5) { if (typeof toast === 'function') toast('Escriba el motivo.', 'error'); return; }
      b.disabled = true;
      llamar({ accion: 'reabrir', codarqueo: a.codarqueo, motivo: m }).then(function (r) { if (typeof toast === 'function') toast('Cuadre reabierto', 'success'); if (EST.sel !== a.codarqueo) return; EST.x = r; EST.det = r.arqueo; EST.rep = null; pintarDetalle(r.arqueo); }, function (e) { b.disabled = false; if (typeof toast === 'function') toast(e.message, 'error'); });
    });
  }

  // Facturas hechas después de ese día, pero con esa fecha. El día en que se hicieron es aproximado (sale de su número).
  function avisoAtrasadas(t) {
    if (!t) return '';
    if (t.error) return '<div class="bcaq-res am" role="alert" style="margin:0 0 12px"><i class="ti ti-alert-triangle"></i><span>No se revisaron las facturas atrasadas.</span></div>';
    if (!(t.lista || []).length) return '';
    return '<details open class="bcaq-res am bcaq-atr" style="margin:0 0 12px;display:block"><summary><i class="ti ti-alert-triangle"></i><span>' + t.lista.length + (t.lista.length === 1 ? ' posible factura atrasada' : ' posibles facturas atrasadas') + ' · ' + rd(t.total) + '</span></summary>' +
      t.lista.map(function (x) { return '<div><span>' + esc(x.factura) + ' · hecha cerca del ' + esc(fechaLarga(x.hecha)) + '</span><b>' + rd(x.monto) + '</b></div>'; }).join('') +
      (t.en_arqueo === false ? '<div><span>No están en este arqueo</span></div>' : t.sin_ellas != null ? '<div><span>Sin ellas</span><b>' + (Math.abs(t.sin_ellas) < 0.01 ? 'Cuadra' : sobFal(t.sin_ellas)) + '</b></div>' : '') + '</details>';
  }

  // 23-dic-2026 (dueño): cuánto entró a cada banco, por transferencia o depósito, factura por factura.
  function detBanco(t) {
    if (!t || !(t.pagos || []).length) return '';
    return '<details class="bcaq-pb"><summary>' + [t.transferencias ? 'Transferencia ' + rd(t.transferencias) : '', t.depositos ? 'Depósito ' + rd(t.depositos) : ''].filter(Boolean).join(' · ') + '</summary>' + t.pagos.map(function (p) { return '<div><span>' + esc(p.factura) + ' · ' + (p.tipo === 'deposito' ? 'Depósito' : 'Transf.') + (p.referencia ? ' · Ref. ' + esc(p.referencia) : '') + '</span><b>' + num(p.monto) + '</b></div>'; }).join('') + '</details>';
  }
  var NOMBRE_CAMPO = { efectivo: 'Efectivo', efectivo_sistema: 'Efectivo del sistema', transferencia: 'Transferencias', tarjeta: 'Tarjeta', cheques: 'Cheques', fondo: 'Fondo', promocion: 'Promoción', total: 'Total', contado_fac: 'Factura Contado', credito_fac: 'Factura Crédito', cobros: 'Cobros', devoluciones: 'DSV', desembolso: 'Desembolsos' };
  function fechaHora(iso) { try { return new Date(iso).toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return String(iso || ''); } }
  function enlazarCierre(a) {
    var bt = document.getElementById('bcaqCierreBtn'), falta = document.getElementById('bcaqRepFalta'), nota = document.getElementById('bcaqNota');
    var revisar = function () {
      var suma = 0; Object.keys(EST.rep.m).forEach(function (k) { suma += Number(EST.rep.m[k]) || 0; });
      var fl = Math.round((a.transferencia - suma) * 100) / 100, ok = Math.abs(fl) < 0.01;
      if (falta) { falta.className = 'bcaq-res ' + (ok ? 'ok' : 'am'); falta.innerHTML = ok ? '<i class="ti ti-circle-check"></i>El reparto suma igual que Info Plus' : (fl > 0 ? 'Falta repartir ' + rd(fl) : 'Se pasó por ' + rd(-fl)); }
      if (bt) bt.disabled = !ok;
    };
    Array.prototype.forEach.call(document.querySelectorAll('.bcaq-rep input[data-cta]'), function (inp) {
      inp.addEventListener('input', function () { EST.rep.m[inp.getAttribute('data-cta')] = Number(String(inp.value).replace(/[^\d.]/g, '')) || 0; revisar(); });
    });
    if (nota) nota.addEventListener('input', function () { EST.rep.nota = nota.value; });
    revisar();
    // Cerrar es permanente: primero se muestra un resumen y se pide confirmar.
    if (bt) bt.onclick = function () {
      var rep = Object.keys(EST.rep.m).filter(function (k) { return Number(EST.rep.m[k]) > 0; });
      var cts = (EST.x && EST.x.cuentas) || [];
      var lista = rep.length ? rep.map(function (k) { var c = cts.filter(function (z) { return z.id === k; })[0]; return esc(c ? c.etiqueta : k) + ': <b>' + num(EST.rep.m[k]) + '</b>'; }).join('<br>') : 'Sin transferencias';
      var caja = document.createElement('div'); caja.className = 'bcaq-conf'; caja.setAttribute('role', 'alertdialog'); caja.setAttribute('aria-label', 'Confirmar cierre');
      caja.innerHTML = '<b>¿Cerrar el cuadre ' + esc(a.codarqueo) + ' · ' + esc(a.tienda) + ' · ' + esc(fechaLarga(a.fecha)) + '?</b>' +
        '<div>Efectivo a depositar: <b>' + rd(a.deposito) + '</b></div><div>' + lista + '</div>' +
        '<div class="bcaq-nota" style="margin:0"><i class="ti ti-alert-triangle"></i>Para cambiarlo después, un administrador lo reabre.</div>' +
        '<div class="bcaq-conf-bt"><button type="button" class="bcaq-btn" id="bcaqConfNo">Volver</button><button type="button" class="bcaq-cerrar" id="bcaqConfSi" style="margin:0"><i class="ti ti-lock"></i>Sí, cerrar</button></div>';
      bt.style.display = 'none'; bt.parentNode.insertBefore(caja, bt.nextSibling);
      document.getElementById('bcaqConfNo').onclick = function () { caja.remove(); bt.style.display = ''; bt.focus(); };
      document.getElementById('bcaqConfSi').onclick = function () { caja.remove(); bt.style.display = ''; cerrarYa(); };
      setTimeout(function () { var b2 = document.getElementById('bcaqConfSi'); if (b2) b2.focus(); }, 30);
    };
    function cerrarYa() {
      bt.disabled = true; bt.innerHTML = '<span class="bcaq-spin"></span>Cerrando…';
      var reparto = Object.keys(EST.rep.m).filter(function (k) { return Number(EST.rep.m[k]) > 0; }).map(function (k) { return { cuenta: k, monto: Math.round(Number(EST.rep.m[k]) * 100) / 100 }; });
      llamar({ accion: 'cerrar', codarqueo: a.codarqueo, reparto: reparto, nota: EST.rep.nota || '' }).then(function (r) {
        EST.x = r; EST.det = r.arqueo; EST.rep = null; pintarDetalle(r.arqueo);
        if (typeof toast === 'function') toast('Cuadre ' + a.codarqueo + ' cerrado.', 'success');
      }, function (e) { if (typeof toast === 'function') toast(e.message, 'error'); bt.innerHTML = '<i class="ti ti-lock"></i>Cerrar cuadre'; revisar(); });
    }
  }

  // ---- Ticket ordenado de 80 mm ----
  function ticket(a) {
    var tkC = (EST.x && EST.x.arqueo && EST.x.arqueo.codarqueo === a.codarqueo) ? EST.x.cuadre : null;
    var r = function (l, v, cls) { return '<div class="r' + (cls ? ' ' + cls : '') + '"><span>' + l + '</span><span>' + v + '</span></div>'; };
    var h = '<!doctype html><html><head><meta charset="utf-8"><title>Arqueo ' + esc(a.codarqueo) + '</title><style>' +
      '@page{size:80mm auto;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      'body{width:72mm;margin:0 auto;padding:3mm 0 8mm;font:12px/1.4 Arial,Helvetica,sans-serif;color:#000;font-variant-numeric:tabular-nums}' +
      '.c{text-align:center}.t{font-size:16px;font-weight:800;letter-spacing:.5px;margin:2mm 0 1mm}.hr{border-top:1px dashed #000;margin:2.5mm 0}' +
      '.s{font-weight:800;letter-spacing:.5px;margin:1mm 0}.r{display:flex;justify-content:space-between;gap:3mm}.b{font-weight:800;font-size:13px}' +
      '.dep{background:#000;color:#fff;padding:1.5mm 2mm;font-weight:800;font-size:14px}.m{font-size:10.5px}</style></head><body>' +
      '<div class="c"><b>BAYOL CELL</b><div class="m">RNC 132095685</div><div class="t">ARQUEO ' + esc(a.codarqueo) + '</div>' +
      esc(a.tienda.toUpperCase()) + ' · ' + esc(fechaLarga(a.fecha)) + (a.hora ? ' · ' + esc(hora12(a.hora)) : '') + (a.cajera ? '<br>Cajera: ' + esc(a.cajera) : '') + '</div><div class="hr"></div>' +
      '<div class="s">1. DINERO RECIBIDO</div>' + r('Efectivo', num(a.efectivo)) + r('Transferencias', num(a.transferencia)) + r('Tarjeta', num(a.tarjeta)) + r('Cheques', num(a.cheques)) + r('Equipo recibido / promo', num(a.promocion)) +
      (a.fondo ? r('Fondo de caja', num(a.fondo)) : '') + r('TOTAL RECIBIDO', num(a.total), 'b') + '<div class="hr"></div>' +
      r('EFECTIVO A DEPOSITAR', num(a.deposito), 'dep') + '<div class="hr"></div>' +
      '<div class="s">2. TRANSFERENCIAS POR BANCO</div>' + (tkC ? (tkC.reparto || []).map(function (x) { return r(esc(x.etiqueta || x.cuenta), num(x.monto)); }).join('') : BANCOS.map(function (b) { return r(esc(b), '—'); }).join('') + '<div class="m">(Cuadre sin cerrar)</div>') + '<div class="m">Total en Info Plus: ' + num(a.transferencia) + '</div><div class="hr"></div>' +
      '<div class="s">3. DETALLE (COMO INFO PLUS)</div>' + r('Factura Contado', num(a.contado_fac)) + r('Factura Credito', num(a.credito_fac)) + r('Cobros', num(a.cobros)) + r('Total DSV', num(a.devoluciones)) + r('Desembolsos', num(a.desembolso)) +
      r('TOTAL ING. GENERAL', num((Number(a.contado_fac) || 0) + (Number(a.cobros) || 0) - (Number(a.devoluciones) || 0)), 'b') + r('TOTAL VENTA GENERAL', num(a.total_venta), 'b') +
      r(Number(a.cuadre_diferencia) < -0.009 ? 'FALTANTE' : 'SOBRANTE', num(Math.abs(Number(a.cuadre_diferencia) || 0)), 'b') + '<div class="hr"></div>' +
      '<div class="s">4. BILLETES CONTADOS</div>' +
      (a.billetes || []).map(function (b) { return r(num(b.den, 0) + ' x ' + b.cant, num(b.den * b.cant, 0)); }).join('') + r('Total contado', num(a.billetes_total), 'b') + (a.billetes_cuadran ? '' : r('Sistema esperaba', num(a.efectivo_sistema))) +
      (tkC ? '<div class="m">Cerrado por ' + esc(tkC.cerrado_por || '') + ' · ' + esc(fechaHora(tkC.cerrado_en)) + '</div>' : '') + '<div class="hr"></div><div class="c" style="margin-top:6mm">Firma cajera ______________________</div>' +
      '<script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>';
    return h;
  }
  function imprimir(a) {
    var html = ticket(a);
    var qzOk = false;
    try { qzOk = typeof _qzConectado !== 'undefined' && _qzConectado && typeof qzImpresoraTickets === 'function' && !!qzImpresoraTickets() && typeof qzImprimirHtml === 'function'; } catch (_e) { qzOk = false; }
    if (qzOk) {
      var sinAuto = html.replace(/<script>window\.onload=[\s\S]*?<\/script>/, '');
      qzImprimirHtml(sinAuto, 76, null, 1, 'tickets').then(function (ok) {
        if (ok) { if (typeof toast === 'function') toast('Arqueo ' + a.codarqueo + ' impreso.'); } else abrirVentana(html);
      }, function () { abrirVentana(html); });
      return;
    }
    abrirVentana(html);
  }
  function abrirVentana(html) {
    var w = window.open('', '_blank');
    if (!w) { if (typeof toast === 'function') toast('Permita las ventanas emergentes para imprimir.', 'error'); return; }
    w.document.write(html); w.document.close(); w.focus();
  }

  window.abrirArqueo = window.renderArqueo = abrir;
  window._bcArqueoTicket = ticket;
  window.addEventListener('resize', medir);
})();
