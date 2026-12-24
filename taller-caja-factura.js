/* taller-caja-factura.js · 30-nov-2026
   Pantalla «Facturar» de la barra lateral, igual que Prefactura (dueño, 23-dic-2026). Antes era un botón en Mi trabajo.
   Para la cajera (opción A del dueño: «la cajera cobra lo que ya está»), Navarrete primero.
   Arma la factura con infoplus-factura-preparar. Enviarla es infoplus-factura-enviar: apagado, salvo la prueba del dueño.
   Pasos: 1) pendiente de la lista o número  2) se lee de Info Plus  3) IMEI de cada equipo  4) forma de pago  5) facturar.
   23-dic-2026 (dueño): lista de pendientes, no deja seguir si ya está facturada, el pago empieza vacío, recibido y devuelta.
   Sin «Tarjeta»: el dueño no recibe pagos con tarjeta desde septiembre (el servidor la sigue aceptando).
   La cajera no cambia precios: salen de la prefactura. Con «ventas_facturar_precio» o administrador sale «Cambiar» (precio,
   nivel, agregar artículo o regalo); el servidor lo vuelve a revisar y anota quién cambió qué.
   Solo con el permiso «Facturar prefacturas (cajera)» (ventas_facturar) o administrador; el servidor lo vuelve a revisar.
   Apagar: localStorage.bc_caja_off = '1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_caja_off') === '1') return; } catch (_e) { /* sin almacenamiento */ }

  var PERMISO = 'ventas_facturar';
  var ENCENDIDO = false;   // pasa a true en la misma publicación en que el dueño apruebe el envío real (INFOPLUS_FACTURA_ENVIO)
  var ESTADO = nuevo('');
  var FORMAS = [['efectivo', 'Efectivo', 'ti-cash'], ['transferencia', 'Transf.', 'ti-building-bank'], ['deposito', 'Depósito', 'ti-cash-banknote'], ['equipo', 'Equipo', 'ti-device-mobile-down']];

  function nuevo(pref) { return { pref: pref, imeis: null, enMano: [], pagos: [], recibido: null, revisada: false, cambios: { nivel: null, precios: {}, extra: [] }, editando: false, edicion: 0, enviada: 0, ultimo: null, ocupado: false, pendiente: false }; }
  function cliente() { return window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null); }
  // Respuesta de una función del servidor: también lee el cuerpo cuando contesta con error.
  function leerResp(r) { return (r && r.data) ? Promise.resolve(r.data) : (r && r.error && r.error.context && typeof r.error.context.json === 'function' ? r.error.context.json().catch(function () { return null; }) : Promise.resolve(null)); }
  function puede() {
    try { return typeof tienePermiso === 'function' && tienePermiso(PERMISO); } catch (_e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rd(n) { return 'RD$ ' + Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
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
      '#modalConfirm{z-index:10001!important}',   // la confirmación va encima de esta pantalla
      // Vista propia del taller (dueño, 23-dic-2026). Las medidas salen del ancho de la vista, no de la ventana: la barra lateral cuenta.
      '.bccf-fondo{container:bccf/inline-size}',
      '.bccf-hoja{position:relative;width:100%;max-width:620px;margin:0 auto;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}',
      '.bccf-hoja,.bccf-hoja *{box-sizing:border-box}',
      '.bccf-izq{container:izq/inline-size}',
      '.bccf-nav{padding:0}.bccf-izq{padding:0 0 4px}.bccf-hoja.con-pref :is(#bccfLista,#bccfTabs){display:none}.bccf-hoja.ver-hechas .bccf-pie{display:none}#bccfTabs{margin:0 0 12px;flex:none}.bccf-der{padding:0 0 12px}#bccfLado:empty{display:none}',
      '.bccf-th+.bccf-it{border-top:0}.bccf-th{display:none}.bccf-it .q,.bccf-it .pu,.solo-pc,.bccf-kbd{display:none}',
      '.bccf-pasos{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:10px}.bccf-pasos li{display:flex;gap:10px;align-items:center;font-size:14px;color:#475569}.bccf-pasos b{width:28px;height:28px;border-radius:50%;background:#fff;border:1px solid rgba(15,23,42,.1);display:grid;place-items:center;font-size:13px;color:#0f172a;flex:none}',
      '.bccf-res{display:flex;gap:8px;flex-wrap:wrap;margin:10px 2px 0;color:#64748b;font-size:13px}',
      '@container bccf (min-width:940px){',
      ' .bccf-hoja{--lado:clamp(372px,30cqi,400px);max-width:none;display:flex;flex-direction:column;overflow:hidden;height:max(520px,calc(100dvh - var(--bccf-y,94px)));background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:24px}',
      ' .bccf-hoja .bccf-main{display:grid;flex:1;min-height:0;grid-template-columns:clamp(236px,24cqi,340px) minmax(0,1fr) var(--lado);overflow:hidden}',
      ' .bccf-hoja.con-pref #bccfTabs{display:flex}.bccf-hoja .bccf-nav{display:flex;flex-direction:column;min-height:0;padding:14px 14px 0;border-right:1px solid rgba(15,23,42,.08);background:rgba(248,250,252,.75)}.bccf-hoja #bccfLista,.bccf-hoja.con-pref #bccfLista{display:block;flex:1;min-height:0;overflow:auto;margin:0 -4px;padding:0 4px}.bccf-hoja .bccf-nav .bccf-campo{margin-top:0;flex:none}.bccf-hoja .bccf-volver{display:none}.bccf-hoja .bccf-pe[aria-current="true"]{background:rgba(59,130,246,.12);box-shadow:inset 3px 0 0 #1d4ed8}.bccf-hoja .bccf-pe .d b,.bccf-hoja .bccf-pe .d span.l{white-space:normal}',
      ' .bccf-hoja .bccf-izq{overflow:auto;padding:16px}',
      ' .bccf-hoja .bccf-der{display:flex;flex-direction:column;min-height:0;border-left:1px solid rgba(15,23,42,.08);background:rgba(248,250,252,.75);padding:0;border-radius:0 0 24px 0}',
      ' .bccf-hoja #bccfLado{flex:1;overflow:auto;padding:16px 20px}.bccf-hoja #bccfLado:empty{display:block}',
      ' .bccf-hoja .bccf-pie{position:absolute;right:0;bottom:0;width:var(--lado);border-left:1px solid rgba(15,23,42,.08);border-radius:0 0 24px 0;padding:14px 20px 18px;box-shadow:none}',
      ' .bccf-hoja .bccf-der{padding-bottom:190px}',
      ' .solo-pc{display:block}.bccf-kbd{display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:6px;background:rgba(15,23,42,.06);color:#64748b;font-size:11px;font-weight:600;margin-left:6px}',
      ' .bccf-hoja .bccf-pri .bccf-kbd{background:rgba(255,255,255,.22);color:#fff}',
      ' .bccf-hoja .bccf-vend{padding:14px 16px}.bccf-hoja .bccf-campo{margin-top:0}',
      '}',
      '@container izq (min-width:560px){',
      ' .bccf-hoja .bccf-th{display:grid;grid-template-columns:36px minmax(0,1fr) 44px 104px 112px;gap:10px;padding:10px 14px;font-size:12px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:#94a3b8;border-bottom:1px solid rgba(15,23,42,.06)}',
      ' .bccf-hoja .bccf-th span:nth-child(n+3){text-align:right}',
      ' .bccf-hoja .bccf-it{display:grid;grid-template-columns:36px minmax(0,1fr) 44px 104px 112px;gap:10px;padding:10px 14px;min-height:60px}',
      ' .bccf-it:hover{background:rgba(59,130,246,.05)}',
      ' .bccf-hoja .bccf-it .q,.bccf-hoja .bccf-it .pu{display:block;text-align:right;font-size:14px;color:#475569;font-variant-numeric:tabular-nums}.bccf-hoja .bccf-it .m{text-align:right;font-size:15px}',
      ' .bccf-hoja .bccf-it .qm{display:none}',
      '}',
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
      ':is(.bccf-seg,.bccf-tabs){display:flex;background:#f1f5f9;border-radius:14px;padding:4px;margin-top:12px}',
      ':is(.bccf-seg,.bccf-tabs) button{flex:1;min-height:44px;border:0;border-radius:11px;background:transparent;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:600;color:#475569;cursor:pointer;transition:background .15s,box-shadow .15s}',
      ':is(.bccf-seg,.bccf-tabs) button[aria-pressed="true"]{background:#fff;color:#0f172a;box-shadow:0 2px 8px rgba(15,23,42,.12)}',
      '.bccf-lb2{font-size:13px;font-weight:600;color:#475569;margin:14px 2px 6px}',
      '.bccf-pago{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:16px;padding:8px;margin-bottom:8px}.bccf-pago .bccf-seg{margin-top:0}',
      '.bccf-pago .bccf-seg button{font-size:13px;gap:4px;padding:0 4px}',
      '.bccf-fila2{display:flex;gap:8px;align-items:center;margin-top:8px}.bccf-fila2 .bccf-campo{flex:1;margin:0}',
      '.bccf-monto span{color:#64748b;font-weight:600;font-size:15px}.bccf-monto input{text-align:right}',
      '.bccf-pago .bccf-campo{margin:8px 0 0;min-height:50px}.bccf-pago .bccf-campo input{height:48px;font-size:16px}',
      '.bccf-bancos{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}',
      '.bccf-bancos button{min-height:44px;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:#fff;font-size:13px;font-weight:600;color:#334155;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;padding:0 6px}',
      '.bccf-bancos button[aria-pressed="true"]{border-color:#1d4ed8;background:rgba(59,130,246,.1);color:#1d4ed8;box-shadow:0 0 0 3px rgba(59,130,246,.14)}',
      '.bccf-conf{width:100%;min-height:48px;margin-top:8px;border:1px solid rgba(15,23,42,.12);border-radius:12px;background:#fff;display:flex;align-items:center;gap:10px;padding:0 14px;font-size:15px;font-weight:600;color:#334155;cursor:pointer}.bccf-conf i{font-size:22px;color:#94a3b8}.bccf-conf[aria-checked="true"]{border-color:#86efac;background:#f0fdf4;color:#15803d}.bccf-conf[aria-checked="true"] i{color:#15803d}',
      '.bccf-pide{display:flex;gap:6px;align-items:center;margin:0 2px 8px;font-size:14px;font-weight:600;color:#b45309}',
      '.bccf-cuadre{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 2px 0}',
      '.bccf-cuadre span{font-size:14px;font-weight:700;display:inline-flex;gap:6px;align-items:center}.bccf-cuadre .ok{color:#15803d}.bccf-cuadre .mal{color:#b45309}',
      '.bccf-otro{min-height:44px;border:0;background:transparent;color:#1d4ed8;font-weight:600;font-size:14px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;padding:0 6px}',
      '.bccf-msg{display:flex;gap:8px;align-items:flex-start;margin-top:10px;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.35}',
      '.bccf-msg i{font-size:18px;flex:none}.bccf-msg.er{background:#fef2f2;color:#b91c1c}.bccf-msg.av{background:#fef3c7;color:#92400e}',
      '.bccf-cargando{display:flex;align-items:center;gap:10px;padding:18px 4px;color:#64748b;font-size:14px}',
      '.bccf-spin{width:18px;height:18px;border-radius:50%;border:2px solid #cbd5e1;border-top-color:#1d4ed8;animation:bccfR .8s linear infinite}@keyframes bccfR{to{transform:rotate(360deg)}}',
      '.bccf-vacio{text-align:center;color:#64748b;font-size:14px;padding:22px 8px 8px}.bccf-vacio i{display:block;font-size:40px;color:#cbd5e1;margin-bottom:6px}',
      '.bccf-pie{position:sticky;bottom:0;z-index:2;padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));border:1px solid rgba(15,23,42,.08);background:#fff;border-radius:20px;box-shadow:0 -8px 20px rgba(15,23,42,.06)}',
      '.bccf-tot{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}.bccf-tot span{color:#475569;font-size:13px}.bccf-cobra{display:block;font-size:13px;font-weight:700;color:#0f172a}.bccf-tot span{min-width:0}.bccf-tot b{white-space:nowrap;flex:none;font-size:26px;font-variant-numeric:tabular-nums}',
      '.bccf-pri{width:100%;min-height:54px;border:0;border-radius:999px;background:#e4572e;color:#fff;display:flex;align-items:center;justify-content:center;gap:8px;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 8px 20px rgba(228,87,46,.3);transition:opacity .15s}',
      '.bccf-pri.bccf-es{margin-top:10px;background:#1d4ed8;box-shadow:0 8px 20px rgba(29,78,216,.26)}.bccf-rev button.bccf-sec{background:#fff;color:#92400e;border:1px solid rgba(146,64,14,.28)}',
      '.bccf-pri[disabled]{opacity:.45;cursor:not-allowed;box-shadow:none}',
      '.bccf-nota{display:flex;gap:6px;align-items:center;justify-content:center;margin-top:8px;color:#64748b;font-size:12px;text-align:center}',
      '.bccf-lh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:4px 2px 6px;font-size:15px;font-weight:700}.bccf-lh small{font-size:13px;font-weight:600;color:#64748b;margin-left:6px}',
      '.bccf-lh button,.bccf-volver{min-height:44px;min-width:44px;border:0;background:transparent;color:#1d4ed8;font-size:14px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;padding:0 6px}',
      '.bccf-volver{margin:-6px 0 2px -6px}',
      '.bccf-pe{width:100%;text-align:left;font:inherit;color:inherit;display:flex;align-items:center;gap:10px;min-height:64px;padding:10px 12px;border:0;border-top:1px solid rgba(15,23,42,.06);background:transparent;cursor:pointer}.bccf-pe:first-child{border-top:0}',
      '.bccf-pe:hover{background:rgba(59,130,246,.05)}.bccf-pe:active{background:rgba(59,130,246,.1)}.bccf-pe:focus-visible,.bccf-lh button:focus-visible,.bccf-volver:focus-visible{outline:3px solid rgba(59,130,246,.5);outline-offset:-3px}',
      '.bccf-pe .d{flex:1;min-width:0}.bccf-pe .d b,.bccf-pe .d span.l{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bccf-pe .d b{font-size:15px}.bccf-pe .d span.l{font-size:13px;color:#64748b;margin-top:2px}',
      '.bccf-pe .m{text-align:right;font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.bccf-pe .m .bccf-pill{display:flex;margin-top:4px;height:22px}',
      '.bccf-ya{text-align:center;margin:12px 0;padding:22px 16px;border-radius:16px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b}.bccf-ya i{font-size:34px}.bccf-ya b{display:block;font-size:18px;margin:4px 0}.bccf-ya span{font-size:14px}',
      '.bccf-rev{margin-top:12px;padding:12px;border-radius:16px;background:#fef3c7;color:#92400e;font-size:14px}.bccf-rev b{display:block;font-size:15px}.bccf-rev button{width:100%;min-height:48px;margin-top:10px;border:0;border-radius:12px;background:#92400e;color:#fff;font-size:15px;font-weight:600;cursor:pointer}.bccf-rev .bccf-conf{background:#fff;color:#334155;border:1px solid rgba(15,23,42,.12);text-align:left;line-height:1.25;padding:8px 14px}.bccf-rev .bccf-conf i{flex:none}.bccf-rev .bccf-conf[aria-checked="true"]{background:#f0fdf4;color:#15803d;border-color:#86efac}',
      '.bccf-dev{display:flex;align-items:center;justify-content:space-between;margin:10px 4px 2px;font-size:14px;color:#475569}.bccf-dev b{font-size:20px;color:#0f172a;font-variant-numeric:tabular-nums}.bccf-dev.mal b{color:#b45309}',
      '.bccf-bill{display:flex;gap:6px;margin-top:8px}.bccf-bill button{flex:1;min-height:44px;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:#fff;font-size:14px;font-weight:600;color:#334155;cursor:pointer}',
      // Micro animación «A» (dueño, 24-dic-2026): puntos en ola mientras trabaja y un ✓ que se dibuja al terminar. Solo transform, opacity y trazo.
      '.bccf-pts{display:inline-flex;gap:5px}.bccf-pts i{width:7px;height:7px;border-radius:50%;background:currentColor;animation:bccfOla .9s cubic-bezier(.22,1,.36,1) infinite}.bccf-pts i:nth-child(2){animation-delay:.12s}.bccf-pts i:nth-child(3){animation-delay:.24s}@keyframes bccfOla{0%,60%,100%{transform:none;opacity:.55}30%{transform:translateY(-6px);opacity:1}}',
      '.bccf-conf.bccf-sig{justify-content:center;margin-top:10px;color:#1d4ed8}',
      '.bccf-pri.bccf-ocup[disabled]{opacity:1;cursor:progress}',
      '.bccf-visto{display:block;width:56px;height:56px;margin:0 auto;color:#15803d;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;animation:bccfOk .26s cubic-bezier(.34,1.56,.64,1) both}.bccf-visto path{stroke-dasharray:16;stroke-dashoffset:16;animation:bccfTrazo .32s .14s cubic-bezier(.22,1,.36,1) forwards}@keyframes bccfOk{from{transform:scale(.8);opacity:0}}@keyframes bccfTrazo{to{stroke-dashoffset:0}}',
      '@media(prefers-reduced-motion:reduce){.bccf-pts i,.bccf-visto,.bccf-visto path{animation:none}.bccf-visto path{stroke-dashoffset:0}}',
      '.bccf-fin{text-align:center;padding:26px 18px 30px}.bccf-fin>i{font-size:48px;color:#15803d}.bccf-fin b.n{display:block;font-size:22px;margin:6px 0 14px}.bccf-fin dl{display:grid;grid-template-columns:1fr auto;gap:10px 16px;text-align:left;margin:0 0 18px;font-size:15px}.bccf-fin dt{color:#64748b}.bccf-fin dd{margin:0;font-weight:700;text-align:right;font-variant-numeric:tabular-nums}',
      '.bccf-ed{padding:12px;margin-top:10px}.bccf-ed .bccf-campo{margin:0}.bccf-edl{display:grid;grid-template-columns:minmax(0,1fr) 168px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid rgba(15,23,42,.06);font-size:14px}.bccf-edl:first-of-type{border-top:0}.bccf-edl .n{display:flex;align-items:center;gap:4px;min-width:0}.bccf-edl .n span{overflow:hidden;text-overflow:ellipsis}.bccf-edl .bccf-campo{padding:0 12px;min-height:50px}.bccf-edl .bccf-campo input{font-size:16px;width:100%}',
      '.bccf-res1{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid rgba(15,23,42,.06);font-size:14px}.bccf-res1 .d{flex:1;min-width:0}.bccf-res1 .d small{display:block;color:#64748b;font-size:13px}.bccf-res1 button{min-height:44px;min-width:44px;padding:0 10px;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:#fff;font-size:13px;font-weight:600;color:#1d4ed8;cursor:pointer}',
      '.bccf-ed .bccf-seg{margin:0 0 6px}.bccf-ed .bccf-busca{margin-top:10px}.bccf-it s{color:#94a3b8;font-weight:500;font-size:13px;display:block}',
      // Los estilos generales del taller cambian botones y campos dentro de #app: aquí mandan las medidas de esta pantalla.
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pri{min-height:54px!important;font-size:16px!important}',
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pe{min-height:64px!important}#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pe[aria-current="true"]{box-shadow:inset 3px 0 0 #1d4ed8!important}',
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-campo{letter-spacing:0!important}#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-campo input{min-height:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;outline:0!important;color:#0f172a!important;font-size:16px!important}',
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pago .bccf-seg button{font-size:13px!important}#app #v-facturar#v-facturar#v-facturar#v-facturar :is(.bccf-bill button,.bccf-otro,.bccf-volver,.bccf-scan,.bccf-tabs button){font-size:14px!important}',
      '.bccf-dv{display:flex;align-items:center;gap:12px;background:#f0fdf4;border:1px solid #86efac;border-radius:14px;padding:8px 8px 8px 14px;margin-bottom:10px;color:#14532d}.bccf-dv span{flex:1;min-width:0;font-size:15px;font-weight:700}.bccf-dv small{display:block;font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bccf-dv b{font-size:22px;white-space:nowrap;font-variant-numeric:tabular-nums}.bccf-dv button{min-height:44px;padding:0 14px;border:0;border-radius:12px;background:#15803d;color:#fff;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}',
      '.bccf-info{border:0;background:transparent;color:#64748b;min-width:44px;min-height:44px;margin:-12px -10px;cursor:pointer;font-size:16px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // Teclado (PC): F2 vuelve al número de prefactura · Alt+1–3 forma de pago · Ctrl+Enter factura.
  function escTecla(e) {
    var vista = document.getElementById('v-facturar'); if (!vista || !vista.classList.contains('active') || !document.getElementById('bcCajaFondo')) return;
    var enCampo = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    var mc = document.getElementById('modalConfirm'); if (mc) { if (e.key === 'Escape') { var no = mc.querySelector('#confCancel'); if (no) no.click(); } return; }
    if (e.key === 'Escape') { if (enCampo && vista.contains(e.target)) e.target.blur(); return; }
    if (e.key === 'F2') { e.preventDefault(); var i = document.getElementById('bccfPref'); if (i) { i.focus(); i.select(); } return; }
    var dig = /^Digit([1-4])$/.exec(e.code || '');
    if (e.altKey && dig && !enCampo) { e.preventDefault(); var b = document.querySelector('.bccf-pago[data-i="0"] .bccf-seg button[data-f="' + FORMAS[Number(dig[1]) - 1][0] + '"]'); if (b) b.click(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { var f = document.getElementById('bccfFacturar'); if (f && !f.disabled) { e.preventDefault(); f.click(); } }
  }
  function pintarLadoVacio() {
    var l = document.getElementById('bccfLado'); if (!l) return;
    l.innerHTML = '<div class="solo-pc"><div style="font-size:15px;font-weight:700;margin-bottom:4px">Cobro</div>' +
      '<ol class="bccf-pasos"><li><b>1</b>Elija o escanee la prefactura</li><li><b>2</b>Escanee el IMEI de cada equipo</li><li><b>3</b>Elija la forma de pago</li><li><b>4</b>Facturar</li></ol>' +
      '<div class="bccf-nota" style="justify-content:flex-start;margin-top:16px"><i class="ti ti-keyboard"></i>F2 prefactura · Alt+1–4 forma de pago · Ctrl+Enter facturar</div></div>';
  }

  // abrir(número): lleva a la vista Facturar; desde Prefactura llega con la recién guardada.
  function abrir(num) {
    if (!puede()) { if (typeof toast === 'function') toast('No tiene permiso para facturar.', 'error'); return; }
    var vista = document.getElementById('v-facturar'), caja = document.getElementById('facturarContenido'); if (!vista || !caja) return;
    if (!vista.classList.contains('active') && typeof nav === 'function') { nav('facturar'); if (!vista.classList.contains('active')) return; }
    css(); guardarDevuelta(); ESTADO = nuevo('');
    caja.innerHTML = '<div class="bccf-fondo" id="bcCajaFondo"><div id="bccfDevs"></div><div class="bccf-hoja">' +
      '<div class="bccf-main"><div class="bccf-nav">' +
      '<label class="bccf-campo" for="bccfPref"><i class="ti ti-file-invoice"></i>' +
      '<input id="bccfPref" inputmode="numeric" autocomplete="off" placeholder="Número de prefactura" aria-label="Número de prefactura">' +
      '<button type="button" class="bccf-scan" id="bccfBuscar" aria-label="Buscar prefactura"><i class="ti ti-search"></i></button></label>' +
      '<div class="bccf-tabs" id="bccfTabs" role="group" aria-label="Facturas"><button type="button" data-l="pendientes">Por cobrar</button><button type="button" data-l="hechas">Cobradas</button></div>' +
      '<div id="bccfLista"></div></div><div class="bccf-izq"><div id="bccfCuerpo"></div></div><div class="bccf-der"><div id="bccfLado"></div></div></div><div id="bccfPie"></div></div></div>';
    pintarDevueltas(); medir();
    var inp = document.getElementById('bccfPref');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); buscar(); } });
    inp.addEventListener('input', filtrar);
    document.getElementById('bccfBuscar').onclick = buscar;
    _tab = 'pendientes'; _hecha = '';
    Array.prototype.forEach.call(document.querySelectorAll('#bccfTabs button'), function (b) { b.onclick = function () { _tab = b.getAttribute('data-l'); volverALista(); }; });
    pintarLadoVacio();
    pintarPie(null); vacio();
    lista();
    if (typeof num === 'string' && /^\d+$/.test(num)) { inp.value = num; buscar(); return; }
    // En el teléfono no se abre el teclado encima de la lista.
    if (window.matchMedia('(min-width:1024px)').matches) setTimeout(function () { inp.focus(); }, 60);
  }

  // Alto en PC: hasta el borde de abajo, midiendo dónde empieza la vista.
  function medir() { var f = document.getElementById('bcCajaFondo'), v = document.getElementById('v-facturar'); if (f && v && v.classList.contains('active')) f.style.setProperty('--bccf-y', Math.round(f.getBoundingClientRect().top + 16) + 'px'); }
  // La llama la barra lateral. Una factura a medias se queda como estaba; si no hay, se actualiza la lista.
  function entrar() {
    if (!document.getElementById('bcCajaFondo')) { abrir(); return; }
    medir(); if (!ESTADO.pref && !_hecha) lista();
  }

  // ---- Prefacturas pendientes (23-dic-2026) ----
  function volverALista() {
    guardarDevuelta(); ESTADO = nuevo(''); _hecha = ''; var i = document.getElementById('bccfPref'); if (i) i.value = ''; marcar();
    pintarLadoVacio(); pintarPie(null); vacio(); lista();
  }
  // En el teléfono la lista se esconde mientras hay una prefactura abierta; en PC se queda a la izquierda, con la abierta marcada.
  function marcar() {
    var h = document.querySelector('.bccf-hoja'); if (h) h.classList.toggle('con-pref', !!(ESTADO.pref || _hecha));
    Array.prototype.forEach.call(document.querySelectorAll('.bccf-pe'), function (b) { b.setAttribute('aria-current', String(b.hasAttribute('data-f') ? b.getAttribute('data-f') === _hecha : b.getAttribute('data-p') === ESTADO.pref)); });
  }
  function vacio() { var c = document.getElementById('bccfCuerpo'); if (c) c.innerHTML = '<div class="solo-pc"><div class="bccf-vacio" style="padding-top:120px"><i class="ti ti-receipt-2"></i>Elija una ' + (_tab === 'hechas' ? 'factura' : 'prefactura') + '</div></div>'; }
  var _nLista = 0, _tab = 'pendientes', _hecha = '';
  function lista() {
    Array.prototype.forEach.call(document.querySelectorAll('#bccfTabs button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === _tab)); });
    var hj = document.querySelector('.bccf-hoja'); if (hj) hj.classList.toggle('ver-hechas', _tab === 'hechas');
    if (_tab === 'hechas') hechas(); else pendientes();
  }
  // La lectura completa de Info Plus tarda unos 5 s (medido 24-dic-2026: 4.9 s de mediana). Por eso se enseña al instante la última lista
  // leída y se actualiza por detrás; además se lee una vez al entrar al taller. Solo en memoria: nunca se guarda en el equipo.
  // Que una esté vieja no importa: al abrirla y al enviarla el servidor vuelve a comprobarla en Info Plus.
  var _pend = null, _pide = null, VENCE = 600000, _yaFact = {};   // recién cobradas: 2 min fuera de la lista, por si una lectura venía atrasada
  function sinCobradas(d) { d.prefacturas = d.prefacturas.filter(function (x) { return !(Date.now() - (_yaFact[x.codprefactura] || 0) < 120000); }); return d; }
  function guardada() { return _pend && Date.now() - _pend.t < VENCE ? _pend.d : null; }
  function leerPendientes() {
    if (_pide) return _pide;
    var cli = cliente(); if (!cli) return Promise.resolve(null);
    _pide = cli.functions.invoke('infoplus-prefacturas-pendientes', { body: {} }).then(leerResp).then(function (d) {
      _pide = null; if (d && d.ok && Array.isArray(d.prefacturas)) _pend = { t: Date.now(), d: sinCobradas(d) }; return d;
    }, function () { _pide = null; return null; });
    return _pide;
  }
  document.addEventListener('caja:facturada', function (e) { _yaFact[String((e.detail || {}).codprefactura || '')] = Date.now(); if (_pend) sinCobradas(_pend.d); });
  function pendientes() {
    var c = document.getElementById('bccfLista'), nl = ++_nLista, antes = guardada(); if (!c) return;
    // Si se cerró o se pidió otra lista mientras tanto, esta ya no se pinta.
    var vigente = function () { return nl === _nLista && document.getElementById('bccfLista') === c; };
    if (antes) pintarPendientes(c, antes, 'leyendo');
    else c.innerHTML = '<div class="bccf-cargando" role="status"><span class="bccf-spin"></span>Leyendo…</div>';
    leerPendientes().then(function (d) {
      if (!vigente()) return;
      if (d && d.ok && Array.isArray(d.prefacturas)) {
        // Si no cambió nada solo se apaga el giro: repintar las filas podría comerse un toque.
        var re = document.getElementById('bccfRe');
        if (antes && re && JSON.stringify(antes) === JSON.stringify(d)) { re.disabled = false; re.setAttribute('aria-label', 'Actualizar lista'); re.innerHTML = '<i class="ti ti-refresh"></i>'; } else pintarPendientes(c, d, '');
        return;
      }
      if (antes) { pintarPendientes(c, antes, 'vieja'); return; }
      c.innerHTML = '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc((d && d.error) || 'Sin conexión. Intente de nuevo.') + '</span></div><button type="button" class="bccf-otro" id="bccfRe"><i class="ti ti-refresh"></i>Reintentar</button>';
      document.getElementById('bccfRe').onclick = pendientes;
    });
  }
  function pintarPendientes(c, d, como) {
    var l = d.prefacturas;
    var h = '<div class="bccf-lh"><span>Por cobrar<small>' + esc(d.tienda) + ' · ' + l.length + (d.hay_mas ? '+' : '') + '</small></span><button type="button" id="bccfRe" aria-label="' + (como === 'leyendo' ? 'Actualizando' : 'Actualizar lista') + '"' + (como === 'leyendo' ? ' disabled' : '') + '>' + (como === 'leyendo' ? '<span class="bccf-spin"></span>' : '<i class="ti ti-refresh"></i>') + '</button></div>';
    if (como === 'vieja') h += '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>Sin actualizar. Intente de nuevo.</span></div>';
    if (d.sin_leer) h += '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>' + esc(d.sin_leer) + ' sin leer. Actualice.</span></div>';
    if (!l.length) h += '<div class="bccf-vacio"><i class="ti ti-circle-check"></i>Nada por cobrar</div>';
    else h += '<div class="bccf-card" style="overflow:hidden;margin-bottom:16px">' + l.map(function (x) {
      var pill = x.revisar ? '<span class="bccf-pill bccf-am">Revisar</span>' : (x.credito ? '<span class="bccf-pill bccf-mo">Crédito</span>' : '');
      return '<button type="button" class="bccf-pe" data-p="' + esc(x.codprefactura) + '" data-t="' + esc([x.codprefactura, x.cliente, x.articulo, x.vendedor].join(' ')) + '"><span class="d"><b>' + esc(titulo(x.cliente || x.articulo)) + '</b><span class="l">#' + esc(x.codprefactura) + ' · ' + esc(cuando(x.fecha, x.hora)) + (x.vendedor ? ' · ' + esc(nombreCorto(x.vendedor)) : '') + '</span></span><span class="m">' + rd(x.total, true) + pill + '</span></button>';
    }).join('') + '</div>';
    c.innerHTML = h;
    document.getElementById('bccfRe').onclick = pendientes;
    Array.prototype.forEach.call(c.querySelectorAll('.bccf-pe'), function (b) { b.onclick = function () { var i = document.getElementById('bccfPref'); i.value = b.getAttribute('data-p'); buscar(); }; });
    marcar(); filtrar();
  }
  // ---- Facturas hechas desde el taller (24-dic-2026): reimprimir y resolver las que quedaron en duda ----
  var EST_H = { enviada: ['ok', 'Hecha'], dudosa: ['am', 'Por revisar'], enviando: ['am', 'Comprobando'], anulada: ['er', 'Anulada'] };
  function aviso(m, t) { if (typeof toast === 'function') toast(m, t); }
  function pedirCobradas(b) { var cli = cliente(); return cli ? cli.functions.invoke('infoplus-facturas-taller', { body: b }).then(leerResp).then(function (d) { return d || {}; }, function () { return {}; }) : Promise.resolve({}); }
  function horaRD(iso, op) { try { return new Date(iso).toLocaleString('es-DO', Object.assign({ timeZone: 'America/Santo_Domingo' }, op)); } catch (_e) { return ''; } }
  // Las que quedaron abiertas las resuelve el sistema al abrir la lista (24-dic-2026). La cajera no las ve; si alguna no se pudo, el administrador.
  function hechas(yaResuelta) {
    var c = document.getElementById('bccfLista'), nl = ++_nLista; if (!c) return;
    c.innerHTML = '<div class="bccf-cargando" role="status"><span class="bccf-spin"></span>Leyendo…</div>';
    pedirCobradas({ accion: 'lista' }).then(function (d) {
      if (nl !== _nLista || document.getElementById('bccfLista') !== c) return;
      if (!d.ok) { c.innerHTML = '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(d.error || 'No se pudieron leer las facturas.') + '</span></div><button type="button" class="bccf-otro" id="bccfRe"><i class="ti ti-refresh"></i>Reintentar</button>'; document.getElementById('bccfRe').onclick = function () { hechas(); }; return; }
      var l = d.facturas || [], art = function (f) { return (((f.ticket || {}).lineas || [])[0] || {}).descripcion || 'Prefactura ' + f.codprefactura; };
      c.innerHTML = '<div class="bccf-lh"><span>Cobradas<small>15 días · ' + l.length + '</small></span><button type="button" id="bccfRe" aria-label="Actualizar facturas"><i class="ti ti-refresh"></i></button></div>' +
        (!l.length ? '<div class="bccf-vacio"><i class="ti ti-receipt-2"></i>Sin facturas</div>' : '<div class="bccf-card" style="overflow:hidden;margin-bottom:16px">' + l.map(function (f) { var e = EST_H[f.estado] || ['am', f.estado];
          return '<button type="button" class="bccf-pe" data-f="' + esc(f.id) + '" data-t="' + esc([f.codfactura, f.codprefactura, art(f), f.cajera_nombre].join(' ')) + '"><span class="d"><b>' + esc(f.codfactura || 'Prefactura ' + f.codprefactura) + '</b><span class="l">' + esc(titulo(art(f))) + ' · ' + esc(horaRD(f.creado_en, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + '</span></span><span class="m">' + rd(f.total) + (f.estado === 'enviada' ? '' : '<span class="bccf-pill bccf-' + e[0] + '">' + e[1] + '</span>') + '</span></button>';
        }).join('') + '</div>');
      document.getElementById('bccfRe').onclick = function () { hechas(); };
      Array.prototype.forEach.call(c.querySelectorAll('.bccf-pe'), function (b) { b.onclick = function () { abrirHecha(l.filter(function (f) { return f.id === b.getAttribute('data-f'); })[0], d.admin); }; });
      marcar(); filtrar();
      if (d.abiertas && yaResuelta !== 'ya') pedirCobradas({ accion: 'resolver' }).then(function (r) { if (r.ok && (r.resueltas || []).length && nl === _nLista && !_hecha && document.getElementById('bccfLista') === c) hechas('ya'); });
    });
  }
  function abrirHecha(f, admin) {
    guardarDevuelta(); ESTADO = nuevo(''); _hecha = f.id; marcar();
    var c = document.getElementById('bccfCuerpo'), la = document.getElementById('bccfLado'), p = document.getElementById('bccfPie'), t = f.ticket || {}, e = EST_H[f.estado] || ['am', f.estado], duda = f.estado === 'dudosa' || f.estado === 'enviando';
    if (p) { p.className = ''; p.innerHTML = ''; }
    c.innerHTML = VOLVER.replace('Por cobrar', 'Cobradas') + '<div class="bccf-card bccf-vend"><div class="bccf-av" aria-hidden="true"><i class="ti ti-receipt"></i></div><div class="t"><b>' + esc(f.codfactura || 'Sin número') + '</b><span>' + (f.ncf ? 'NCF ' + esc(f.ncf) + ' · ' : '') + 'Prefactura #' + esc(f.codprefactura) + '</span></div><span class="bccf-pill bccf-' + e[0] + '">' + e[1] + '</span></div>' +
      '<div class="bccf-card bccf-lst">' + (t.lineas || []).map(function (l) { return '<div class="bccf-it"><div class="ic"><i class="ti ' + icono(l) + '"></i></div><div class="d">' + esc(l.cantidad) + ' × ' + esc(titulo(l.descripcion || l.codarticulo)) + '</div><div class="m">' + rd(Number(l.precio) * Number(l.cantidad)) + '</div></div>'; }).join('') + '</div>' +
      '<div class="bccf-res"><span>' + esc(horaRD(f.creado_en, { dateStyle: 'medium', timeStyle: 'short' })) + '</span><span>· ' + esc(t.caja || 'Caja') + (f.cajera_nombre ? ' · ' + esc(nombreCorto(f.cajera_nombre)) : '') + '</span></div>';
    la.innerHTML = '<div class="bccf-tot" style="margin-top:12px"><span>Total</span><b>' + rd(f.total) + '</b></div>' +
      (f.estado === 'enviada' && t.lineas ? '<button type="button" class="bccf-pri" id="bccfHImp"><i class="ti ti-printer"></i>Reimprimir</button>' : '') +
      (duda ? '<div class="bccf-rev" role="alert"><b>Por revisar</b>No la facture otra vez<button type="button" id="bccfHBus">Buscar en Info Plus</button></div><div id="bccfHRes"></div>' : '');
    enlazarVolver();
    var im = document.getElementById('bccfHImp'), bu = document.getElementById('bccfHBus');
    if (im) im.onclick = function () { imprimir(copia(f)); };
    if (bu) bu.onclick = function () { bu.disabled = true; bu.textContent = 'Buscando…'; pedirCobradas({ accion: 'buscar', id: f.id }).then(function (d) { if (_hecha !== f.id) return; bu.disabled = false; bu.textContent = 'Buscar otra vez'; resultado(f, d); }); };
  }
  function resultado(f, d) {
    var r = document.getElementById('bccfHRes'); if (!r) return;
    if (!d.ok) { r.innerHTML = '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(d.error || 'No se pudo leer Info Plus. Intente de nuevo.') + '</span></div>'; return; }
    var otra = document.getElementById('bccfHBus'), varias = (d.candidatas || []).length > 1; if (otra) otra.classList.toggle('bccf-sec', d.situacion === 'encontrada');
    if (d.situacion === 'encontrada') r.innerHTML = (varias ? '<div class="bccf-lb2">Elija la correcta</div>' : '') + d.candidatas.map(function (x) { return '<button type="button" class="bccf-pri bccf-es" data-n="' + esc(x.factura) + '"><i class="ti ti-check"></i>' + (varias ? 'Es la ' : 'Sí, es la ') + esc(x.factura) + '</button>'; }).join('');
    else r.innerHTML = '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>' + (d.situacion === 'no_aparece' ? 'No aparece en Info Plus.' + (d.puede_liberar ? '' : ' Avise al administrador.') : d.situacion === 'sin_comprobar' ? 'No se pudo comprobar. Revísela en Info Plus.' : 'Está facturada, pero no se encontró el número. Revísela en Info Plus.') + '</span></div>' + (d.puede_liberar ? '<button type="button" class="bccf-conf" id="bccfHLib" style="justify-content:center">Permitir facturarla</button>' : '');
    var fin = function (x, m) { if (!x.ok) { aviso(x.error || 'No se guardó. Intente de nuevo.', 'error'); return; } aviso(m, 'success'); if (_hecha === f.id) volverALista(); };
    Array.prototype.forEach.call(r.querySelectorAll('[data-n]'), function (b) { b.onclick = function () { var num = b.getAttribute('data-n');
      Promise.resolve(typeof confirmar === 'function' ? confirmar('Compruebe ' + num + ' en Info Plus.\n\n¿Es la de la prefactura ' + f.codprefactura + '?', { ok: 'Sí, es esta', peligro: false }) : false).then(function (si) { if (!si) return; b.disabled = true; pedirCobradas({ accion: 'confirmar', id: f.id, factura: num }).then(function (x) { b.disabled = false; fin(x, 'Factura guardada'); if (x.ok) document.dispatchEvent(new CustomEvent('caja:facturada', { detail: { codprefactura: String(f.codprefactura) } })); }); }); }; });
    var lb = document.getElementById('bccfHLib');
    if (lb) lb.onclick = function () { Promise.resolve(typeof pedirTexto === 'function' ? pedirTexto('Compruebe en Info Plus que no salió.\n\nMotivo para facturarla de nuevo', { placeholder: 'No salió en Info Plus' }) : null).then(function (m) { if (m == null) return; if (String(m).trim().length < 5) { aviso('Escriba el motivo.', 'error'); return; } lb.disabled = true; pedirCobradas({ accion: 'liberar', id: f.id, motivo: m }).then(function (x) { lb.disabled = false; fin(x, 'Ya se puede facturar'); }); }); };
  }
  // La copia sale de la foto guardada al facturar: mismos artículos, pagos, IMEI y devuelta (las de antes del 24-dic-2026 no traen lo recibido).
  function copia(f) {
    var t = f.ticket, pg = (t.pagos || []).map(function (x) { return { forma: x.tipo === 'deposito' ? 'deposito' : x.forma, monto: x.monto, cuenta: x.cuenta }; });
    return ticket({ codfactura: f.codfactura, ncf: f.ncf, copia: true, fecha: f.creado_en }, { ultimo: { resumen: t.resumen, lineas: t.lineas, imeis: t.imeis, cajero: t.cajero, caja: t.caja, cuentas: (t.pagos || []).filter(function (x) { return x.cuenta; }).map(function (x) { return { id: x.cuenta, etiqueta: x.banco }; }) }, pagos: pg, recibido: Number(t.recibido) || 0 }, Math.max(0, Math.round(((Number(t.recibido) || 0) - pg.reduce(function (a, x) { return a + (x.forma === 'efectivo' ? Number(x.monto) || 0 : 0); }, 0)) * 100) / 100));
  }

  // Lo que se escribe arriba también filtra la lista: número, cliente, artículo o vendedor.
  function filtrar() {
    var i = document.getElementById('bccfPref'), q = norm(i && i.value), hay = 0; if (q === ESTADO.pref) q = '';
    Array.prototype.forEach.call(document.querySelectorAll('.bccf-pe'), function (b) { var v = !q || norm(b.getAttribute('data-t')).indexOf(q) >= 0; b.style.display = v ? '' : 'none'; if (v) hay++; });
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
  function cuando(f, h) {
    var hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santo_Domingo' }), p = String(f || '').split('-');
    var hh = Number(String(h || '').slice(0, 2)), t = h ? ((hh % 12) || 12) + ':' + String(h).slice(3, 5) + (hh < 12 ? ' a. m.' : ' p. m.') : '';
    return (f === hoy ? 'Hoy' : (p[2] || '') + '/' + (p[1] || '')) + (t ? ' ' + t : '');
  }

  function buscar() {
    var v = String((document.getElementById('bccfPref') || {}).value || '').replace(/\D/g, '');
    if (!v) { pintarError('Escriba el número de la prefactura.'); return; }
    if (v !== ESTADO.pref) { guardarDevuelta(); ESTADO = nuevo(v); }
    _hecha = ''; var hj = document.querySelector('.bccf-hoja'); if (hj) hj.classList.remove('ver-hechas');
    marcar(); filtrar();
    preparar();
  }

  function esBanco(x) { return x.forma === 'transferencia' || x.forma === 'deposito'; }
  function cambiosEnvio(est) {
    var c = est.cambios, pr = Object.keys(c.precios).map(function (i) { return { i: Number(i), codarticulo: c.precios[i].cod, precio: c.precios[i].v }; });
    if (c.nivel == null && !pr.length && !c.extra.length) return undefined;
    return { nivel: c.nivel, precios: pr, extra: c.extra.map(function (x) { return { codarticulo: x.cod, precio: x.precio, cantidad: 1 }; }) };
  }
  function cuerpoEnvio(est) {
    return { codprefactura: est.pref, imeis: est.imeis ? est.imeis.slice() : null, en_mano: est.enMano.slice(), pagos: est.pagos.map(function (x) { var b = esBanco(x); return { forma: b ? 'transferencia' : x.forma, tipo: b ? x.forma : undefined, confirmado: b ? !!x.confirmado : undefined, monto: x.monto, cuenta: x.cuenta, referencia: x.referencia, detalle: x.detalle }; }), confirmar_revision: !!est.revisada, cambios: cambiosEnvio(est) };
  }

  function preparar() {
    // Si ya hay una consulta en camino, se repite al volver (con lo último que tocó la cajera) en vez de perder el cambio.
    if (ESTADO.ocupado) { ESTADO.pendiente = true; return; }
    var est = ESTADO; est.ocupado = true; est.pendiente = false; est.enviada = est.edicion; clearTimeout(_tPagos);
    var cuerpo = document.getElementById('bccfCuerpo');
    if (cuerpo && !ESTADO.ultimo) cuerpo.innerHTML = '<div class="bccf-cargando" role="status"><span class="bccf-spin"></span>Leyendo prefactura…</div>';
    var bp = document.getElementById('bccfFacturar'); if (bp) bp.disabled = true;
    var cli = cliente();
    if (!cli) { est.ocupado = false; pintarError('Sin conexión. Intente de nuevo.'); return; }
    // Respuesta vieja (se cerró la ventana o la cajera cambió algo mientras tanto): no se pinta.
    var vigente = function () { if (est !== ESTADO) return false; est.ocupado = false; if (est.pendiente) { preparar(); return false; } return true; };
    cli.functions.invoke('infoplus-factura-preparar', { body: cuerpoEnvio(est) })
      .then(function (r) {
        if (!vigente()) return;
        var d = r && r.data;
        if (!d && r && r.error && r.error.context && typeof r.error.context.json === 'function') {
          return r.error.context.json().then(function (j) { pintarError((j && j.error) || 'No se pudo preparar. Intente de nuevo.'); }, function () { pintarError('No se pudo preparar. Intente de nuevo.'); });
        }
        if (!d || !d.ok) { pintarError((d && d.error) || 'No se pudo preparar. Intente de nuevo.'); return; }
        // Los pagos los pone la cajera. El IMEI guardado en la prefactura se toma del servidor solo la primera vez.
        ESTADO.ultimo = d; if (!ESTADO.imeis) ESTADO.imeis = (d.imeis || []).slice();
        // Si cambió el total y hay un solo pago, el pago sigue al total (y lo recibido se vuelve a contar).
        var tt = Number(d.resumen.total || 0), uno = ESTADO.pagos.length === 1 ? ESTADO.pagos[0] : null;
        if (uno && Math.abs(uno.monto - tt) > 0.009) { uno.monto = tt; ESTADO.recibido = null; preparar(); return; }
        pintar(d);
      }, function () { if (!vigente()) return; pintarError('Sin conexión. Intente de nuevo.'); });
  }

  var VOLVER = '<button type="button" class="bccf-volver" id="bccfVolver"><i class="ti ti-chevron-left"></i>Por cobrar</button>';
  function enlazarVolver() { var v = document.getElementById('bccfVolver'); if (v) v.onclick = volverALista; }
  function pintarError(msg) {
    ESTADO.ultimo = null;
    var c = document.getElementById('bccfCuerpo');
    if (c) { c.innerHTML = VOLVER + '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(msg) + '</span></div>'; enlazarVolver(); }
    pintarLadoVacio();
    pintarPie(null);
  }

  var PUNTOS = '<span class="bccf-pts" aria-hidden="true"><i></i><i></i><i></i></span>';
  function pintarPie(d) {
    var p = document.getElementById('bccfPie'); if (!p) return;
    var total = d ? d.resumen.total : 0, listo = !!(d && d.listo && faltaRecibir() <= 0) && !_sucio, duda = !!(d && ESTADO && ESTADO.duda);
    if (duda) listo = false;
    p.className = 'bccf-pie';
    p.innerHTML = '<div class="bccf-tot"><span>Total a cobrar' + (d && d.cajero ? '<small class="bccf-cobra">' + esc((d.caja || 'Caja') + ' · ' + nombreCorto(d.cajero)) + '</small>' : '') + (d && Number(d.resumen.descuento) > 0 ? '<small class="bccf-cobra">Descuento ' + rd(d.resumen.descuento, true) + '</small>' : '') + '</span><b' + (d ? '>' + rd(total, true) : ' style="color:#cbd5e1">RD$ 0.00') + '</b></div>' +
      '<button type="button" class="bccf-pri' + (duda && ESTADO.duda === 3 ? ' bccf-ocup' : '') + '" id="bccfFacturar" ' + (listo ? '' : 'disabled') + '>' + (duda && ESTADO.duda === 3 ? 'Comprobando' + PUNTOS : '<i class="ti ti-printer"></i>Guardar e imprimir<span class="bccf-kbd">Ctrl+Enter</span>') + '</button>' +
      '<div class="bccf-nota"><i class="ti ti-info-circle"></i>' + (duda ? (ESTADO.duda === 2 ? 'Factura creada · Avise al administrador' : ESTADO.duda === 3 ? 'No la facture otra vez' : 'No la facture otra vez · Avise al administrador') : d && d.envio ? 'Factura real · Gasta un NCF' : 'Envío apagado · Facture en Info Plus') + '</div>';
    // 01-dic-2026 · Paso 2: el botón llama al envío real (infoplus-factura-enviar). El servidor lo tiene APAGADO hasta
    // que Dagoberto confirme y el dueño apruebe la primera factura; mientras tanto contesta «apagado» y no guarda nada.
    var bf = document.getElementById('bccfFacturar');
    bf.onclick = function () {
      if (bf.disabled || ESTADO.duda || !ESTADO.ultimo || !ESTADO.ultimo.listo || faltaRecibir() > 0) return;
      if (d.envio !== 'prueba') { enviar(false); return; }
      // Prueba del dueño: crea una factura de verdad, así que se confirma antes.
      var est = ESTADO; bf.disabled = true;
      Promise.resolve(typeof confirmar === 'function' ? confirmar('¿Crear una factura real de ' + rd(total, true) + '?', { ok: 'Crear factura' }) : false).then(function (si) {
        if (!document.body.contains(bf) || est !== ESTADO) return;
        bf.disabled = false; if (si) enviar(false);
      });
    };
    function enviar(confirmarRef) {
      var cli = cliente(), est = ESTADO;
      if (!cli) return;
      bf.disabled = true; var txt = bf.innerHTML; bf.classList.add('bccf-ocup'); bf.innerHTML = 'Enviando' + PUNTOS;
      var aviso = function (m, tipo) { if (typeof toast === 'function') toast(est === ESTADO ? m : 'Prefactura ' + est.pref + ': ' + m, tipo); };
      permitirSeguir(est);
      cli.functions.invoke('infoplus-factura-enviar', { body: Object.assign(cuerpoEnvio(est), { confirmar_referencia: !!confirmarRef, recibido: efectivo(est) > 0 ? Number(est.recibido) || 0 : 0 }) })
        .then(function (r) {
          return leerResp(r).then(function (j) {
            bf.classList.remove('bccf-ocup'); bf.innerHTML = txt;
            if (j && j.ok && j.enviado) { acabada(j, est); return; }
            if (j && j.confirmar === 'referencia' && est === ESTADO) { quitarSeguir(est); bf.disabled = false; Promise.resolve(typeof confirmar === 'function' ? confirmar(j.error + '\n\n¿Es la misma transferencia?') : false).then(function (si) { if (si && est === ESTADO) enviar(true); }); return; }
            if (!j || j.dudosa) { comprobar(est, !j ? 'perdida' : j.creada ? 'creada' : ''); return; }
            quitarSeguir(est); cambiarDevuelta(est); aviso(j.error || 'No se envió. Intente de nuevo.', j.apagado ? 'info' : 'error');
            bf.disabled = false;
          });
        }, function () { bf.classList.remove('bccf-ocup'); bf.innerHTML = txt; comprobar(est, 'perdida'); });
    }
  }

  // La devuelta no se pierde (dueño, 24-dic-2026: «Arregla la devuelta»): si la pantalla se suelta mientras la factura termina, queda
  // arriba, con su venta, hasta que la cajera toque «Entregada». Solo en memoria.
  var _devs = [];
  function guardarDevuelta() {
    var e = ESTADO, m = e && e.ocupada && e.ultimo ? devuelta(e) : 0; if (!(m > 0) || _devs.some(function (x) { return x.est === e; })) return;
    _devs.push({ est: e, monto: m, de: 'Prefactura ' + e.pref }); pintarDevueltas();
    var c = document.getElementById('bccfDevs'); if (c && c.scrollIntoView) setTimeout(function () { c.scrollIntoView({ block: 'center' }); }, 0);   // en el teléfono la página quedó abajo
  }
  function cambiarDevuelta(est, de) { _devs = _devs.filter(function (x) { if (x.est !== est) return true; if (de) x.de = de; return !!de; }); pintarDevueltas(); }
  function pintarDevueltas() {
    var c = document.getElementById('bccfDevs'); if (!c) return;
    c.innerHTML = _devs.map(function (x, i) { return '<div class="bccf-dv" role="status"><span>Devuelta<small>' + esc(x.de) + '</small></span><b>' + rd(x.monto) + '</b><button type="button" data-dv="' + i + '">Entregada</button></div>'; }).join('');
    Array.prototype.forEach.call(c.querySelectorAll('[data-dv]'), function (b) { b.onclick = function () { _devs.splice(Number(b.getAttribute('data-dv')), 1); pintarDevueltas(); }; });
  }

  // Sin respuesta clara, el sistema la busca solo y termina como una factura normal. Nadie tiene que ir a buscarla (dueño, 24-dic-2026).
  // Si tampoco así aparece, se queda bloqueada y lo revisa el administrador. Solo se vuelve a permitir si el servidor nunca la recibió.
  var ESPERAS = [1500, 4000, 8000, 15000];
  // «30 segundos es mucho» (dueño, 24-dic-2026): a los 6 s de tocar, la cajera puede seguir con otra.
  // «10 segundos como máximo»: a los 10 s la pantalla se libera sola. El sistema termina solo y avisa; el bloqueo sigue en el servidor.
  function permitirSeguir(est) {
    est.ocupada = 1; clearTimeout(est.tSeguir); clearTimeout(est.tTope);
    est.tTope = setTimeout(function () { if (!est.ocupada || est !== ESTADO) return; volverALista(); aviso('Prefactura ' + est.pref + ': le avisamos al terminar', 'info'); }, window.__bccfTope || 10000);
    est.tSeguir = setTimeout(function () { if (est.ocupada) { est.seguir = 1; pintarSeguir(est); } }, window.__bccfSeguir || 6000);
  }
  function quitarSeguir(est) { est.ocupada = est.seguir = 0; clearTimeout(est.tSeguir); clearTimeout(est.tTope); var b = document.getElementById('bccfSeguir'); if (b && est === ESTADO) b.remove(); }
  function pintarSeguir(est) {
    var p = document.getElementById('bccfPie'), n = p && p.querySelector('.bccf-nota'); if (!n || !est.seguir || est !== ESTADO || document.getElementById('bccfSeguir')) return;
    n.innerHTML = '<i class="ti ti-info-circle"></i>Le avisamos al terminar';
    var b = document.createElement('button'); b.type = 'button'; b.id = 'bccfSeguir'; b.className = 'bccf-conf bccf-sig'; b.textContent = 'Cobrar otra'; b.onclick = volverALista; n.after(b);
  }
  function acabada(x, est) {
    quitarSeguir(est); if (est === ESTADO) { terminada(x, est); return; }
    cambiarDevuelta(est, 'Factura ' + (x.codfactura || rd(est.ultimo.resumen.total)));
    aviso('Factura ' + (x.codfactura || est.pref) + ' lista', 'success');
    document.dispatchEvent(new CustomEvent('caja:facturada', { detail: { codprefactura: String(est.pref) } }));
  }
  function comprobar(est, como) {
    est.duda = 3; if (est === ESTADO) { pintarPie(est.ultimo); pintarSeguir(est); }
    var k = 0, visto = false;
    (function otra() {
      setTimeout(function () {
        pedirCobradas({ accion: 'resolver', codprefactura: String(est.pref) }).then(function (d) {
          var x = d.ok && (d.resueltas || [])[0]; if (d.ok && d.existe) visto = true;
          if (x) { acabada(x, est); return; }
          if (++k < ESPERAS.length) { otra(); return; }
          var nunca = como === 'perdida' && d.ok && !visto;
          quitarSeguir(est); if (nunca) cambiarDevuelta(est); est.duda = nunca ? 0 : como === 'creada' ? 2 : 1; if (est === ESTADO) pintarPie(est.ultimo);
          aviso((est === ESTADO ? '' : 'Prefactura ' + est.pref + ': ') + (nunca ? 'No se envió. Intente de nuevo.' : como === 'creada' ? 'Factura creada. Avise al administrador.' : 'No la facture otra vez. Avise al administrador.'), como === 'creada' ? 'info' : 'error');
        });
      }, (window.__bccfEsperas || ESPERAS)[k]);
    })();
  }
  function terminada(j, est) {
    var c = document.getElementById('bccfCuerpo'); if (!c) return;
    var tot = Number(est.ultimo.resumen.total || 0), dev = devuelta(est);
    c.innerHTML = '<div class="bccf-fin" role="status"><svg class="bccf-visto" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.4l3 3 6-6.4"/></svg><b class="n">' + esc(j.codfactura || '') + '</b><dl><dt>NCF</dt><dd>' + esc(j.ncf || 'Ver en Info Plus') + '</dd><dt>Total</dt><dd>' + rd(tot, true) + '</dd>' + (dev > 0 ? '<dt>Devuelta</dt><dd>' + rd(dev, true) + '</dd>' : '') + '</dl><button type="button" class="bccf-pri" id="bccfOtra">Otra factura</button><button type="button" class="bccf-otro" id="bccfReimp" style="margin-top:8px"><i class="ti ti-printer"></i>Imprimir otra vez</button></div>';
    var l = document.getElementById('bccfLado'), p = document.getElementById('bccfPie'); if (l) l.innerHTML = ''; if (p) { p.className = ''; p.innerHTML = ''; }
    document.getElementById('bccfOtra').onclick = volverALista;
    var html = ticket(j, est, dev); document.getElementById('bccfReimp').onclick = function () { imprimir(html); };
    imprimir(html);
    document.dispatchEvent(new CustomEvent('caja:facturada', { detail: { codprefactura: String(est.pref) } }));
  }
  // Ticket de 80 mm: número y NCF son los que devolvió Info Plus; aquí no se inventa ninguno.
  function ticket(j, est, dev) {
    var d = est.ultimo, s = d.resumen, im = (d.imeis || []).slice(), r = function (l, v, c) { return '<div class="r' + (c ? ' ' + c : '') + '"><span>' + l + '</span><span>' + v + '</span></div>'; };
    var yo = d.cajero || '';
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(j.codfactura || 'Factura') + '</title><style>@page{size:80mm auto;margin:0}*{box-sizing:border-box}body{width:72mm;margin:0 auto;padding:3mm 0 8mm;font:12px/1.4 Arial,Helvetica,sans-serif;color:#000;font-variant-numeric:tabular-nums}.c{text-align:center}.t{font-size:15px;font-weight:800;margin:1mm 0}.hr{border-top:1px dashed #000;margin:2.5mm 0}.r{display:flex;justify-content:space-between;gap:3mm}.r span:last-child{white-space:nowrap}.b{font-weight:800;font-size:15px}.m{font-size:11px}</style></head><body>' +
      '<div class="c"><b>BAYOL CELL</b><div class="m">RNC 132095685</div>' + esc(s.tienda) + '<div class="t">FACTURA ' + esc(j.codfactura || '') + '</div>' + (j.copia ? '<b>COPIA</b><br>' : '') + 'NCF ' + esc(j.ncf || (j.copia ? 'ver en Info Plus' : 'pendiente')) + '<div class="m">' + esc((j.fecha ? new Date(j.fecha) : new Date()).toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo', dateStyle: 'short', timeStyle: 'short' })) + '</div></div><div class="hr"></div>' +
      (String(s.cliente) !== '1' ? 'Cliente: ' + esc(titulo(s.cliente_nombre)) + '<br>' : '') + 'Vendedor: ' + esc(nombreCorto(s.vendedor_nombre) || s.vendedor) + '<br>' + esc(d.caja || 'Caja') + (yo ? ' · ' + esc(nombreCorto(yo)) : '') + '<div class="hr"></div>' +
      d.lineas.map(function (l) { var x = ''; if (l.serial) for (var k = 0; k < Number(l.cantidad || 1) && im.length; k++) x += '<div class="m">IMEI ' + esc(im.shift()) + '</div>'; return r(esc(l.cantidad) + ' × ' + esc(titulo(l.descripcion || l.codarticulo)), num2(Number(l.precio) * Number(l.cantidad))) + x; }).join('') + '<div class="hr"></div>' +
      (Number(s.descuento) > 0 ? r('Subtotal', num2(s.subtotal)) + r('Descuento', '−' + num2(s.descuento)) : '') + r('TOTAL RD$', num2(s.total), 'b') + est.pagos.map(function (x) { var f = FORMAS_T[x.forma] || x.forma, c = esBanco(x) ? (d.cuentas || []).filter(function (z) { return z.id === x.cuenta; })[0] : null; return r(f + (c ? ' ' + esc(c.etiqueta) : ''), num2(x.monto)); }).join('') +
      (efectivo(est) > 0 && Number(est.recibido) > 0 ? r('Recibido', num2(est.recibido)) + r('Devuelta', num2(dev)) : '') + '<div class="hr"></div><div class="c">Gracias por su compra</div></body></html>';
  }
  var FORMAS_T = { efectivo: 'Efectivo', transferencia: 'Transferencia', deposito: 'Depósito', equipo: 'Equipo recibido' };
  function num2(n) { return Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function imprimir(html) {
    var qz = false; try { qz = typeof _qzConectado !== 'undefined' && _qzConectado && typeof qzImpresoraTickets === 'function' && !!qzImpresoraTickets() && typeof qzImprimirHtml === 'function'; } catch (_e) { qz = false; }
    if (qz) { qzImprimirHtml(html, 76, null, 1, 'tickets').then(function (ok) { if (!ok) porNavegador(html); }, function () { porNavegador(html); }); return; }
    porNavegador(html);
  }
  // En un marco oculto: una ventana nueva después de esperar al servidor la bloquea el navegador.
  function porNavegador(html) {
    var v = document.getElementById('bccfMarco'); if (v) v.remove();
    var f = document.createElement('iframe'); f.id = 'bccfMarco'; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
    f.onload = function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_e) { if (typeof toast === 'function') toast('No se pudo imprimir', 'error'); } };
    f.srcdoc = html; document.body.appendChild(f);
  }

  function pintar(d) {
    var c = document.getElementById('bccfCuerpo'); if (!c) return;
    // Si la cajera escribió algo después de preguntar al servidor, esta respuesta ya no vale para facturar.
    _sucio = ESTADO.edicion !== ESTADO.enviada; var escribiendo = guardarFoco();
    var rev = d.revision || {}, cerrada = rev.estado === 'facturada' || rev.estado === 'parcial';
    var s = d.resumen || {}, lineas = d.lineas || [], faltan = d.faltan_imeis || [];
    var tipo = s.nivel === 3 ? '<span class="bccf-pill bccf-mo">Extremo</span>' : s.nivel === 2 ? '<span class="bccf-pill bccf-mo">Por mayor</span>' : '<span class="bccf-pill bccf-az">Cliente final</span>';
    var vend = s.vendedor_nombre ? nombreCorto(s.vendedor_nombre) : ('Empleado ' + s.vendedor);
    var h = VOLVER + '<div class="bccf-card bccf-vend"><div class="bccf-av" aria-hidden="true">' + esc(iniciales(s.vendedor_nombre || s.vendedor)) + '</div>' +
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
      if (l.corto) extra += '<span class="bccf-pill bccf-er" style="height:22px">' + (l.corto.hay > 0 ? 'Hay ' + esc(l.corto.hay) : 'Sin existencia') + (l.corto.otras > 0 ? ' · ' + esc(l.corto.otras) + ' en otras' : '') + '</span>';
      h += '<div class="bccf-it"><div class="ic"><i class="ti ' + icono(l) + '"></i></div>' +
        '<div class="d">' + (Number(l.cantidad) > 1 ? '<b class="qm">' + esc(l.cantidad) + ' × </b>' : '') + esc(titulo(l.descripcion || l.codarticulo)) + (extra ? '<small>' + extra + '</small>' : '') + '</div>' +
        '<div class="q">' + esc(l.cantidad) + '</div><div class="pu">' + rd(l.precio) + '</div>' +
        '<div class="m">' + (l.precio_antes != null ? '<s>' + rd(Number(l.precio_antes) * Number(l.cantidad)) + '</s>' : '') + rd(Number(l.precio) * Number(l.cantidad)) + '</div></div>';
    });
    h += '</div><div class="bccf-res"><span>' + unidades + (unidades === 1 ? ' artículo' : ' artículos') + '</span>' + (equipos ? '<span>· ' + equipos + (equipos === 1 ? ' equipo con IMEI' : ' equipos con IMEI') + '</span>' : '') + '<span>· Prefactura del ' + esc(String(s.fecha_prefactura || '').slice(0, 10)) + '</span></div>';
    if (d.puede_cambiar && !cerrada) h += ESTADO.editando ? editorHtml(d) : '<button type="button" class="bccf-otro" id="bccfCambiar"><i class="ti ti-pencil"></i>Cambiar</button>';
    var izq = h; h = '<div class="solo-pc" style="font-size:15px;font-weight:700;margin-bottom:2px">Cobro</div>';

    if (cerrada) {
      h = '<div class="bccf-ya" role="alert"><i class="ti ti-lock"></i><b>' + (rev.estado === 'facturada' ? 'Ya facturada' : 'Facturada en parte') + '</b><span>' + (rev.factura ? 'Parece la ' + esc(rev.factura) : 'Revísela en Info Plus') + '</span></div>';
      c.innerHTML = izq; var la = document.getElementById('bccfLado'); if (la) la.innerHTML = h; pintarPie(d); enlazarVolver(); return;
    }
    if (rev.confirmar) h += '<div class="bccf-rev" role="alert"><b>' + (rev.estado === 'parecida' ? 'Posible repetida' : 'No se pudo comprobar') + '</b>' +
      (rev.estado === 'parecida' ? 'Se parece a la ' + esc(rev.factura) + '. Si la prefactura ya tiene factura en Info Plus, no la cobre.' : 'Confirme en Info Plus que no está facturada') + '<button type="button" id="bccfRevisada">' + (rev.estado === 'parecida' ? 'Es otra venta' : 'No está facturada') + '</button></div>';

    // Info Plus no devolvió la existencia: la cajera confirma cada artículo. El mismo botón pone y quita.
    if ((d.sin_dato || []).length) h += '<div class="bccf-rev" role="group" aria-label="Existencia sin confirmar"><b>Existencia sin confirmar</b>' + d.sin_dato.map(function (x) {
      return '<button type="button" class="bccf-conf" role="checkbox" aria-checked="' + !!x.confirmado + '" data-mano="' + esc(x.codarticulo) + '"><i class="ti ti-' + (x.confirmado ? 'square-check-filled' : 'square') + '"></i>Tengo ' + esc(x.cantidad) + ' × ' + esc(titulo(x.descripcion || x.codarticulo)) + '</button>'; }).join('') + '</div>';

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
    c.innerHTML = izq;
    var lado = document.getElementById('bccfLado'); if (lado) lado.innerHTML = h;
    pintarPie(d); enlazarVolver();
    c = document.getElementById('bcCajaFondo');
    var br = document.getElementById('bccfRevisada'); if (br) br.onclick = function () { ESTADO.revisada = true; preparar(); };

    Array.prototype.forEach.call(c.querySelectorAll('[data-mano]'), function (b) { b.onclick = function () {
      var k = b.getAttribute('data-mano'), i = ESTADO.enMano.indexOf(k); if (i < 0) ESTADO.enMano.push(k); else ESTADO.enMano.splice(i, 1);
      (ESTADO.ultimo.sin_dato || []).forEach(function (x) { if (String(x.codarticulo) === k) x.confirmado = i < 0; }); validarPagos(true);
    }; });

    var ii = document.getElementById('bccfImei');
    if (ii) {
      var add = function () { var v = String(ii.value || '').replace(/\D/g, ''); if (v.length < 14) { ii.focus(); return; } if (ESTADO.imeis.indexOf(v) < 0) ESTADO.imeis.push(v); preparar(); };
      ii.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      document.getElementById('bccfImeiAdd').onclick = add;
      if (!escribiendo) setTimeout(function () { ii.focus(); }, 30);
    } else if (d.listo && !escribiendo) { var fb = document.getElementById('bccfFacturar'); if (fb && window.matchMedia('(min-width:1024px)').matches) setTimeout(function () { fb.focus(); }, 30); }
    Array.prototype.forEach.call(c.querySelectorAll('.bccf-chip button'), function (b) { b.onclick = function () { ESTADO.imeis.splice(Number(b.getAttribute('data-i')), 1); preparar(); }; });
    if (escribiendo) { var fx = c.querySelector(escribiendo.sel); if (fx) { fx.value = escribiendo.v; fx.focus({ preventScroll: true }); try { fx.setSelectionRange(escribiendo.s, escribiendo.s); } catch (_e) { /* sin selección */ } } }
    enlazarPagos(c); enlazarEditor(d);
  }
  // El servidor tarda y la hoja se repinta: el campo donde se está escribiendo conserva el foco y lo escrito.
  function guardarFoco() {
    var a = document.activeElement; if (!a || a.tagName !== 'INPUT' || !a.closest('#bccfCuerpo,#bccfLado')) return null;
    var pg = a.closest('.bccf-pago'), sel = a.id ? '#' + a.id : a.hasAttribute('data-p') ? 'input[data-p="' + a.getAttribute('data-p') + '"]' : pg && a.hasAttribute('data-k') ? '.bccf-pago[data-i="' + pg.getAttribute('data-i') + '"] input[data-k="' + a.getAttribute('data-k') + '"]' : null;
    return sel ? { sel: sel, v: a.value, s: a.selectionStart == null ? a.value.length : a.selectionStart } : null;
  }

  // ---- Cambiar precio, nivel y artículos (solo con permiso) ----
  function editorHtml(d) {
    var base = d.lineas.length - ESTADO.cambios.extra.length, h = '<div class="bccf-card bccf-ed" id="bccfEd"><div class="bccf-lh"><span>Cambiar</span><button type="button" id="bccfEdFin">Listo</button></div><div class="bccf-seg" role="group" aria-label="Nivel de precio">';
    [[1, 'Final'], [2, 'Por mayor'], [3, 'Extremo']].forEach(function (n) { h += '<button type="button" data-n="' + n[0] + '" aria-pressed="' + (d.resumen.nivel === n[0]) + '">' + n[1] + '</button>'; });
    h += '</div>';
    d.lineas.forEach(function (l, i) {
      h += '<div class="bccf-edl"><div class="n">' + (i >= base ? '<button type="button" class="bccf-x" data-quita="' + (i - base) + '" aria-label="Quitar ' + esc(titulo(l.descripcion)) + '"><i class="ti ti-trash"></i></button>' : '') + '<span>' + esc(titulo(l.descripcion || l.codarticulo)) + '</span></div><label class="bccf-campo bccf-monto"><span>RD$</span><input inputmode="decimal" autocomplete="off" aria-label="Precio de ' + esc(titulo(l.descripcion)) + '" data-p="' + i + '" value="' + Number(l.precio).toFixed(2) + '"' + (i < base && Number(l.precio) === 0 ? ' disabled' : '') + '></label></div>';
    });
    return h + '<label class="bccf-campo bccf-busca"><i class="ti ti-search"></i><input id="bccfArt" autocomplete="off" placeholder="Agregar artículo" aria-label="Agregar artículo"></label><div id="bccfArtRes"></div></div>';
  }
  var _tArt = null, _nArt = 0;
  function enlazarEditor(d) {
    var a = document.getElementById('bccfCambiar'); if (a) a.onclick = function () { ESTADO.editando = true; pintar(ESTADO.ultimo); };
    var ed = document.getElementById('bccfEd'); if (!ed) return;
    var base = d.lineas.length - ESTADO.cambios.extra.length, c = ESTADO.cambios;
    document.getElementById('bccfEdFin').onclick = function () { ESTADO.editando = false; pintar(ESTADO.ultimo); };
    Array.prototype.forEach.call(ed.querySelectorAll('[data-n]'), function (b) { b.onclick = function () { c.nivel = Number(b.getAttribute('data-n')); validarPagos(); }; });
    Array.prototype.forEach.call(ed.querySelectorAll('[data-quita]'), function (b) { b.onclick = function () { c.extra.splice(Number(b.getAttribute('data-quita')), 1); ESTADO.ultimo.lineas = ESTADO.ultimo.lineas.filter(function (_l, i) { return i !== base + Number(b.getAttribute('data-quita')); }); sucio(); preparar(); }; });
    Array.prototype.forEach.call(ed.querySelectorAll('input[data-p]'), function (inp) {
      var leer = function () { return Number(String(inp.value).replace(/[^\d.]/g, '')); };
      inp.addEventListener('input', function () {
        var i = Number(inp.getAttribute('data-p')), v = leer(); if (inp.value.trim() === '' || !isFinite(v)) { sucio(); return; }
        if (i >= base) c.extra[i - base].precio = v; else c.precios[i] = { cod: d.lineas[i].codarticulo, v: v };
        validarLuego();
      });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      inp.addEventListener('change', function () {
        if (_sucio) validarPagos();
        if (inp.value.trim() === '' || !isFinite(leer())) { inp.value = Number(d.lineas[Number(inp.getAttribute('data-p'))].precio).toFixed(2); preparar(); }
      });
    });
    var q = document.getElementById('bccfArt'), res = document.getElementById('bccfArtRes');
    q.addEventListener('input', function () { clearTimeout(_tArt); _tArt = setTimeout(function () { buscarArt(q, res, d.resumen.nivel); }, 300); });
  }
  function buscarArt(q, res, nivel) {
    var pal = String(q.value || '').replace(/[^\wáéíóúñÁÉÍÓÚÑ ]/g, ' ').trim().split(/\s+/).filter(Boolean), cli = cliente(), n = ++_nArt;
    if (pal.join('').length < 3 || !cli) { res.innerHTML = ''; return; }
    cli.from('infoplus_articulos').select('codigo,descripcion,niveles,existencias').ilike('descripcion', '%' + pal.join('%') + '%').limit(8).then(function (r) {
      if (n !== _nArt || !document.body.contains(res)) return;
      if (!r || r.error) { res.innerHTML = '<div class="bccf-msg er"><span>No se pudo buscar</span></div>'; return; }
      var l = r.data || [];
      res.innerHTML = l.length ? l.map(function (x, i) { return '<div class="bccf-res1"><div class="d">' + esc(titulo(x.descripcion)) + '<small>' + rd((x.niveles || {})[nivel] || 0) + ' · Hay ' + (Number((x.existencias || {})['7']) || 0) + '</small></div><button type="button" data-g="' + i + '">Regalo</button><button type="button" data-a="' + i + '">Agregar</button></div>'; }).join('') : '<div class="bccf-nota">Sin resultados</div>';
      Array.prototype.forEach.call(res.querySelectorAll('button'), function (b) {
        b.onclick = function () {
          var g = b.hasAttribute('data-g'), x = l[Number(b.getAttribute(g ? 'data-g' : 'data-a'))];
          if (ESTADO.cambios.extra.length >= 10) return;
          var precio = g ? 0 : Number((x.niveles || {})[nivel] || 0);
          ESTADO.cambios.extra.push({ cod: String(x.codigo), precio: precio });
          ESTADO.ultimo.lineas.push({ codarticulo: String(x.codigo), descripcion: x.descripcion, cantidad: 1, precio: precio, extra: true });
          res.innerHTML = ''; q.value = ''; sucio(); preparar();
        };
      });
    }, function () { if (n === _nArt) res.innerHTML = '<div class="bccf-msg er"><span>No se pudo buscar</span></div>'; });
  }

  // ---- Pagos ----
  function sumaPagos() { return (ESTADO.pagos || []).reduce(function (a, x) { return a + (Number(x.monto) || 0); }, 0); }
  function pagosHtml(d) {
    var total = Number(d.resumen.total || 0), cuentas = d.cuentas || [], sin = !ESTADO.pagos.length, pagos = sin ? [{ forma: '', monto: 0 }] : ESTADO.pagos;
    var h = '<div class="bccf-lb2">Forma de pago</div>';
    pagos.forEach(function (x, i) {
      h += '<div class="bccf-pago" data-i="' + i + '">';
      h += '<div class="bccf-seg" role="group" aria-label="Forma del pago ' + (i + 1) + '">';
      FORMAS.forEach(function (fp, k) { h += '<button type="button" data-f="' + fp[0] + '" aria-pressed="' + (x.forma === fp[0]) + '"' + (i === 0 ? ' title="Alt+' + (k + 1) + '"' : '') + '><i class="ti ' + fp[2] + '"></i>' + fp[1] + '</button>'; });
      h += '</div>'; if (sin) { h += '</div>'; return; }
      // Con un solo pago el monto es el total: el campo solo sale al dividir.
      if (pagos.length > 1) h += '<div class="bccf-fila2"><label class="bccf-campo bccf-monto"><span>RD$</span><input inputmode="decimal" autocomplete="off" aria-label="Monto del pago ' + (i + 1) + '" data-k="monto" value="' + (x.monto ? Number(x.monto).toFixed(2) : '') + '"></label>' +
        (pagos.length > 1 ? '<button type="button" class="bccf-x bccf-quitar" aria-label="Quitar pago ' + (i + 1) + '"><i class="ti ti-trash"></i></button>' : '') + '</div>';
      // Un solo banco por factura: se elige en el primer pago por banco y vale para los demás.
      if (esBanco(x)) {
        if (pagos.filter(esBanco)[0] === x) h += '<div class="bccf-bancos" role="group" aria-label="Banco donde entró">';
        if (pagos.filter(esBanco)[0] === x) cuentas.forEach(function (c) { h += '<button type="button" data-c="' + esc(c.id) + '" aria-pressed="' + (x.cuenta === c.id) + '"><i class="ti ti-building-bank"></i>' + esc(c.etiqueta) + '</button>'; });
        if (pagos.filter(esBanco)[0] === x) h += (cuentas.length ? '' : '<span class="bccf-nota">No se pudieron leer los bancos</span>') + '</div>';
        h += '<label class="bccf-campo"><i class="ti ti-hash"></i><input autocomplete="off" placeholder="Número de referencia" aria-label="Número de referencia" data-k="referencia" value="' + esc(x.referencia || '') + '"></label><button type="button" class="bccf-conf" role="checkbox" aria-checked="' + !!x.confirmado + '"><i class="ti ti-' + (x.confirmado ? 'square-check-filled' : 'square') + '"></i>Confirmado en el banco</button>';
      }
      if (x.forma === 'efectivo') h += '<label class="bccf-campo bccf-monto"><span>Recibido RD$</span><input inputmode="decimal" autocomplete="off" aria-label="Efectivo recibido" id="bccfRecibido" value="' + (ESTADO.recibido ? Number(ESTADO.recibido).toFixed(2) : '') + '"></label>' +
        '<div class="bccf-bill">' + billetes(efectivo()).map(function (v, k) { return '<button type="button" data-r="' + v + '">' + (k ? Number(v).toLocaleString('es-DO') : 'Exacto') + '</button>'; }).join('') + '</div><div class="bccf-dev" id="bccfDev"></div>';
      if (x.forma === 'equipo') h += '<label class="bccf-campo"><i class="ti ti-device-mobile"></i><input autocomplete="off" placeholder="Equipo recibido (modelo o IMEI)" aria-label="Equipo recibido" data-k="detalle" value="' + esc(x.detalle || '') + '"></label>';
      h += '</div>';
    });
    if (sin) return h;
    var pide = (d.falta || []).filter(function (k) { return k !== 'existencia'; }).map(function (k) { return { banco: 'banco', referencia: 'referencia', confirmar: 'confirmación', equipo: 'equipo recibido' }[k] || k; });
    if (pide.length) h += '<div class="bccf-pide" role="status"><i class="ti ti-arrow-up"></i>Falta ' + esc(pide.join(', ').replace(/, ([^,]*)$/, ' y $1')) + '</div>';
    var falta = Math.round((total - sumaPagos()) * 100) / 100;
    h += '<div class="bccf-cuadre"><span id="bccfFalta" class="' + (Math.abs(falta) < 0.01 ? 'ok' : 'mal') + '">' + (Math.abs(falta) < 0.01 ? '<i class="ti ti-circle-check"></i> Pago completo' : (falta > 0 ? 'Falta ' + rd(falta, true) : 'Sobra ' + rd(-falta, true))) + '</span>' +
      (pagos.length < 3 ? '<button type="button" class="bccf-otro" id="bccfOtroPago"><i class="ti ti-plus"></i>Dividir pago</button>' : '') + '</div>';
    return h;
  }
  // Recibido y devuelta son solo de la caja: a Info Plus va el monto de la venta.
  function efectivo(est) { return Math.round((est || ESTADO).pagos.reduce(function (a, x) { return a + (x.forma === 'efectivo' ? Number(x.monto) || 0 : 0); }, 0) * 100) / 100; }
  function faltaRecibir() { return Math.round((efectivo() - (Number(ESTADO.recibido) || 0)) * 100) / 100; }
  function devuelta(est) { return efectivo(est) > 0 ? Math.max(0, Math.round(((Number(est.recibido) || 0) - efectivo(est)) * 100) / 100) : 0; }
  function billetes(t) { var o = [t]; [500, 1000, 2000].forEach(function (b) { var v = Math.ceil(t / b) * b; if (v > t && o.indexOf(v) < 0) o.push(v); }); return o; }
  function pintarDevuelta() {
    var el = document.getElementById('bccfDev'); if (!el) return;
    var f = faltaRecibir(), n = Number(ESTADO.recibido) || 0;
    el.className = 'bccf-dev' + (n && f > 0 ? ' mal' : ''); el.innerHTML = '<span>' + (n && f > 0 ? 'Falta' : 'Devuelta') + '</span><b>' + rd(n ? Math.abs(f) : 0, true) + '</b>';
    var bf = document.getElementById('bccfFacturar'); if (bf && !ESTADO.ocupado) bf.disabled = !!ESTADO.duda || !(ESTADO.ultimo && ESTADO.ultimo.listo && f <= 0) || _sucio;
  }
  var _sucio = false;
  var _tPagos = null;
  // Cualquier cambio apaga «Facturar» hasta que el servidor vuelva a revisar.
  function sucio() { _sucio = true; ESTADO.edicion++; var bf = document.getElementById('bccfFacturar'); if (bf) bf.disabled = true; }
  // «ya»: al elegir la forma se pinta enseguida; el servidor la revisa detrás.
  function validarPagos(ya) {
    if (ya === true && ESTADO.ultimo) { var u = Object.assign({}, ESTADO.ultimo, { listo: false, errores: [] }); pintar(u); }
    sucio(); clearTimeout(_tPagos); _tPagos = setTimeout(preparar, 350);
  }
  function validarLuego() { sucio(); clearTimeout(_tPagos); _tPagos = setTimeout(preparar, 900); }
  function bancoUsado(menos) { var o = ESTADO.pagos.filter(function (y) { return y !== menos && esBanco(y) && y.cuenta; })[0]; return o ? o.cuenta : ''; }
  function enlazarPagos(raiz) {
    Array.prototype.forEach.call(raiz.querySelectorAll('.bccf-pago'), function (fila) {
      var i = Number(fila.getAttribute('data-i')), x = ESTADO.pagos[i];
      Array.prototype.forEach.call(fila.querySelectorAll('.bccf-seg button'), function (b) { b.onclick = function () { var f = b.getAttribute('data-f'); if (!x) { x = { forma: f, monto: Number(ESTADO.ultimo.resumen.total || 0), cuenta: '', referencia: '', detalle: '' }; ESTADO.pagos.push(x); validarPagos(true); return; } if (x.forma === f) return; x.forma = f; x.confirmado = false; if (esBanco(x)) x.cuenta = bancoUsado(x) || x.cuenta; validarPagos(true); }; });
      Array.prototype.forEach.call(fila.querySelectorAll('.bccf-bancos button'), function (b) { b.onclick = function () { ESTADO.pagos.filter(esBanco).forEach(function (y) { y.cuenta = b.getAttribute('data-c'); y.confirmado = false; }); validarPagos(true); }; });
      var cf = fila.querySelector('.bccf-conf'); if (cf) cf.onclick = function () { x.confirmado = !x.confirmado; validarPagos(true); };
      Array.prototype.forEach.call(fila.querySelectorAll('input[data-k]'), function (inp) {
        var k = inp.getAttribute('data-k');
        inp.addEventListener('input', function () {
          x[k] = k === 'monto' ? Number(String(inp.value).replace(/[^\d.]/g, '')) || 0 : inp.value; validarLuego();
          if (k === 'monto') { var el = document.getElementById('bccfFalta'), tot = Number(ESTADO.ultimo.resumen.total || 0), fl = Math.round((tot - sumaPagos()) * 100) / 100; if (el) { el.className = Math.abs(fl) < 0.01 ? 'ok' : 'mal'; el.innerHTML = Math.abs(fl) < 0.01 ? '<i class="ti ti-circle-check"></i> Pago completo' : (fl > 0 ? 'Falta ' + rd(fl, true) : 'Sobra ' + rd(-fl, true)); } var bf = document.getElementById('bccfFacturar'); if (bf) bf.disabled = true; }
        });
        inp.addEventListener('change', function () { if (_sucio) validarPagos(); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      });
      var q = fila.querySelector('.bccf-quitar'); if (q) q.onclick = function () { ESTADO.pagos.splice(i, 1); if (ESTADO.pagos.length === 1) ESTADO.pagos[0].monto = Number(ESTADO.ultimo.resumen.total || 0); Array.prototype.forEach.call(document.querySelectorAll('.bccf-quitar'), function (z) { z.disabled = true; }); validarPagos(); };
    });
    var rec = document.getElementById('bccfRecibido');
    if (rec) {
      rec.addEventListener('input', function () { ESTADO.recibido = Number(String(rec.value).replace(/[^\d.]/g, '')) || 0; pintarDevuelta(); });
      Array.prototype.forEach.call(raiz.querySelectorAll('.bccf-bill button'), function (b) { b.onclick = function () { ESTADO.recibido = Number(b.getAttribute('data-r')); rec.value = ESTADO.recibido.toFixed(2); pintarDevuelta(); }; });
      pintarDevuelta();
    }
    var otro = document.getElementById('bccfOtroPago');
    if (otro) otro.onclick = function () {
      var tot = Number(ESTADO.ultimo.resumen.total || 0), fl = Math.round((tot - sumaPagos()) * 100) / 100;
      if (fl <= 0 && ESTADO.pagos.length) { var last = ESTADO.pagos[ESTADO.pagos.length - 1]; var mitad = Math.round(last.monto / 2 * 100) / 100; last.monto = Math.round((last.monto - mitad) * 100) / 100; fl = mitad; }
      ESTADO.pagos.push({ forma: 'transferencia', monto: fl, cuenta: bancoUsado(), referencia: '', detalle: '' });
      validarPagos();
    };
  }

  // Una lectura por adelantado al entrar, solo a quien puede facturar. Si se cierra la sesión, la lista se olvida.
  var _adelanto = 0;
  setInterval(function () {
    if (!puede()) { _pend = null; _adelanto = 0; return; }
    if (!_adelanto && document.visibilityState === 'visible') { _adelanto = 1; if (!guardada()) leerPendientes(); }
  }, 3000);
  window.abrirCajaFactura = abrir; window.renderFacturar = entrar;
  // El atajo desde Prefactura sale cuando el envío real esté encendido: antes llevaría a un paso que no se puede terminar.
  window.puedeCajaFactura = function () { return ENCENDIDO && puede(); };
  document.addEventListener('keydown', escTecla); window.addEventListener('resize', medir);
})();
