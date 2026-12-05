/* taller-caja-factura.js · 30-nov-2026
   Botón «Facturar» de la cajera (opción A del dueño: «la cajera cobra lo que ya está»), Navarrete primero.
   Estilo elegido por el dueño (30-nov-2026): «A · Hoja de vidrio» (DESIGN.md: vidrio, píldoras de estado, naranja Bayol).
   VERSIÓN DE PRUEBA: arma la factura con la función del servidor infoplus-factura-preparar y la muestra,
   pero NO la envía a Info Plus ni gasta NCF. La factura real se activará con el OK del dueño.
   Pasos: 1) número de prefactura  2) se lee de Info Plus  3) IMEI de cada equipo  4) forma de pago  5) vista previa.
   Solo con el permiso «Facturar prefacturas (cajera)» (ventas_facturar) o administrador; el servidor lo vuelve a revisar.
   Apagar: localStorage.bc_caja_off = '1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_caja_off') === '1') return; } catch (_e) { /* sin almacenamiento */ }

  var PERMISO = 'ventas_facturar';
  var ESTADO = { pref: '', forma: 'efectivo', imeis: [], pagos: null, ultimo: null, ocupado: false, pendiente: false };
  var FORMAS = [['efectivo', 'Efectivo', 'ti-cash'], ['transferencia', 'Transf.', 'ti-building-bank'], ['tarjeta', 'Tarjeta', 'ti-credit-card'], ['equipo', 'Equipo', 'ti-device-mobile-down']];

  function puede() {
    try { return typeof tienePermiso === 'function' && tienePermiso(PERMISO); } catch (_e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rd(n, dec) { return 'RD$ ' + Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: 2 }); }
  function titulo(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/\bIphone\b/g, 'iPhone').replace(/\bIpad\b/g, 'iPad').replace(/\bE-sim\b/gi, 'eSIM').replace(/\bSim\b/g, 'SIM'); }
  function iniciales(s) { var p = String(s || '').trim().split(/\s+/); return ((p[0] || '?')[0] + ((p[1] || '')[0] || '')).toUpperCase(); }
  function nombreCorto(s) { var p = titulo(s).split(' '); return p.slice(0, 2).join(' '); }
  function icono(l) {
    var d = String(l.descripcion || '').toUpperCase();
    if (l.serial || /CELULAR|IPHONE \d|SAMSUNG GALAXY|TABLET|IPAD/.test(d) && l.serial) return 'ti-device-mobile';
    if (Number(l.precio) === 0) return 'ti-gift';
    if (/SIM/.test(d)) return 'ti-device-sim';
    if (/COVER|FUNDA|CASE/.test(d)) return 'ti-shield';
    if (/PANTALLA|LCD|DISPLAY/.test(d)) return 'ti-device-mobile-cog';
    if (/BATER/.test(d)) return 'ti-battery-3';
    if (/CARGADOR|CABLE|ADAPTADOR/.test(d)) return 'ti-plug';
    if (/LAMINA|CRISTAL|TEMPLADO|PROTECTOR/.test(d)) return 'ti-square-rounded';
    if (/ENVIO|MENSAJER/.test(d)) return 'ti-truck-delivery';
    return 'ti-package';
  }

  function css() {
    if (document.getElementById('bcCajaCss')) return;
    var st = document.createElement('style'); st.id = 'bcCajaCss';
    st.textContent = [
      '.bccf-fondo{position:fixed;inset:0;z-index:9998;background:rgba(15,23,42,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center;animation:bccfF .18s ease-out}',
      '@keyframes bccfF{from{opacity:0}}@keyframes bccfS{from{transform:translateY(24px);opacity:.6}}',
      '.bccf-hoja{position:relative;overflow:hidden;width:100%;max-width:520px;max-height:calc(100dvh - 24px);display:flex;flex-direction:column;background:rgba(255,255,255,.94);-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);border-radius:28px 28px 0 0;box-shadow:0 -10px 40px rgba(15,23,42,.18),0 1px 0 rgba(255,255,255,.7) inset;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;animation:bccfS .26s cubic-bezier(.2,.9,.3,1)}',
      '@media (min-width:720px){.bccf-fondo{align-items:center}.bccf-hoja{border-radius:24px;max-height:calc(100dvh - 48px)}}',
      '@media (prefers-reduced-motion:reduce){.bccf-fondo,.bccf-hoja{animation:none}}',
      '.bccf-hoja,.bccf-hoja *{box-sizing:border-box}',
      '.bccf-main{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch}',
      '.bccf-izq{padding:8px 18px 4px}.bccf-der{padding:0 18px}#bccfLado:empty{display:none}',
      '.bccf-th+.bccf-it{border-top:0}.bccf-th{display:none}.bccf-it .q,.bccf-it .pu,.solo-pc,.bccf-kbd{display:none}',
      '.bccf-pasos{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:10px}.bccf-pasos li{display:flex;gap:10px;align-items:center;font-size:14px;color:#475569}.bccf-pasos b{width:28px;height:28px;border-radius:50%;background:#fff;border:1px solid rgba(15,23,42,.1);display:grid;place-items:center;font-size:13px;color:#0f172a;flex:none}',
      '.bccf-res{display:flex;gap:8px;flex-wrap:wrap;margin:10px 2px 0;color:#64748b;font-size:13px}',
      '@media (min-width:1024px){',
      ' .bccf-hoja{max-width:1100px;height:min(780px,calc(100dvh - 48px))}',
      ' .bccf-hoja .bccf-tb{padding:16px 24px 10px;border-bottom:1px solid rgba(15,23,42,.06)}',
      ' .bccf-hoja .bccf-main{display:grid;grid-template-columns:minmax(0,1fr) 390px;overflow:hidden}',
      ' .bccf-hoja .bccf-izq{overflow:auto;padding:16px 24px 24px}',
      ' .bccf-hoja .bccf-der{display:flex;flex-direction:column;min-height:0;border-left:1px solid rgba(15,23,42,.08);background:rgba(248,250,252,.75);padding:0;border-radius:0 0 24px 0}',
      ' .bccf-hoja #bccfLado{flex:1;overflow:auto;padding:16px 20px}.bccf-hoja #bccfLado:empty{display:block}',
      ' .bccf-hoja .bccf-pie{position:absolute;right:0;bottom:0;width:390px;border-left:1px solid rgba(15,23,42,.08);border-radius:0 0 24px 0;padding:14px 20px 18px;box-shadow:none}',
      ' .bccf-hoja .bccf-der{padding-bottom:190px}',
      ' .solo-pc{display:block}.bccf-kbd{display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:6px;background:rgba(15,23,42,.06);color:#64748b;font-size:11px;font-weight:600;margin-left:6px}',
      ' .bccf-hoja .bccf-pri .bccf-kbd{background:rgba(255,255,255,.22);color:#fff}',
      ' .bccf-hoja .bccf-th{display:grid;grid-template-columns:36px minmax(0,1fr) 56px 110px 120px;gap:12px;padding:10px 14px;font-size:12px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#94a3b8;border-bottom:1px solid rgba(15,23,42,.06)}',
      ' .bccf-hoja .bccf-th span:nth-child(n+3){text-align:right}',
      ' .bccf-hoja .bccf-it{display:grid;grid-template-columns:36px minmax(0,1fr) 56px 110px 120px;gap:12px;padding:10px 14px;min-height:60px}',
      '.bccf-it:hover{background:rgba(59,130,246,.05)}',
      ' .bccf-hoja .bccf-it .q,.bccf-hoja .bccf-it .pu{display:block;text-align:right;font-size:14px;color:#475569;font-variant-numeric:tabular-nums}.bccf-hoja .bccf-it .m{text-align:right;font-size:15px}',
      ' .bccf-hoja .bccf-it .qm{display:none}',
      ' .bccf-hoja .bccf-vend{padding:14px 16px}.bccf-hoja .bccf-campo{margin-top:0}',
      '}',
      '.bccf-asa{width:40px;height:5px;border-radius:3px;background:#cbd5e1;margin:8px auto 4px}@media (min-width:720px){.bccf-asa{display:none}}',
      '.bccf-tb{display:flex;align-items:center;gap:10px;padding:8px 18px 4px}',
      '.bccf-ico{width:36px;height:36px;border-radius:12px;background:rgba(59,130,246,.12);color:#1d4ed8;display:grid;place-items:center;font-size:20px;flex:none}',
      '.bccf-tb h3{margin:0;font-size:17px;font-weight:700;flex:1}',
      '.bccf-x{width:44px;height:44px;border-radius:50%;border:0;background:#f1f5f9;color:#475569;display:grid;place-items:center;font-size:18px;cursor:pointer;flex:none}',
      '.bccf-x:active,.bccf-pri:active,.bccf-seg button:active,.bccf-scan:active{transform:scale(.96)}',
      '.bccf-pill{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}',
      '.bccf-pill:before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}',
      '.bccf-am{background:#fef3c7;color:#b45309}.bccf-ok{background:#f0fdf4;color:#15803d}.bccf-az{background:rgba(59,130,246,.1);color:#1d4ed8}.bccf-mo{background:#ede9fe;color:#6d28d9}.bccf-er{background:#fef2f2;color:#b91c1c}',
      '.bccf-campo{display:flex;align-items:center;gap:8px;min-height:52px;border-radius:14px;border:1px solid rgba(15,23,42,.12);background:#fff;padding:0 6px 0 14px;margin:10px 0 12px;transition:border-color .15s,box-shadow .15s}',
      '.bccf-campo:focus-within{border-color:rgba(59,130,246,.6);box-shadow:0 0 0 4px rgba(59,130,246,.16)}',
      '.bccf-campo>i{color:#94a3b8;font-size:20px}',
      '.bccf-campo input{flex:1;min-width:0;height:48px;border:0;outline:0;background:transparent;font-size:17px;font-weight:600;color:#0f172a;font-variant-numeric:tabular-nums}',
      '.bccf-campo input::placeholder{font-weight:400;color:#94a3b8}',
      '.bccf-scan{min-width:44px;height:44px;border-radius:12px;border:0;background:#0f172a;color:#fff;display:grid;place-items:center;font-size:20px;cursor:pointer;padding:0 12px;font-size:14px;font-weight:600}',
      '.bccf-card{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:16px}',
      '.bccf-vend{display:flex;align-items:center;gap:12px;padding:12px}',
      '.bccf-av{width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,#60a5fa,#1d4ed8);color:#fff;display:grid;place-items:center;font-weight:700;font-size:15px;flex:none}',
      '.bccf-vend .t{flex:1;min-width:0}.bccf-vend .t b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bccf-vend .t span{font-size:13px;color:#64748b}',
      '.bccf-lst{margin-top:10px}',
      '.bccf-it{display:flex;align-items:center;gap:10px;padding:10px 12px;min-height:56px;border-top:1px solid rgba(15,23,42,.06)}.bccf-it:first-child{border-top:0}',
      '.bccf-it .ic{width:36px;height:36px;border-radius:10px;background:#f1f5f9;display:grid;place-items:center;color:#475569;font-size:18px;flex:none}',
      '.bccf-it .d{flex:1;min-width:0;font-size:14px;line-height:1.25}.bccf-it .d small{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;color:#64748b;font-size:12px}',
      '.bccf-it .m{font-size:14px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.bccf-imei{margin-top:12px;padding:12px;border-radius:16px;border:2px dashed rgba(228,87,46,.45);background:#fff7ed}',
      '.bccf-imei .lb{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600;color:#9a3412}',
      '.bccf-imei .bccf-campo{margin:10px 0 0}',
      '.bccf-imei.listo{border:1px solid #bbf7d0;background:#f0fdf4}',
      '.bccf-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
      '.bccf-chip{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 4px 0 12px;border-radius:22px;background:#f0fdf4;color:#15803d;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}',
      '.bccf-chip button{width:44px;height:44px;border:0;background:transparent;color:#15803d;font-size:16px;cursor:pointer}',
      '.bccf-seg{display:flex;background:#f1f5f9;border-radius:14px;padding:4px;margin-top:12px}',
      '.bccf-seg button{flex:1;min-height:44px;border:0;border-radius:11px;background:transparent;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:600;color:#475569;cursor:pointer;transition:background .15s,box-shadow .15s}',
      '.bccf-seg button[aria-pressed="true"]{background:#fff;color:#0f172a;box-shadow:0 2px 8px rgba(15,23,42,.12)}',
      '.bccf-lb2{font-size:13px;font-weight:600;color:#475569;margin:14px 2px 6px}',
      '.bccf-pago{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:16px;padding:8px;margin-bottom:8px}.bccf-pago .bccf-seg{margin-top:0}',
      '.bccf-pago .bccf-seg button{font-size:13px;gap:4px;padding:0 4px}',
      '.bccf-fila2{display:flex;gap:8px;align-items:center;margin-top:8px}.bccf-fila2 .bccf-campo{flex:1;margin:0}',
      '.bccf-monto span{color:#64748b;font-weight:600;font-size:15px}.bccf-monto input{text-align:right}',
      '.bccf-pago .bccf-campo{margin:8px 0 0;min-height:50px}.bccf-pago .bccf-campo input{height:48px;font-size:16px}',
      '.bccf-bancos{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}',
      '.bccf-bancos button{min-height:44px;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:#fff;font-size:13px;font-weight:600;color:#334155;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;padding:0 6px}',
      '.bccf-bancos button[aria-pressed="true"]{border-color:#1d4ed8;background:rgba(59,130,246,.1);color:#1d4ed8;box-shadow:0 0 0 3px rgba(59,130,246,.14)}',
      '.bccf-cuadre{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 2px 0}',
      '.bccf-cuadre span{font-size:14px;font-weight:700;display:inline-flex;gap:6px;align-items:center}.bccf-cuadre .ok{color:#15803d}.bccf-cuadre .mal{color:#b45309}',
      '.bccf-otro{min-height:44px;border:0;background:transparent;color:#1d4ed8;font-weight:600;font-size:14px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;padding:0 6px}',
      '.bccf-msg{display:flex;gap:8px;align-items:flex-start;margin-top:10px;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.35}',
      '.bccf-msg i{font-size:18px;flex:none}.bccf-msg.er{background:#fef2f2;color:#b91c1c}.bccf-msg.av{background:#fef3c7;color:#92400e}',
      '.bccf-cargando{display:flex;align-items:center;gap:10px;padding:18px 4px;color:#64748b;font-size:14px}',
      '.bccf-spin{width:18px;height:18px;border-radius:50%;border:2px solid #cbd5e1;border-top-color:#1d4ed8;animation:bccfR .8s linear infinite}@keyframes bccfR{to{transform:rotate(360deg)}}',
      '.bccf-vacio{text-align:center;color:#64748b;font-size:14px;padding:22px 8px 8px}.bccf-vacio i{display:block;font-size:40px;color:#cbd5e1;margin-bottom:6px}',
      '.bccf-pie{flex:none;padding:12px 18px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid rgba(15,23,42,.08);background:#fff;border-radius:0;box-shadow:0 -8px 20px rgba(15,23,42,.06)}',
      '.bccf-tot{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}.bccf-tot span{color:#475569;font-size:13px}.bccf-tot b{font-size:26px;font-variant-numeric:tabular-nums}',
      '.bccf-pri{width:100%;min-height:54px;border:0;border-radius:999px;background:#e4572e;color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 8px 20px rgba(228,87,46,.3);transition:opacity .15s}',
      '.bccf-pri[disabled]{opacity:.45;cursor:not-allowed;box-shadow:none}',
      '.bccf-nota{display:flex;gap:6px;align-items:center;justify-content:center;margin-top:8px;color:#64748b;font-size:12px;text-align:center}',
      '.bccf-info{border:0;background:transparent;color:#64748b;min-width:44px;min-height:44px;margin:-12px -10px;cursor:pointer;font-size:16px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function cerrar() {
    var f = document.getElementById('bcCajaFondo'); if (f) f.remove();
    document.removeEventListener('keydown', escTecla);
  }
  // Teclado (PC): Esc cierra · F2 vuelve al número de prefactura · Alt+1/2/3 forma de pago · Ctrl+Enter factura.
  function escTecla(e) {
    if (!document.getElementById('bcCajaFondo')) return;
    var enCampo = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (e.key === 'Escape') { if (enCampo) { e.target.blur(); return; } cerrar(); return; }
    if (e.key === 'F2') { e.preventDefault(); var i = document.getElementById('bccfPref'); if (i) { i.focus(); i.select(); } return; }
    var dig = /^Digit([1-4])$/.exec(e.code || '');
    if (e.altKey && dig && !enCampo) { e.preventDefault(); var b = document.querySelector('.bccf-pago[data-i="0"] .bccf-seg button[data-f="' + FORMAS[Number(dig[1]) - 1][0] + '"]'); if (b) b.click(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { var f = document.getElementById('bccfFacturar'); if (f && !f.disabled) { e.preventDefault(); f.click(); } }
  }
  function pintarLadoVacio() {
    var l = document.getElementById('bccfLado'); if (!l) return;
    l.innerHTML = '<div class="solo-pc"><div style="font-size:15px;font-weight:700;margin-bottom:4px">Cobro</div>' +
      '<ol class="bccf-pasos"><li><b>1</b>Escanee o escriba la prefactura</li><li><b>2</b>Escanee el IMEI de cada equipo</li><li><b>3</b>Elija la forma de pago</li><li><b>4</b>Facturar</li></ol>' +
      '<div class="bccf-nota" style="justify-content:flex-start;margin-top:16px"><i class="ti ti-keyboard"></i>F2 prefactura · Alt+1–4 forma de pago · Ctrl+Enter facturar</div></div>';
  }

  function abrir() {
    if (!puede()) { if (typeof toast === 'function') toast('Necesita el permiso «Facturar prefacturas (cajera)».', 'error'); return; }
    css(); cerrar();
    ESTADO = { pref: '', forma: 'efectivo', imeis: [], pagos: null, ultimo: null, ocupado: false, pendiente: false };
    var f = document.createElement('div'); f.className = 'bccf-fondo'; f.id = 'bcCajaFondo';
    f.addEventListener('click', function (e) { if (e.target === f) cerrar(); });
    f.innerHTML = '<div class="bccf-hoja" role="dialog" aria-modal="true" aria-labelledby="bccfTitulo">' +
      '<div class="bccf-asa"></div>' +
      '<div class="bccf-tb"><div class="bccf-ico"><i class="ti ti-receipt"></i></div><h3 id="bccfTitulo">Facturar</h3>' +
      '<span class="bccf-pill bccf-am" title="Versión de prueba: no envía nada a Info Plus ni gasta comprobante">Prueba</span>' +
      '<button type="button" class="bccf-x" aria-label="Cerrar" id="bccfCerrar"><i class="ti ti-x"></i></button></div>' +
      '<div class="bccf-main"><div class="bccf-izq">' +
      '<label class="bccf-campo" for="bccfPref"><i class="ti ti-file-invoice"></i>' +
      '<input id="bccfPref" inputmode="numeric" autocomplete="off" placeholder="Número de prefactura" aria-label="Número de prefactura">' +
      '<button type="button" class="bccf-scan" id="bccfBuscar" aria-label="Buscar prefactura"><i class="ti ti-search"></i></button></label>' +
      '<div id="bccfCuerpo"><div class="bccf-vacio"><i class="ti ti-receipt-2"></i>Escriba o escanee el número de la prefactura.</div></div>' +
      '</div><div class="bccf-der"><div id="bccfLado"></div></div></div><div id="bccfPie"></div></div>';
    document.body.appendChild(f);
    document.getElementById('bccfCerrar').onclick = cerrar;
    var inp = document.getElementById('bccfPref');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); buscar(); } });
    document.getElementById('bccfBuscar').onclick = buscar;
    document.addEventListener('keydown', escTecla);
    pintarLadoVacio();
    pintarPie(null);
    setTimeout(function () { inp.focus(); }, 60);
  }

  function buscar() {
    var v = String((document.getElementById('bccfPref') || {}).value || '').replace(/\D/g, '');
    if (!v) { pintarError('Escriba el número de la prefactura.'); return; }
    if (v !== ESTADO.pref) { ESTADO.imeis = []; ESTADO.forma = 'efectivo'; ESTADO.pagos = null; ESTADO.ultimo = null; }
    ESTADO.pref = v; preparar();
  }

  function preparar() {
    // Si ya hay una consulta en camino, se repite al volver (con lo último que tocó la cajera) en vez de perder el cambio.
    if (ESTADO.ocupado) { ESTADO.pendiente = true; return; }
    var est = ESTADO; est.ocupado = true; est.pendiente = false;
    var cuerpo = document.getElementById('bccfCuerpo');
    if (cuerpo && !ESTADO.ultimo) cuerpo.innerHTML = '<div class="bccf-cargando" role="status"><span class="bccf-spin"></span>Leyendo la prefactura en Info Plus…</div>';
    var bp = document.getElementById('bccfFacturar'); if (bp) bp.disabled = true;
    var cli = window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null);
    if (!cli) { est.ocupado = false; pintarError('No hay conexión con el sistema.'); return; }
    // Respuesta vieja (se cerró la ventana o la cajera cambió algo mientras tanto): no se pinta.
    var vigente = function () { if (est !== ESTADO) return false; est.ocupado = false; if (est.pendiente) { preparar(); return false; } return true; };
    cli.functions.invoke('infoplus-factura-preparar', { body: { codprefactura: est.pref, forma: est.forma, imeis: est.imeis.slice(), pagos: est.pagos } })
      .then(function (r) {
        if (!vigente()) return;
        var d = r && r.data;
        if (!d && r && r.error && r.error.context && typeof r.error.context.json === 'function') {
          return r.error.context.json().then(function (j) { pintarError((j && j.error) || 'No se pudo preparar la factura.'); }, function () { pintarError('No se pudo preparar la factura.'); });
        }
        if (!d || !d.ok) { pintarError((d && d.error) || 'No se pudo preparar la factura.'); return; }
        // Los pagos se quedan como los tiene la cajera; del servidor solo se toman la primera vez.
        ESTADO.ultimo = d; if (!ESTADO.pagos) ESTADO.pagos = (d.pagos || []).map(function (x) { return { forma: x.forma, monto: x.monto, cuenta: x.cuenta || '', referencia: x.referencia || '', detalle: x.detalle || '' }; }); pintar(d);
      }, function () { if (!vigente()) return; pintarError('No se pudo conectar. Intente de nuevo.'); });
  }

  function pintarError(msg) {
    ESTADO.ultimo = null;
    var c = document.getElementById('bccfCuerpo');
    if (c) c.innerHTML = '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(msg) + '</span></div>';
    pintarLadoVacio();
    pintarPie(null);
  }

  function pintarPie(d) {
    var p = document.getElementById('bccfPie'); if (!p) return;
    var total = d ? d.resumen.total : 0, listo = !!(d && d.listo);
    p.className = 'bccf-pie';
    p.innerHTML = '<div class="bccf-tot"><span>Total a cobrar</span><b' + (d ? '>' + rd(total, true) : ' style="color:#cbd5e1">RD$ 0.00') + '</b></div>' +
      '<button type="button" class="bccf-pri" id="bccfFacturar" ' + (listo ? '' : 'disabled') + '><i class="ti ti-check"></i>Facturar<span class="bccf-kbd">Ctrl+Enter</span></button>' +
      '<div class="bccf-nota"><i class="ti ti-info-circle"></i>El comprobante (NCF) lo pone Info Plus. Mientras el envío esté apagado, facture en Info Plus.</div>';
    // 01-dic-2026 · Paso 2: el botón llama al envío real (infoplus-factura-enviar). El servidor lo tiene APAGADO hasta
    // que Dagoberto confirme y el dueño apruebe la primera factura; mientras tanto contesta «apagado» y no guarda nada.
    var bf = document.getElementById('bccfFacturar');
    bf.onclick = function () {
      if (bf.disabled || !ESTADO.ultimo || !ESTADO.ultimo.listo) return;
      enviar(false);
    };
    function enviar(confirmarRef) {
      var cli = window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null);
      if (!cli) return;
      bf.disabled = true; var txt = bf.innerHTML; bf.innerHTML = '<span class="bccf-spin"></span>Enviando…';
      var aviso = function (m, tipo) { if (typeof toast === 'function') toast(m, tipo); };
      cli.functions.invoke('infoplus-factura-enviar', { body: { codprefactura: ESTADO.pref, forma: ESTADO.forma, imeis: ESTADO.imeis.slice(), pagos: ESTADO.pagos, confirmar_referencia: !!confirmarRef } })
        .then(function (r) {
          var leer = (r && r.data) ? Promise.resolve(r.data) : (r && r.error && r.error.context && typeof r.error.context.json === 'function' ? r.error.context.json() : Promise.resolve(null));
          return leer.then(function (j) {
            bf.innerHTML = txt;
            if (j && j.ok && j.enviado) { aviso('Factura ' + (j.codfactura || '') + ' creada en Info Plus.', 'success'); cerrar(); return; }
            if (j && j.confirmar === 'referencia') { if (window.confirm(j.error + '\n\n¿Es la misma transferencia?')) { enviar(true); return; } bf.disabled = false; return; }
            aviso((j && j.error) || 'No se pudo enviar la factura.', j && j.apagado ? 'info' : 'error');
            bf.disabled = !!(j && j.dudosa);
            if (!(j && j.dudosa)) bf.disabled = false;
          });
        }, function () { bf.innerHTML = txt; bf.disabled = false; aviso('No se pudo conectar. Intente de nuevo.', 'error'); });
    }
  }

  function pintar(d) {
    var c = document.getElementById('bccfCuerpo'); if (!c) return;
    var s = d.resumen || {}, lineas = d.lineas || [], faltan = d.faltan_imeis || [];
    var tipo = s.nivel === 2 ? '<span class="bccf-pill bccf-mo">Por mayor</span>' : '<span class="bccf-pill bccf-az">Cliente final</span>';
    var vend = s.vendedor_nombre ? nombreCorto(s.vendedor_nombre) : ('Empleado ' + s.vendedor);
    var h = '<div class="bccf-card bccf-vend"><div class="bccf-av" aria-hidden="true">' + esc(iniciales(s.vendedor_nombre || s.vendedor)) + '</div>' +
      '<div class="t"><b>' + esc(vend) + '</b><span>Vendedor · ' + esc(s.tienda) + ' · #' + esc(s.codprefactura) + '</span></div>' + tipo + '</div>';
    if (s.cliente && String(s.cliente) !== '1') h += '<div class="bccf-nota" style="justify-content:flex-start;margin:8px 2px 0"><i class="ti ti-user"></i>Cliente: ' + esc(titulo(s.cliente_nombre || s.cliente)) + '</div>';

    // Artículos
    var imeisUsados = (d.imeis || []).slice();
    h += '<div class="bccf-card bccf-lst"><div class="bccf-th"><span></span><span>Artículo</span><span>Cant.</span><span>Precio</span><span>Importe</span></div>';
    var unidades = 0, equipos = 0;
    lineas.forEach(function (l) {
      unidades += Number(l.cantidad || 0); if (l.serial) equipos += Number(l.cantidad || 0);
      var extra = '';
      if (l.serial) {
        var n = Number(l.cantidad || 1), puestos = [];
        for (var k = 0; k < n && imeisUsados.length; k++) puestos.push(imeisUsados.shift());
        extra = puestos.map(function (im) { return '<span class="bccf-pill bccf-ok" style="height:22px">IMEI ···' + esc(String(im).slice(-4)) + '</span>'; }).join('');
        if (puestos.length < n) extra += '<span class="bccf-pill bccf-am" style="height:22px">Falta IMEI</span>';
      } else if (Number(l.precio) === 0) extra = 'Regalo';
      h += '<div class="bccf-it"><div class="ic"><i class="ti ' + icono(l) + '"></i></div>' +
        '<div class="d">' + (Number(l.cantidad) > 1 ? '<b class="qm">' + esc(l.cantidad) + ' × </b>' : '') + esc(titulo(l.descripcion || l.codarticulo)) + (extra ? '<small>' + extra + '</small>' : '') + '</div>' +
        '<div class="q">' + esc(l.cantidad) + '</div><div class="pu">' + rd(l.precio) + '</div>' +
        '<div class="m">' + rd(Number(l.precio) * Number(l.cantidad)) + '</div></div>';
    });
    h += '</div><div class="bccf-res"><span>' + unidades + (unidades === 1 ? ' artículo' : ' artículos') + '</span>' + (equipos ? '<span>· ' + equipos + (equipos === 1 ? ' equipo con IMEI' : ' equipos con IMEI') + '</span>' : '') + '<span>· Prefactura del ' + esc(String(s.fecha_prefactura || '').slice(0, 10)) + '</span></div>';
    var izq = h; h = '<div class="solo-pc" style="font-size:15px;font-weight:700;margin-bottom:2px">Cobro</div>';

    // IMEI: solo cuando hace falta o ya hay alguno puesto
    if (faltan.length || ESTADO.imeis.length) {
      h += '<div class="bccf-imei' + (faltan.length ? '' : ' listo') + '">';
      if (faltan.length) h += '<div class="lb"><i class="ti ti-barcode"></i>Escanee el IMEI de: ' + esc(faltan.map(function (x) { return titulo(x.descripcion || x.codarticulo) + (x.faltan > 1 ? ' (' + x.faltan + ')' : ''); }).join(', ')) + '</div>';
      else h += '<div class="lb" style="color:#15803d"><i class="ti ti-circle-check"></i>Equipos listos</div>';
      if (faltan.length) h += '<label class="bccf-campo" for="bccfImei"><i class="ti ti-scan"></i><input id="bccfImei" inputmode="numeric" autocomplete="off" placeholder="Escanee el IMEI" aria-label="IMEI">' +
        '<button type="button" class="bccf-scan" id="bccfImeiAdd" aria-label="Agregar IMEI">Agregar</button></label>';
      if (ESTADO.imeis.length) {
        h += '<div class="bccf-chips">';
        ESTADO.imeis.forEach(function (im, i) { h += '<span class="bccf-chip">' + esc(im) + '<button type="button" aria-label="Quitar IMEI ' + esc(im) + '" data-i="' + i + '"><i class="ti ti-x"></i></button></span>'; });
        h += '</div>';
      }
      h += '</div>';
    }

    // Forma de pago (una o varias; cada transferencia con banco y referencia)
    h += pagosHtml(d);

    (d.errores || []).forEach(function (e) { h += '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(e) + '</span></div>'; });
    (d.avisos || []).forEach(function (a) { h += '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>' + esc(a) + '</span></div>'; });
    if (d.aviso_fijo) h += '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>Confirme en Info Plus que esta prefactura no está facturada.</span>' +
      '<button type="button" class="bccf-info" aria-label="Más información" title="' + esc(d.aviso_fijo) + '" onclick="if(typeof toast===\'function\')toast(this.title,\'info\')"><i class="ti ti-info-circle"></i></button></div>';
    c.innerHTML = izq;
    var lado = document.getElementById('bccfLado'); if (lado) lado.innerHTML = h;
    pintarPie(d);
    c = document.getElementById('bcCajaFondo');

    var ii = document.getElementById('bccfImei');
    if (ii) {
      var add = function () { var v = String(ii.value || '').replace(/\D/g, ''); if (v.length < 14) { ii.focus(); return; } if (ESTADO.imeis.indexOf(v) < 0) ESTADO.imeis.push(v); preparar(); };
      ii.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      document.getElementById('bccfImeiAdd').onclick = add;
      setTimeout(function () { ii.focus(); }, 30);
    } else if (d.listo) { var fb = document.getElementById('bccfFacturar'); if (fb && window.matchMedia('(min-width:1024px)').matches) setTimeout(function () { fb.focus(); }, 30); }
    Array.prototype.forEach.call(c.querySelectorAll('.bccf-chip button'), function (b) { b.onclick = function () { ESTADO.imeis.splice(Number(b.getAttribute('data-i')), 1); preparar(); }; });
    enlazarPagos(c);
  }

  // ---- Pagos ----
  function sumaPagos() { return (ESTADO.pagos || []).reduce(function (a, x) { return a + (Number(x.monto) || 0); }, 0); }
  function pagosHtml(d) {
    var total = Number(d.resumen.total || 0), cuentas = d.cuentas || [], pagos = ESTADO.pagos || [];
    var h = '<div class="bccf-lb2">Forma de pago</div>';
    pagos.forEach(function (x, i) {
      h += '<div class="bccf-pago" data-i="' + i + '">';
      h += '<div class="bccf-seg" role="group" aria-label="Forma del pago ' + (i + 1) + '">';
      FORMAS.forEach(function (fp, k) { h += '<button type="button" data-f="' + fp[0] + '" aria-pressed="' + (x.forma === fp[0]) + '"' + (i === 0 ? ' title="Alt+' + (k + 1) + '"' : '') + '><i class="ti ' + fp[2] + '"></i>' + fp[1] + '</button>'; });
      h += '</div><div class="bccf-fila2"><label class="bccf-campo bccf-monto"><span>RD$</span><input inputmode="decimal" autocomplete="off" aria-label="Monto del pago ' + (i + 1) + '" data-k="monto" value="' + (x.monto ? Number(x.monto).toFixed(2) : '') + '"></label>' +
        (pagos.length > 1 ? '<button type="button" class="bccf-x bccf-quitar" aria-label="Quitar pago ' + (i + 1) + '"><i class="ti ti-trash"></i></button>' : '') + '</div>';
      if (x.forma === 'transferencia') {
        h += '<div class="bccf-bancos" role="group" aria-label="Banco donde entró">';
        cuentas.forEach(function (c) { h += '<button type="button" data-c="' + esc(c.id) + '" aria-pressed="' + (x.cuenta === c.id) + '"><i class="ti ti-building-bank"></i>' + esc(c.etiqueta) + '</button>'; });
        if (!cuentas.length) h += '<span class="bccf-nota">No se pudo leer la lista de bancos.</span>';
        h += '</div><label class="bccf-campo"><i class="ti ti-hash"></i><input autocomplete="off" placeholder="Número de referencia" aria-label="Número de referencia" data-k="referencia" value="' + esc(x.referencia || '') + '"></label>';
      }
      if (x.forma === 'equipo') h += '<label class="bccf-campo"><i class="ti ti-device-mobile"></i><input autocomplete="off" placeholder="Equipo recibido (modelo o IMEI)" aria-label="Equipo recibido" data-k="detalle" value="' + esc(x.detalle || '') + '"></label>';
      h += '</div>';
    });
    var falta = Math.round((total - sumaPagos()) * 100) / 100;
    h += '<div class="bccf-cuadre"><span id="bccfFalta" class="' + (Math.abs(falta) < 0.01 ? 'ok' : 'mal') + '">' + (Math.abs(falta) < 0.01 ? '<i class="ti ti-circle-check"></i> Pago completo' : (falta > 0 ? 'Falta ' + rd(falta, true) : 'Sobra ' + rd(-falta, true))) + '</span>' +
      (pagos.length < 4 ? '<button type="button" class="bccf-otro" id="bccfOtroPago"><i class="ti ti-plus"></i>Dividir pago</button>' : '') + '</div>';
    return h;
  }
  var _tPagos = null;
  // Cualquier cambio apaga «Facturar» hasta que el servidor vuelva a revisar.
  function sucio() { var bf = document.getElementById('bccfFacturar'); if (bf) bf.disabled = true; }
  function validarPagos() { sucio(); clearTimeout(_tPagos); _tPagos = setTimeout(preparar, 350); }
  function enlazarPagos(raiz) {
    Array.prototype.forEach.call(raiz.querySelectorAll('.bccf-pago'), function (fila) {
      var i = Number(fila.getAttribute('data-i')), x = ESTADO.pagos[i];
      Array.prototype.forEach.call(fila.querySelectorAll('.bccf-seg button'), function (b) { b.onclick = function () { var f = b.getAttribute('data-f'); if (x.forma === f) return; x.forma = f; if (i === 0) ESTADO.forma = f; validarPagos(); }; });
      Array.prototype.forEach.call(fila.querySelectorAll('.bccf-bancos button'), function (b) { b.onclick = function () { x.cuenta = b.getAttribute('data-c'); validarPagos(); }; });
      Array.prototype.forEach.call(fila.querySelectorAll('input[data-k]'), function (inp) {
        var k = inp.getAttribute('data-k');
        inp.addEventListener('input', function () {
          x[k] = k === 'monto' ? Number(String(inp.value).replace(/[^\d.]/g, '')) || 0 : inp.value; sucio();
          if (k === 'monto') { var el = document.getElementById('bccfFalta'), tot = Number(ESTADO.ultimo.resumen.total || 0), fl = Math.round((tot - sumaPagos()) * 100) / 100; if (el) { el.className = Math.abs(fl) < 0.01 ? 'ok' : 'mal'; el.innerHTML = Math.abs(fl) < 0.01 ? '<i class="ti ti-circle-check"></i> Pago completo' : (fl > 0 ? 'Falta ' + rd(fl, true) : 'Sobra ' + rd(-fl, true)); } var bf = document.getElementById('bccfFacturar'); if (bf) bf.disabled = true; }
        });
        inp.addEventListener('change', validarPagos);
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      });
      var q = fila.querySelector('.bccf-quitar'); if (q) q.onclick = function () { ESTADO.pagos.splice(i, 1); Array.prototype.forEach.call(document.querySelectorAll('.bccf-quitar'), function (z) { z.disabled = true; }); validarPagos(); };
    });
    var otro = document.getElementById('bccfOtroPago');
    if (otro) otro.onclick = function () {
      var tot = Number(ESTADO.ultimo.resumen.total || 0), fl = Math.round((tot - sumaPagos()) * 100) / 100;
      if (fl <= 0 && ESTADO.pagos.length) { var last = ESTADO.pagos[ESTADO.pagos.length - 1]; var mitad = Math.round(last.monto / 2 * 100) / 100; last.monto = Math.round((last.monto - mitad) * 100) / 100; fl = mitad; }
      ESTADO.pagos.push({ forma: 'transferencia', monto: fl, cuenta: '', referencia: '', detalle: '' });
      validarPagos();
    };
  }

  // Botón en Mi Trabajo, al lado de «Actualizar» (solo cajeras con el permiso, o administrador).
  function boton() {
    if (!puede()) return;
    var mt = document.querySelector('#v-miTrabajo > div > h2');
    if (!mt || document.getElementById('bccfAbrir')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'bccfAbrir'; b.className = 'bces-btn';
    b.style.cssText = 'margin-left:8px;font-size:13px;text-transform:none;letter-spacing:normal;white-space:nowrap;min-height:44px';
    b.innerHTML = '<i class="ti ti-receipt"></i> Facturar'; b.setAttribute('aria-label', 'Facturar una prefactura');
    b.onclick = abrir;
    mt.parentNode.insertBefore(b, mt.nextSibling);
  }
  window.abrirCajaFactura = abrir;
  setInterval(boton, 1500);
  document.addEventListener('DOMContentLoaded', boton);
})();
