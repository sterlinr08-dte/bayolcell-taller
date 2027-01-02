/* taller-caja-factura.js · 30-nov-2026
   Pantalla «Facturar» de la barra lateral, igual que Prefactura (dueño, 23-dic-2026). Antes era un botón en Mi trabajo.
   Para la cajera (opción A del dueño: «la cajera cobra lo que ya está»), Navarrete primero.
   Arma la factura con infoplus-factura-preparar. Enviarla es infoplus-factura-enviar: apagado, salvo la prueba del dueño.
   Pasos: 1) pendiente de la lista o número  2) se lee de Info Plus  3) IMEI de cada equipo  4) forma de pago  5) facturar.
   23-dic-2026 (dueño): lista de pendientes, no deja seguir si ya está facturada, el pago empieza vacío, recibido y devuelta.
   Sin «Tarjeta»: el dueño no recibe pagos con tarjeta desde septiembre (el servidor la sigue aceptando).
   24-dic-2026 (dueño): «la misma pantalla de prefactura… no va a decir prefactura, sino factura. Y un botón de jalar esa
   prefactura pendiente». Se factura directo o jalando una pendiente, y se cambia todo antes de cobrar. Precio según la persona:
   sin «ventas_facturar_precio» solo sube; con él baja hasta el mínimo; administrador, libre. Lo decide el servidor
   (_shared/factura-carro.ts). Quien entra es cajera y vendedor; si jala una prefactura, el vendedor es el de ella.
   Solo con el permiso «Facturar prefacturas (cajera)» (ventas_facturar) o administrador; el servidor lo vuelve a revisar.
   Apagar: localStorage.bc_caja_off = '1'. */
(function () {
  'use strict';
  try { if (localStorage.getItem('bc_caja_off') === '1') return; } catch (_e) { /* sin almacenamiento */ }

  var PERMISO = 'ventas_facturar';
  var ENCENDIDO = false;   // pasa a true en la misma publicación en que el dueño apruebe el envío real (INFOPLUS_FACTURA_ENVIO)
  var ESTADO = nuevo('');
  var FORMAS = [['efectivo', 'Efectivo', 'ti-cash'], ['transferencia', 'Transf.', 'ti-building-bank'], ['deposito', 'Depósito', 'ti-cash-banknote'], ['equipo', 'Equipo', 'ti-device-mobile-down']];

  // carro = los artículos tal como se ven. En una jalada, «i» es su lugar en la prefactura; sin «i», se agregó aquí.
  function nuevo(pref) { _series = {}; return { pref: pref, clave: pref ? '' : claveNueva(), carro: pref ? null : [], tocado: false, nivel: 1, desc: 0, base: [], nivelBase: 1, cli: { cod: '1', nombre: '', tel: '', ced: '' }, conTicket: true, imeis: pref ? null : [], imeiDe: {}, imVisto: {}, imSubio: {}, enMano: [], pagos: [], recibido: null, revisada: false, edicion: 0, enviada: 0, ultimo: null }; }
  // La clave acompaña a la venta en todos sus intentos: el servidor no deja cobrarla dos veces.
  function claveNueva() { var a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (n) { return ('0' + n.toString(16)).slice(-2); }).join(''); }
  function idVenta(est) { return est.pref || 'D-' + est.clave; }
  function nombreVenta(est) { return est.pref ? 'Prefactura ' + est.pref : 'Factura de ' + rd((est.ultimo && est.ultimo.resumen.total) || 0); }
  function cliente() { return window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null); }
  // Respuesta de una función del servidor: también lee el cuerpo cuando contesta con error.
  function leerResp(r) { return (r && r.data) ? Promise.resolve(r.data) : (r && r.error && r.error.context && typeof r.error.context.json === 'function' ? r.error.context.json().catch(function () { return null; }) : Promise.resolve(null)); }
  function puede() {
    try { return typeof tienePermiso === 'function' && tienePermiso(PERMISO); } catch (_e) { return false; }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rd(n) { return 'RD$ ' + Number(n || 0).toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function titulo(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); }).replace(/\bIphone\b/g, 'iPhone').replace(/\bIpad\b/g, 'iPad').replace(/\bE-sim\b/gi, 'eSIM').replace(/\bSim\b/g, 'SIM'); }
  // Los artículos van TODOS en mayúscula (dueño, 01-ene-2027); los nombres de personas siguen con «titulo».
  function mayus(s) { return String(s || '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  // Nombre + detalle de Info Plus («CELULAR IPHONE 14 PRO MAX · 256GB»), la misma regla de Prefactura. El detalle va en letra fina debajo.
  function completo(a) { try { return (typeof _ipDescCompleta === 'function' && _ipDescCompleta(a)) || a.descripcion; } catch (_e) { return a.descripcion; } }
  function partes(l) {
    var d = String(l.descripcion || ''), i = d.indexOf(' · '), a;
    if (i < 0 && !LIBRE[String(l.codarticulo)] && (a = deCatalogo(l.codarticulo))) { var k = completo({ descripcion: d, referencia: a.referencia }); if (d) { d = k; i = d.indexOf(' · '); } }   // hecha en Info Plus: viene sin detalle
    return i < 0 ? [mayus(d || l.codarticulo), ''] : [mayus(d.slice(0, i)), mayus(d.slice(i + 3))];
  }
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
      '.bccf-hoja{position:relative;width:100%;max-width:1080px;margin:0 auto;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}',
      '.bccf-hoja,.bccf-hoja *{box-sizing:border-box}',
      '.bccf-kbd,.solo-pc{display:none}:is(.bccf-hoja,.fx-vent) :is(button,input){font-family:inherit}',
      // Hoja igual a la de Prefactura (dueño, 24-dic-2026)
      '.fx-doc{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:24px;padding:16px;box-shadow:0 1px 2px rgba(10,10,10,.05),0 12px 28px -18px rgba(10,10,10,.2)}',
      '.fx-dh{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-bottom:16px;border-bottom:1px solid rgba(15,23,42,.08);margin-bottom:16px}.fx-emp{flex:1 1 100%;min-width:0}@container bccf (min-width:600px){.fx-emp{flex:1 1 150px}}.fx-emp b{display:block;font-size:17px;font-weight:800}.fx-emp span{font-size:13px;color:#5b5951}',
      '.fx-b{min-height:44px;border-radius:14px;border:1px solid rgba(15,23,42,.12);background:#fff;color:#0f172a;font:600 14px/1.1 inherit;font-family:inherit;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 13px;cursor:pointer;white-space:nowrap}.fx-b i{font-size:18px}.fx-dh .fx-b{flex:1 0 auto}@container bccf (max-width:460px){.fx-dh{gap:8px 6px}.fx-dh .fx-b{padding:0 8px}.fx-dh .fx-b:not(.fx-jala) i{display:none}}.fx-b:active{transform:scale(.97)}',
      '.fx-jala{border-color:rgba(15,23,42,.24)}.fx-jala b{min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:#0f172a;color:#fff;font-size:13px;display:inline-grid;place-items:center}.fx-jala b:empty{display:none}',
      '.fx-franja{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 8px;background:#f8fafc;border:1px solid rgba(15,23,42,.08);border-radius:16px;padding:16px}.fx-c{min-width:0}.fx-c:first-child,.fx-c:has(.bccf-seg){grid-column:1/-1}.fx-c>span{display:block;font-size:13px;font-weight:600;color:#475569;margin-bottom:8px}',
      '.fx-cli,.fx-fijo{width:100%;min-height:48px;border-radius:12px;border:1px solid rgba(15,23,42,.14);background:#fff;display:flex;align-items:center;gap:8px;padding:0 12px;font:600 15px/1.2 inherit;font-family:inherit;color:#0f172a;text-align:left}.fx-cli{cursor:pointer}.fx-cli .n,.fx-fijo{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fx-cli .n{flex:1;min-width:0}.fx-cli .c{color:#475569;font-size:14px}.fx-fijo{background:rgba(255,255,255,.55);display:block;line-height:46px}',
      '.fx-c .bccf-seg{margin:0;background:#e9eef5;padding:2px}.fx-c .bccf-seg button{font-size:13px;padding:0 4px}.fx-c .bccf-seg button{border-radius:10px}.fx-c .bccf-seg button[aria-pressed="true"]{font-weight:700}',
      '.fx-datos{display:grid;grid-template-columns:1fr;gap:16px;margin-top:16px}.fx-datos label{display:block;font-size:13px;font-weight:600;color:#475569}.fx-datos input{display:block;width:100%;height:48px;margin-top:8px;border:1px solid rgba(15,23,42,.14);border-radius:12px;padding:0 14px;font-size:16px;color:#0f172a;background:#fff}',
      '.fx-rap{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:16px}.fx-rap button{min-height:64px;border:1px solid rgba(15,23,42,.1);border-radius:14px;background:#fff;color:#0f172a;font-family:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;padding:6px 2px}.fx-rap i{font-size:20px;color:#475569}.fx-rap b{font-size:13px}.fx-rap small{font-size:13px;color:#64748b;white-space:nowrap}.fx-rap button[aria-pressed="true"]{border-color:#15803d;background:#f0fdf4}.fx-rap button[aria-pressed="true"] i{color:#15803d}',
      '.fx-busca{position:relative;margin-top:16px}#bccfArtRes{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:5;background:#fff;border:1px solid rgba(15,23,42,.12);border-radius:14px;box-shadow:0 18px 40px -16px rgba(15,23,42,.35);max-height:min(420px,55dvh);overflow:auto;padding:4px}#bccfArtRes:empty{display:none}',
      '.fx-op{width:100%;min-height:56px;border:0;border-radius:10px;background:transparent;font-family:inherit;color:#0f172a;text-align:left;display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer}.fx-op:hover,.fx-op:focus-visible{background:rgba(59,130,246,.08)}.fx-op .d{flex:1;min-width:0;font-size:15px;font-weight:600}.fx-op small{display:block;font-size:13px;font-weight:500;color:#64748b;margin-top:2px}.fx-op .m{font-weight:700;font-size:15px;white-space:nowrap}.fx-op.sin .m,.fx-op.sin .d{color:#94a3b8}',
      '.fx-its{border:1px solid rgba(15,23,42,.1);border-radius:16px;margin-top:16px;overflow:hidden}.fx-th{display:none}.fx-it{display:grid;grid-template-columns:minmax(0,1fr) auto 44px;gap:8px;align-items:center;padding:16px;border-top:1px solid rgba(15,23,42,.08)}.fx-it:first-child{border-top:0}.fx-it .c{display:none}.fx-it .d{font-size:15px;font-weight:600;line-height:1.25;min-width:0}.fx-it .d small{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:4px;font-size:13px;font-weight:500;color:#64748b}.fx-it .d small .fx-fino{font-size:13px;overflow-wrap:anywhere}.fx-it .d input{width:100%;height:44px;border:1px solid rgba(15,23,42,.14);border-radius:10px;padding:0 10px;font-size:16px;font-weight:600}',
      '.fx-it .m{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}.fx-it .m s{display:block;color:#94a3b8;font-weight:500;font-size:13px}.fx-it .x{width:44px;height:44px;border:1px solid rgba(15,23,42,.1);border-radius:12px;background:#fff;color:#475569;font-size:18px;cursor:pointer;display:grid;place-items:center}',
      // Celular: el nombre a todo el ancho y el importe al lado del detalle («las letras queden horizontales», dueño 01-ene-2027)
      '@container bccf (max-width:759.9px){.fx-it .d{grid-area:1/1/2/3}.fx-it .x{grid-area:1/3;align-self:start}.fx-it .m{grid-area:1/2;align-self:end;pointer-events:none}.fx-it .m s{display:inline;margin-left:6px}.fx-it .d small{padding-right:calc(var(--im,13)*9px + 8px);min-height:20px}.fx-it:has(.fx-im) .d small{padding-right:0}}',
      '.fx-l2{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}.fx-pr{width:100%;height:48px;border:1px solid rgba(15,23,42,.14);border-radius:12px;text-align:right;padding:0 12px;font-size:16px;font-weight:600;color:#0f172a;background:#fff;font-variant-numeric:tabular-nums}.fx-ct{display:flex;border:1px solid rgba(15,23,42,.14);border-radius:12px;background:#fff;height:48px}.fx-ct button{width:46px;border:0;background:transparent;font-size:20px;color:#0f172a;cursor:pointer}.fx-ct input{width:44px;border:0;background:transparent;text-align:center;font-size:16px;font-weight:600;color:#0f172a;-moz-appearance:textfield}.fx-it input:disabled{background:#f8fafc;color:#64748b}',
      // 31-dic-2026 (dueño): un solo total grande, el de la barra de cobrar; naranja solo para cobrar y lo demás neutro.
      '.fx-pie{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin-top:16px}.bccf-der:has(#bccfLado:empty){display:none}#bccfLado{padding:0}#bccfLado .bccf-pago .bccf-seg{display:grid;grid-template-columns:1fr 1fr}#bccfLado>.bccf-lb2:first-child{margin-top:0}.fx-tot{border:1px solid rgba(15,23,42,.1);border-radius:16px;padding:16px;font-size:15px;color:#475569;align-self:start}.fx-tot div{display:flex;justify-content:space-between;align-items:baseline;gap:8px;min-height:32px}.fx-tot b{color:#0f172a;font-variant-numeric:tabular-nums;white-space:nowrap}.fx-tot .t{display:none}',
      '.fx-tot{order:-1}.fx-desc{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:4px 0}.fx-desc .fx-pr{width:140px;flex:none}',
      '.modo-hecha #bccfTop,.modo-hecha #bccfTotales,.modo-fin #bccfTop,.modo-fin #bccfTotales,.modo-ya #bccfTop .fx-rap,.modo-ya #bccfTop .fx-busca{display:none}.modo-hecha #bccfLado{border:0;padding:0}',
      '.fx-can{min-height:54px;padding:0 14px;border:1px solid rgba(15,23,42,.14);border-radius:999px;background:#fff;color:#475569;font-size:15px;font-weight:600;cursor:pointer;white-space:nowrap}.fx-can[hidden]{display:none}.fx-can:active{transform:scale(.97)}',
      '.bcm-imp{width:22px;height:22px;flex:none;overflow:visible;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.bcm-imp svg{width:24px;height:12px;overflow:hidden}.fx-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px}.fx-btns:has(.fx-can:not([hidden])){grid-template-columns:auto 1fr 1fr}@media(max-width:480px){.fx-btns:has(.fx-can:not([hidden])){gap:8px}.fx-btns:has(.fx-can:not([hidden])) .bccf-pri>i{display:none}.fx-btns .fx-can{padding:0 12px}}.bccf-pri.fx-solo{background:#fff!important;color:#b8401f!important;border:1.5px solid #c2410c!important;box-shadow:none}.fx-btns .bccf-pri{padding:0 10px;white-space:nowrap}.bccf-pri.fx-rojo{background:#fff!important;color:#b91c1c!important;border:1.5px solid #fca5a5!important;box-shadow:none;margin-top:10px}',
      '.fx-velo{position:fixed;inset:0;z-index:9990;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}.fx-velo[hidden]{display:none}.fx-vent{background:#fff;border-radius:20px;width:100%;max-width:540px;max-height:min(720px,calc(100dvh - 32px));display:flex;flex-direction:column;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;box-shadow:0 24px 60px -20px rgba(15,23,42,.5)}.fx-vent,.fx-vent *{box-sizing:border-box}.fx-vent header{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 8px 18px;font-size:17px;font-weight:700;flex:none}.fx-vent .cu{padding:0 16px 16px;overflow:auto;min-height:0}.fx-vent .bccf-campo{margin:0 0 8px}.fx-vent .bccf-tabs{margin:0 0 10px}',
      '@container bccf (min-width:760px){',
      ' .fx-doc{padding:24px}.fx-c:first-child,.fx-c:has(.bccf-seg){grid-column:auto}#bccfLado .bccf-pago .bccf-seg{display:flex}.fx-dh .fx-b{flex:none}.fx-franja{grid-template-columns:minmax(0,1.5fr) minmax(0,1.3fr) minmax(0,.8fr) minmax(0,1fr)}.fx-datos{grid-template-columns:repeat(3,minmax(0,1fr))}.fx-rap button{flex-direction:row;gap:8px}.fx-rap .tx{text-align:left}',
      ' .fx-th,.fx-it{display:grid;grid-template-columns:64px minmax(0,1fr) 128px 140px 124px 44px;gap:16px;align-items:center;padding:8px 16px}.fx-th{background:#f8fafc;font-size:13px;font-weight:600;color:#475569;min-height:40px}.fx-th+.fx-it{border-top:0}.fx-th span:nth-child(n+3){text-align:right}.fx-th span:nth-child(4){text-align:center}.fx-it .c{display:block;font-size:14px;color:#64748b}.fx-it .d .cod{display:none}.fx-l2{display:contents}.fx-it .d{order:0}.fx-it .c{order:-1}.fx-it .fx-l2>*{order:1}.fx-it .m{order:2}.fx-it .x{order:3}',
      // Forma de pago en PC (30-dic-2026, dueño: «corregir los espacios largos»): dos columnas, y cada dato junto a su nombre.
      ' #bccfLado .bccf-pago{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}#bccfLado .bccf-pago>*{margin:0}#bccfLado .bccf-pago>:is(.bccf-seg,.bccf-bancos,.bccf-dev){grid-column:1/-1}#bccfLado .bccf-fila2{align-items:center}#bccfLado .bccf-fila2>*{margin:0}#bccfLado .bccf-pago:has(.bccf-bancos) .bccf-fila2{grid-column:1/-1;width:calc(50% - 4px)}',
      ' #bccfLado .bccf-campo:has([data-k="detalle"]){grid-column:1/-1}#bccfLado .bccf-campo>i+input{padding-left:2px}#bccfLado .bccf-conf{text-align:left;white-space:nowrap;padding:0 12px!important;gap:8px;font-size:14px!important} #bccfLado .bccf-bill button{min-height:50px}#bccfLado .bccf-pago:has(.bccf-fila2) .bccf-bill{grid-column:1/-1}#bccfLado .bccf-pago:has(.bccf-fila2) .bccf-bill button{flex:0 1 132px}#bccfLado .bccf-dev{justify-content:flex-start;gap:10px;padding:2px 4px}#bccfLado .bccf-cuadre{justify-content:flex-start;gap:12px}#bccfLado .bccf-cuadre .bccf-otro{order:-1}',
      ' .fx-pie{grid-template-columns:minmax(0,1.7fr) minmax(260px,1fr)}.fx-tot{order:0}.modo-hecha .fx-pie{grid-template-columns:1fr}',
      '}',
      '@media(min-width:900px){#facturarContenido #bccfPie.bccf-pie{display:flex;align-items:center;gap:20px;position:fixed;z-index:60;bottom:0;left:50%;transform:translateX(-50%);width:min(1080px,100%);margin:0;border-radius:18px 18px 0 0;border-bottom:0}.bccf-fondo:has(+ #bccfPie.bccf-pie){padding-bottom:120px}#facturarContenido .bccf-pie .bccf-tot{margin:0;flex:1;justify-content:flex-start;gap:16px;align-items:center}#facturarContenido .bccf-pie .bccf-tot b{font-size:34px;font-weight:800;letter-spacing:-.02em}#facturarContenido .fx-btns{grid-template-columns:168px 168px!important}#facturarContenido .fx-btns:has(.fx-can:not([hidden])){grid-template-columns:auto 168px 168px!important}#facturarContenido .bccf-pie .bccf-nota{order:-1;margin:0}#facturarContenido .bccf-pie .bccf-kbd{display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:6px;font-size:12px;font-weight:600}#facturarContenido .bccf-pie .bccf-sig{width:auto;margin:0}}',
      // Fija, como la barra de Prefactura: «sticky» depende de quién se desplaza y en el teléfono no agarra.
      '@media(max-width:899px){#facturarContenido #bccfPie.bccf-pie{position:fixed;left:0;right:0;bottom:0;z-index:60;margin:0;border-radius:18px 18px 0 0;border-width:1px 0 0;padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px))}.bccf-fondo:has(+ #bccfPie.bccf-pie){padding-bottom:180px}#facturarContenido .bccf-pie .bccf-tot{align-items:center;margin-bottom:8px}#facturarContenido .bccf-pie .bccf-tot b{font-size:clamp(22px,6.9vw,28px);font-weight:800;letter-spacing:-.02em}#facturarContenido .bccf-pie .bccf-tot{gap:12px}#facturarContenido .bccf-pie .bccf-nota{margin-top:6px}}',
      // Con «Cancelar» en pantallas medianas: la nota va arriba y los botones se ajustan, para que el total no choque.
      '@media(min-width:900px) and (max-width:1219px){#facturarContenido .bccf-pie:has(.fx-can:not([hidden])){flex-wrap:wrap;gap:8px 16px}#facturarContenido .bccf-pie:has(.fx-can:not([hidden])) .bccf-nota{flex:1 1 100%;justify-content:flex-start}#facturarContenido .bccf-pie .fx-btns:has(.fx-can:not([hidden])){grid-template-columns:auto 140px 140px!important;gap:8px}#facturarContenido .bccf-pie:has(.fx-can:not([hidden])) .bccf-kbd{display:none}}',
      '@media(min-width:1025px){#facturarContenido #bccfPie.bccf-pie{left:calc(50% + var(--bcpf-menu,38px));width:min(1080px,calc(100% - 120px))}}',
      '#bccfDev,#bccfRecibido{scroll-margin-bottom:200px}@media(max-width:899px){#facturarContenido .fx-fijo{font-size:14px;padding:0 9px}}',
      '.bccf-res{display:flex;gap:8px;flex-wrap:wrap;margin:10px 2px 0;color:#64748b;font-size:13px}',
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
      '.fx-im{display:inline-flex;align-items:center;gap:6px;min-height:44px;margin-top:6px;padding:0 12px;white-space:nowrap;border-radius:22px;border:1px solid #bbf7d0;background:#f0fdf4;color:#15803d;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;cursor:pointer}.fx-im.falta{border-color:#fdba74;background:#fff7ed;color:#9a3412}.fx-im:disabled{cursor:default}.fx-im i{font-size:17px}',
      '#bccfImv .cu{padding-top:6px}.fx-imf{width:100%;justify-content:center;margin:12px 0 0;min-height:48px}',
      '.fx-ims{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.fx-ims button{min-height:48px;padding:0 12px;border:1px solid rgba(15,23,42,.14);border-radius:12px;background:#fff;color:#475569;font-size:16px;font-variant-numeric:tabular-nums;cursor:pointer}.fx-ims button b{color:#0f172a;font-weight:700}.fx-ims button i{margin-right:6px;color:#e4572e;font-size:16px}.imv-vol{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;flex:none;border:1px solid rgba(15,23,42,.14);border-radius:22px;background:#fff;color:#0f172a;font-size:15px;font-weight:600;cursor:pointer}#bccfImv header{gap:12px;padding-right:16px}.imv-pie{flex:none;display:flex;justify-content:flex-end;padding:12px 16px 16px;border-top:1px solid rgba(15,23,42,.08)}.imv-pie .bccf-pri{width:auto;min-width:140px;margin:0}.muchos .bccf-chips{max-height:152px;overflow:auto;overscroll-behavior:contain}.imv-n:not(:has(b,button)){display:none}.imv-fijo{position:sticky;top:-6px;z-index:1;background:#fff;padding:6px 0 10px;margin-top:-6px}.imv-n{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;margin-top:8px;font-size:13px;font-weight:600;color:#475569}.imv-n b{font-size:20px;color:#0f172a;font-variant-numeric:tabular-nums}.imv-n button{min-height:44px;padding:0 16px;border:1px solid rgba(15,23,42,.14);border-radius:22px;background:#fff;color:#0f172a;font-size:14px;font-weight:600;cursor:pointer}.muchos .fx-ims{grid-template-columns:repeat(auto-fill,minmax(148px,1fr))}.muchos .fx-ims button{padding:0 4px;font-size:15px}@media(max-width:1023px){.muchos .fx-ims button i{display:none}}@media(min-width:1024px){#bccfImv .muchos{max-width:820px}.muchos .fx-ims{grid-template-columns:repeat(4,1fr)}.muchos .fx-ims button{font-size:16px}}.fx-ims button:active{background:#fff7ed}.fx-imn{font-size:14px;color:#64748b;line-height:1.4;margin:0}',
      '.bccf-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}',
      '.bccf-chip{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 4px 0 12px;border-radius:22px;background:#f0fdf4;color:#15803d;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}',
      '.bccf-chip button{width:44px;height:44px;border:0;background:transparent;color:#15803d;font-size:16px;cursor:pointer}',
      ':is(.bccf-seg,.bccf-tabs){display:flex;background:#f1f5f9;border-radius:12px;padding:4px;margin-top:16px}',
      ':is(.bccf-seg,.bccf-tabs) button{flex:1;min-height:44px;border:0;border-radius:8px;background:transparent;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:600;color:#475569;cursor:pointer;transition:background .15s,box-shadow .15s}',
      ':is(.bccf-seg,.bccf-tabs) button[aria-pressed="true"]{background:#fff;color:#0f172a;box-shadow:0 2px 8px rgba(15,23,42,.12)}',
      '.bccf-lb2{font-size:13px;font-weight:600;color:#475569;margin:14px 2px 6px}',
      '.bccf-pago{background:#fff;border:1px solid rgba(15,23,42,.08);border-radius:20px;padding:8px;margin-bottom:8px}.bccf-pago .bccf-seg{margin-top:0}',
      '.bccf-pago .bccf-seg button{font-size:13px;gap:4px;padding:0 4px}',
      '.bccf-fila2{display:flex;gap:8px;align-items:center;margin-top:8px}.bccf-fila2 .bccf-campo{flex:1;min-width:0;margin:0}',
      '.bccf-monto span{color:#64748b;font-weight:600;font-size:15px}.bccf-monto input{text-align:right}',
      '.bccf-pago .bccf-campo{margin:8px 0 0;min-height:50px}.bccf-pago .bccf-campo input{height:48px;font-size:16px}',
      '.bccf-bancos{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}',
      '.bccf-bancos button{min-height:44px;border-radius:12px;border:1px solid rgba(15,23,42,.12);background:#fff;font-size:13px;font-weight:600;color:#334155;display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;padding:0 6px}',
      '.bccf-bancos button[aria-pressed="true"]{border-color:#1d4ed8;background:rgba(59,130,246,.1);color:#1d4ed8;box-shadow:0 0 0 3px rgba(59,130,246,.14)}',
      '.bccf-conf{width:100%;min-height:48px;margin-top:8px;border:1px solid rgba(15,23,42,.12);border-radius:12px;background:#fff;display:flex;align-items:center;gap:10px;padding:0 14px;font-size:15px;font-weight:600;color:#334155;cursor:pointer}.bccf-conf i{font-size:22px;color:#94a3b8}.bccf-conf[aria-checked="true"]{border-color:#86efac;background:#f0fdf4;color:#15803d}.bccf-conf[aria-checked="true"] i{color:#15803d}',
      '.bccf-pide{display:flex;gap:6px;align-items:center;margin:0 2px 8px;font-size:14px;font-weight:600;color:#b45309}',
      '.bccf-imal{font-size:14px;font-weight:600;color:#b91c1c}.bccf-imal:not(:empty){margin-top:8px}',
      '.bccf-cuadre{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:2px 2px 0}',
      '.bccf-cuadre span{font-size:14px;font-weight:700;display:inline-flex;gap:6px;align-items:center}.bccf-cuadre .ok{color:#15803d}.bccf-cuadre .mal{color:#b45309}',
      '.bccf-otro{min-height:44px;border:0;background:transparent;color:#0f172a;font-weight:600;font-size:14px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;padding:0 6px}',
      '.bccf-msg{display:flex;gap:8px;align-items:flex-start;margin-top:10px;padding:10px 12px;border-radius:12px;font-size:13px;line-height:1.35}',
      '.bccf-msg i{font-size:18px;flex:none}.bccf-msg.er{background:#fef2f2;color:#b91c1c}.bccf-msg.av{background:#fef3c7;color:#92400e}',
      '.bccf-cargando{display:flex;align-items:center;gap:10px;padding:18px 4px;color:#64748b;font-size:14px}',
      '.bccf-spin{width:18px;height:18px;border-radius:50%;border:2px solid #cbd5e1;border-top-color:#1d4ed8;animation:bccfR .8s linear infinite}@keyframes bccfR{to{transform:rotate(360deg)}}',
      '.bccf-vacio{text-align:center;color:#64748b;font-size:14px;padding:22px 8px 8px}.bccf-vacio i{display:block;font-size:40px;color:#cbd5e1;margin-bottom:6px}',
      '#bccfPie,#bccfPie *{box-sizing:border-box}#bccfPie{max-width:1080px;margin:0 auto;color:#0f172a;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif}#bccfPie button{font-family:inherit}#bccfPie.bccf-pie{position:sticky;bottom:0;z-index:4;margin-top:12px;padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));border:1px solid rgba(15,23,42,.08);background:#fff;border-radius:20px;box-shadow:0 -8px 20px rgba(15,23,42,.06)}',
      '.bccf-tot{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}.bccf-tot span{color:#475569;font-size:13px}.bccf-cobra{display:block;font-size:13px;font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bccf-tot span{min-width:0}.bccf-tot b{white-space:nowrap;flex:none;font-size:26px;font-variant-numeric:tabular-nums}',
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
      '.bccf-it s{color:#94a3b8;font-weight:500;font-size:13px;display:block}',
      // Los estilos generales del taller cambian botones y campos dentro de #app: aquí mandan las medidas de esta pantalla.
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pri{min-height:54px!important;font-size:16px!important}',
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pe{min-height:64px!important}#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pe[aria-current="true"]{box-shadow:inset 3px 0 0 #1d4ed8!important}',
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-campo{letter-spacing:0!important}#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-campo input{min-height:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;outline:0!important;color:#0f172a!important;font-size:16px!important}',
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .bccf-pago .bccf-seg button{font-size:13px!important}#app #v-facturar#v-facturar#v-facturar#v-facturar :is(.bccf-bill button,.bccf-otro,.bccf-volver,.bccf-scan,.bccf-tabs button){font-size:14px!important}',
      '#app #v-facturar#v-facturar#v-facturar#v-facturar .fx-ct input{border:0!important;background:transparent!important;box-shadow:none!important;outline:0!important;min-height:0!important;height:46px!important;border-radius:0!important;padding:0!important}#app #v-facturar#v-facturar#v-facturar#v-facturar .fx-pr{height:48px!important;min-height:48px!important}#app #v-facturar#v-facturar#v-facturar#v-facturar .fx-b{font-size:14px!important}',
      '.bccf-vu.bccf-vu{background:#fffbeb;border-color:#fcd34d;color:#713f12;gap:8px}.bccf-vu.bccf-vu button{background:#b45309}.bccf-vu.bccf-vu .q{background:transparent;color:#713f12;width:44px;padding:0;font-size:18px}',
      '.bccf-dv{display:flex;align-items:center;gap:12px;background:#f0fdf4;border:1px solid #86efac;border-radius:14px;padding:8px 8px 8px 14px;margin-bottom:10px;color:#14532d}.bccf-dv span{flex:1;min-width:0;font-size:15px;font-weight:700}.bccf-dv small{display:block;font-size:13px;font-weight:500;line-height:1.25}.bccf-dv b{font-size:20px;white-space:nowrap;font-variant-numeric:tabular-nums}.bccf-dv button{min-height:44px;padding:0 14px;border:0;border-radius:12px;background:#15803d;color:#fff;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}',
      '.bccf-info{border:0;background:transparent;color:#64748b;min-width:44px;min-height:44px;margin:-12px -10px;cursor:pointer;font-size:16px}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // Teclado (PC): F2 buscar artículo · F9 cobrar · F10 nueva · Alt+1–4 forma de pago · Ctrl+Enter cobra e imprime.
  function escTecla(e) {
    var vista = document.getElementById('v-facturar'); if (!vista || !vista.classList.contains('active') || !document.getElementById('bcCajaFondo')) return;
    if (document.getElementById('modalBuscadorArt')) return;
    if (_busca && _busca.abierta()) { if (e.key === 'Escape') _busca.cerrar(); if (/^F(2|9|10)$/.test(e.key)) e.preventDefault(); return; }   // con la ventana de artículos abierta no se cobra ni se limpia
    var enCampo = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    var mc = document.getElementById('modalConfirm'); if (mc) { if (e.key === 'Escape') { var no = mc.querySelector('#confCancel'); if (no) no.click(); } return; }
    var velo = document.querySelector('#facturarContenido .fx-velo:not([hidden])');
    if (e.key === 'Escape') { if (velo) { cerrarVent(velo); return; } var rs = document.getElementById('bccfArtRes'); if (rs) rs.innerHTML = ''; if (enCampo && vista.contains(e.target)) e.target.blur(); return; }
    if (velo) return;
    if (e.key === 'F2') { e.preventDefault(); var i = document.getElementById('bccfArt'); if (i && i.offsetParent && !abrirBusca('')) { i.focus(); i.select(); } return; }
    if (e.key === 'F10') { e.preventDefault(); nueva(); return; }
    if (e.key === 'F9') { e.preventDefault(); var s = document.getElementById('bccfCobrar'); if (s && !s.disabled) s.click(); return; }
    var dig = /^Digit([1-4])$/.exec(e.code || '');
    if (e.altKey && dig && !enCampo) { e.preventDefault(); var b = document.querySelector('.bccf-pago[data-i="0"] .bccf-seg button[data-f="' + FORMAS[Number(dig[1]) - 1][0] + '"]'); if (b) b.click(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { var f = document.getElementById('bccfFacturar'); if (f && !f.disabled) { e.preventDefault(); f.click(); } }
  }
  function pintarLadoVacio() { var l = document.getElementById('bccfLado'), k = document.getElementById('bccfTotales'); if (l) l.innerHTML = ''; if (k) k.innerHTML = ''; }

  // abrir(número): lleva a la vista Facturar; desde Prefactura llega con la recién guardada.
  function abrir(num) {
    if (document.getElementById('bcCajaFondo') && aMedias()) { dejar().then(function (si) { if (si) armar(num); else if (typeof nav === 'function') nav('facturar'); }); return; }
    armar(num);
  }
  function armar(num) {
    if (!puede()) { if (typeof toast === 'function') toast('No tiene permiso para facturar.', 'error'); return; }
    var vista = document.getElementById('v-facturar'), caja = document.getElementById('facturarContenido'); if (!vista || !caja) return;
    if (!vista.classList.contains('active') && typeof nav === 'function') { nav('facturar'); if (!vista.classList.contains('active')) return; }
    css(); guardarDevuelta(); ESTADO = nuevo('');
    caja.innerHTML = '<div class="bccf-fondo" id="bcCajaFondo"><div class="bccf-hoja"><div class="fx-doc">' +
      '<div class="fx-dh"><div class="fx-emp"><b id="bccfTit">Factura</b><span id="bccfSub"></span></div>' +
      '<button type="button" class="fx-b fx-jala" id="bccfJalar" aria-haspopup="dialog"><i class="ti ti-search"></i>Prefactura<b id="bccfCuantas"></b></button>' +
      '<button type="button" class="fx-b" id="bccfVerH" aria-haspopup="dialog"><i class="ti ti-history"></i>Cobradas</button>' +
      '<button type="button" class="fx-b" id="bccfNueva"><i class="ti ti-plus"></i>Nueva</button></div>' +
      '<div id="bccfDevs"></div><div id="bccfVuelven"></div><div id="bccfTop"></div><div class="bccf-izq"><div id="bccfCuerpo"></div></div>' +
      '<div class="fx-pie"><div class="bccf-der"><div id="bccfLado"></div></div><div class="fx-tot" id="bccfTotales"></div></div></div></div></div><div id="bccfPie"></div>' +
      // Fuera de la hoja: una ventana fija dentro de un contenedor medido se descoloca en Safari.
      '<div class="fx-velo" id="bccfVent" data-bcbp-no hidden><div class="fx-vent" role="dialog" aria-modal="true" aria-label="Facturas"><header><span id="bccfVentT">Por cobrar</span><button type="button" class="bccf-x" data-cierra aria-label="Cerrar"><i class="ti ti-x"></i></button></header><div class="cu">' +
      '<div class="bccf-tabs" id="bccfTabs" role="group" aria-label="Facturas"><button type="button" data-l="pendientes">Por cobrar</button><button type="button" data-l="hechas">Cobradas</button></div>' +
      '<label class="bccf-campo" for="bccfPref"><i class="ti ti-search"></i><input id="bccfPref" autocomplete="off" placeholder="Número, cliente o artículo" aria-label="Buscar factura">' +
      '<button type="button" class="bccf-scan" id="bccfBuscar" aria-label="Jalar la prefactura con ese número"><i class="ti ti-arrow-right"></i></button></label><div id="bccfLista"></div></div></div></div>' +
      '<div class="fx-velo" id="bccfOtra" data-bcbp-no hidden></div><div class="fx-velo" id="bccfImv" data-bcbp-no hidden></div>';
    medir(); pintarDevueltas(); pintarVuelven();
    var inp = document.getElementById('bccfPref');
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); buscar(); } });
    inp.addEventListener('input', filtrar);
    document.getElementById('bccfBuscar').onclick = buscar;
    _tab = 'pendientes'; _hecha = '';
    Array.prototype.forEach.call(document.querySelectorAll('#bccfTabs button'), function (b) { b.onclick = function () { _tab = b.getAttribute('data-l'); inp.value = ''; lista(); }; });
    Array.prototype.forEach.call(caja.querySelectorAll('.fx-velo'), function (v) { v.addEventListener('click', function (e) { if (e.target === v || (e.target.closest && e.target.closest('[data-cierra]'))) cerrarVent(v); }); });
    document.getElementById('bccfJalar').onclick = function () { abrirLista('pendientes'); };
    document.getElementById('bccfVerH').onclick = function () { abrirLista('hechas'); };
    document.getElementById('bccfNueva').onclick = nueva;
    if (typeof num === 'string' && /^\d+$/.test(num)) { jalar(num); return; }
    enBlanco(); contar(); leerPendientes().then(contar); pedirSugeridos(); leerSinDato();
  }
  // ---- Ventanas ----
  var _antes = null;
  function abrirVent(v) { _antes = document.activeElement; v.hidden = false; }
  function cerrarVent(v) { v.hidden = true; if (window.bcMov && window.bcMov.cerro) window.bcMov.cerro(); if (v.id === 'bccfOtra') { v.innerHTML = ''; _vigila = 0; } if (_antes && document.body.contains(_antes)) _antes.focus({ preventScroll: true }); _antes = null; }
  function abrirLista(tab) {
    _tab = tab; var i = document.getElementById('bccfPref'); i.value = ''; abrirVent(document.getElementById('bccfVent')); lista();
    // En el teléfono no se abre el teclado encima de la lista.
    if (window.matchMedia('(min-width:1024px)').matches) setTimeout(function () { i.focus(); }, 30);
  }
  function contar() { var c = document.getElementById('bccfCuantas'), g = guardada(); if (c) c.textContent = g && g.prefacturas.length ? g.prefacturas.length + (g.hay_mas ? '+' : '') : ''; }
  // Lo escrito y sin cobrar no se pierde por un toque.
  function aMedias() { var e = ESTADO; return !!(e.carro && e.carro.length && (e.tocado || !e.pref) && !e.fin && !e.ocupada && !e.duda); }
  function dejar() {
    return !aMedias() ? Promise.resolve(true) : Promise.resolve(typeof confirmar === 'function' ? confirmar('¿Dejar esta factura sin cobrar?', { ok: 'Dejarla' }) : true);
  }
  // «Cancelar» (dueño, 31-dic-2026: «ponlo smart»): limpia de una vez y el mismo botón dice «Deshacer» unos segundos, hasta que se empiece otra.
  // Solo limpia aquí: en Info Plus no anula ni toca nada. Con una factura enviándose o en duda no sale: ya pudo gastar su NCF.
  var _desh = null, _tDesh = 0, _vDesh = 0;
  function hayAlgo() { var e = ESTADO; return !!(e && (e.pref || (e.carro && e.carro.length) || (e.pagos && e.pagos.length) || e.cli.cod !== '1' || e.cli.nombre || e.cli.tel || e.cli.ced)); }
  function trancada(e) { return !!(e.ocupada || e.duda || e.fin || _hecha); }
  function verCancelar() {
    verQuita();
    if (_desh && (hayAlgo() || trancada(ESTADO))) { _desh = null; clearTimeout(_tDesh); }
    var b = document.getElementById('bccfCancelar'); if (!b) return;
    b.hidden = trancada(ESTADO) || !(hayAlgo() || _desh); var t = _desh ? 'Deshacer' : (window.bcMov && window.bcMov.preguntando && window.bcMov.preguntando() ? '¿Cancelar?' : 'Cancelar'); if (b.textContent !== t) b.textContent = t;
  }
  function cancelar() {
    if (_desh && Date.now() - _vDesh < 500) return;   // el segundo clic de un doble clic
    if (_desh) { var v = _desh; _desh = null; clearTimeout(_tDesh); if (!hayAlgo() && !trancada(ESTADO)) reponer(v); return; }
    var est = ESTADO; if (trancada(est) || !hayAlgo()) return;
    if (window.bcMov && window.bcMov.recien && window.bcMov.recien(document.getElementById('bccfCancelar'))) return;   // venía de cerrar la ventana de artículos
    clearTimeout(_tPagos); volverALista(); _desh = est; _vDesh = Date.now(); pintarPie(ESTADO.ultimo); clearTimeout(_tDesh);
    _tDesh = setTimeout(function () { if (_desh !== est) return; _desh = null; if (!trancada(ESTADO)) pintarPie(ESTADO.ultimo); }, window.__bccfDeshacer || 10000);
  }
  // Vuelve a poner en pantalla una venta que se había soltado, tal como estaba y con su misma clave.
  function reponer(est) {
    if (!est.carro) { jalar(est.pref); return; }
    ESTADO = est; est.ocupado = est.pendiente = false; est.edicion++; est.ultimo = local(); _hecha = ''; _topK = ''; marcar(); pintar(est.ultimo, true); preparar();
  }
  // Quitar un artículo (dueño, 01-ene-2027): sale en el acto —lo que se cobre ya va sin él— y en su sitio queda «Deshacer» 10 segundos.
  // Se acaba antes si cambia algo de la venta o se cobra. Devuelve también sus IMEI y lo recibido.
  var _quita = null;
  function firmaQ(e) { return JSON.stringify([(e.carro || []).map(function (x) { return [x.cod, x.desc, x.precio, x.cant]; }), (e.imeis || []).slice().sort(), e.nivel, e.desc, e.cli.cod]); }
  function vivaQuita() { var q = _quita; if (q && (q.est !== ESTADO || trancada(ESTADO) || q.firma !== firmaQ(ESTADO))) { clearTimeout(q.t); _quita = null; } return _quita; }
  function conQuita(filas, cerrada) { if (!cerrada && vivaQuita() && window.bcFue) filas.splice(_quita.i, 0, window.bcFue(mayus(_quita.x.desc), 'fx')); return filas.join(''); }
  function verQuita() {
    var b = document.querySelector('#bccfCuerpo .bcm-fue'); if (!b) return; var q = vivaQuita(); if (!q) { b.remove(); return; }
    if (q.nuevo) { q.nuevo = false; if (window.bcMov && window.bcMov.fue) window.bcMov.fue(b, q.fila); q.fila = null; }
  }
  function quitar(i) {
    var est = ESTADO, x = est.carro && est.carro[i]; if (!x || trancada(est) || (_quita && Date.now() - _quita.v < 350)) return;   // el segundo toque de un doble toque
    if (_quita) clearTimeout(_quita.t);
    var eran = imeisDe(est, x.cod).map(function (m) { return [m, est.imSubio[m]]; }), p = est.pagos.length === 1 ? est.pagos[0] : null;
    var q = { est: est, i: i, x: x, v: Date.now(), tocado: est.tocado, pago: p, monto: p && p.monto, recibido: est.recibido, nuevo: true, fila: window.bcMov && window.bcMov.calca ? window.bcMov.calca(document.querySelectorAll('#bccfCuerpo .fx-it')[i]) : null };
    est.carro.splice(i, 1); podarImeis(est); q.imeis = eran.filter(function (m) { return est.imeis.indexOf(m[0]) < 0; }); q.firma = firmaQ(est); _quita = q; tocar();
    q.t = setTimeout(function () { if (_quita !== q) return; _quita = null; var b = document.querySelector('#bccfCuerpo .bcm-fue'); if (b) { if (window.bcMov && window.bcMov.cierra) window.bcMov.cierra(b); else b.remove(); } }, window.__bccfDeshacer || 10000);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-desq="fx"]')) return; var q = _quita; if (q && Date.now() - q.v < 500) return;
    if (!vivaQuita()) { verQuita(); return; }
    clearTimeout(q.t); _quita = null; var est = q.est; est.carro.splice(q.i, 0, q.x); q.imeis.forEach(function (m) { ponerImei(est, m[0], q.x.cod); if (m[1]) est.imSubio[m[0]] = m[1]; });
    tocar(); est.tocado = q.tocado; if (q.pago && est.pagos.length === 1 && est.pagos[0] === q.pago && q.pago.monto === q.monto && est.recibido == null && q.recibido != null) { est.recibido = q.recibido; pintar(est.ultimo, true); }
    if (window.bcMov && window.bcMov.vuelve) window.bcMov.vuelve(document.querySelectorAll('#bccfCuerpo .fx-it')[q.i]);
  });
  function nueva() { dejar().then(function (si) { if (si) volverALista(); }); }
  function jalar(num) { guardarDevuelta(); ESTADO = nuevo(num); _hecha = ''; _topK = ''; var v = document.getElementById('bccfVent'); if (v && !v.hidden) cerrarVent(v); marcar(); preparar(); }

  // Alto en PC: hasta el borde de abajo, midiendo dónde empieza la vista.
  function medir() { var f = document.getElementById('bcCajaFondo'), v = document.getElementById('v-facturar'); if (f && v && v.classList.contains('active')) f.style.setProperty('--bccf-y', Math.round(f.getBoundingClientRect().top + 16) + 'px'); }
  // La llama la barra lateral. Una factura a medias se queda como estaba.
  function entrar() {
    if (!document.getElementById('bcCajaFondo')) { abrir(); return; }
    medir(); contar(); leerPendientes().then(contar);
  }

  // ---- Prefacturas pendientes (23-dic-2026) ----
  // Hoja en blanco: factura directa, lista para agregar artículos o jalar una prefactura.
  function volverALista() { guardarDevuelta(); ESTADO = nuevo(''); enBlanco(); }
  function enBlanco() {
    _hecha = ''; _topK = ''; ESTADO.ultimo = local(); marcar(); pintar(ESTADO.ultimo); contar();
    if (window.matchMedia('(min-width:1024px)').matches) setTimeout(function () { var a = document.getElementById('bccfArt'), v = document.querySelector('#facturarContenido .fx-velo:not([hidden])'); if (a && !v && a.offsetParent) a.focus(); }, 60);
  }
  function marcar() {
    if (_busca) _busca.cerrar();
    var h = document.querySelector('.bccf-hoja'); if (h) { h.classList.toggle('modo-hecha', !!_hecha); h.classList.remove('modo-fin', 'modo-ya'); }
    Array.prototype.forEach.call(document.querySelectorAll('.bccf-pe'), function (b) { b.setAttribute('aria-current', String(b.hasAttribute('data-f') ? b.getAttribute('data-f') === _hecha : b.getAttribute('data-p') === ESTADO.pref)); });
    var s = document.getElementById('bccfSub'); if (s) s.textContent = _hecha ? '' : (ESTADO.pref ? 'Prefactura #' + ESTADO.pref : 'Sin prefactura') + ' · ' + new Date().toLocaleDateString('es-DO', { timeZone: 'America/Santo_Domingo', day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  var _nLista = 0, _tab = 'pendientes', _hecha = '';
  function lista() {
    Array.prototype.forEach.call(document.querySelectorAll('#bccfTabs button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === _tab)); });
    var vt = document.getElementById('bccfVentT'); if (vt) vt.textContent = _tab === 'hechas' ? 'Cobradas' : 'Por cobrar';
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
  // La recién cobrada se ve salir la próxima vez que se abra la lista. Solo es dibujo: de los datos ya salió.
  var _salen = [];
  document.addEventListener('caja:facturada', function (e) {
    var n = String((e.detail || {}).codprefactura || ''), k = _pend ? _pend.d.prefacturas.findIndex(function (x) { return String(x.codprefactura) === n; }) : -1;
    if (k >= 0 && window.bcMov && window.bcMov.mueve()) _salen.push({ x: _pend.d.prefacturas[k], k: k, t: Date.now() });
    setTimeout(function () { if (k >= 0 && window.bcMov) window.bcMov.pulso(document.getElementById('bccfCuantas')); }, 0);
  });
  document.addEventListener('caja:facturada', function (e) { _yaFact[String((e.detail || {}).codprefactura || '')] = Date.now(); if (_pend) sinCobradas(_pend.d); contar(); var n = _vuelven.length; _vuelven = _vuelven.filter(function (x) { return !x.est.pref || !_yaFact[x.est.pref]; }); if (n !== _vuelven.length) pintarVuelven(); });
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
    var l = d.prefacturas.slice(), van = _salen.filter(function (s) { return Date.now() - s.t < 120000 && l.indexOf(s.x) < 0; }); _salen = [];
    van.slice().reverse().forEach(function (s) { l.splice(Math.min(s.k, l.length), 0, s.x); }); van = van.map(function (s) { return s.x; });
    var h = '<div class="bccf-lh"><span><small style="margin:0">' + esc(d.tienda) + ' · <b id="bccfNum" style="display:inline-block;font:inherit">' + l.length + '</b>' + (d.hay_mas ? '+' : '') + '</small></span><button type="button" id="bccfRe" aria-label="' + (como === 'leyendo' ? 'Actualizando' : 'Actualizar lista') + '"' + (como === 'leyendo' ? ' disabled' : '') + '>' + (como === 'leyendo' ? '<span class="bccf-spin"></span>' : '<i class="ti ti-refresh"></i>') + '</button></div>';
    if (como === 'vieja') h += '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>Sin actualizar. Intente de nuevo.</span></div>';
    if (d.sin_leer) h += '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>' + esc(d.sin_leer) + ' sin leer. Actualice.</span></div>';
    if (!l.length) h += '<div class="bccf-vacio"><i class="ti ti-circle-check"></i>Nada por cobrar</div>';
    else h += '<div class="bccf-card" style="overflow:hidden;margin-bottom:16px">' + l.map(function (x) {
      var pill = x.revisar ? '<span class="bccf-pill bccf-am">Revisar</span>' : (x.credito ? '<span class="bccf-pill bccf-mo">Crédito</span>' : '');
      return '<button type="button" class="bccf-pe' + (van.indexOf(x) >= 0 ? ' bcm-ido" disabled aria-label="Cobrada' : '') + '" data-p="' + esc(x.codprefactura) + '" data-t="' + esc([x.codprefactura, x.cliente, x.articulo, x.vendedor].join(' ')) + '"><span class="d"><b>' + esc(x.cliente ? titulo(x.cliente) : mayus(x.articulo)) + '</b><span class="l">#' + esc(x.codprefactura) + ' · ' + esc(cuando(x.fecha, x.hora)) + (x.vendedor ? ' · ' + esc(nombreCorto(x.vendedor)) : '') + '</span></span><span class="m">' + rd(x.total, true) + pill + '</span></button>';
    }).join('') + '</div>';
    c.innerHTML = h;
    document.getElementById('bccfRe').onclick = pendientes;
    Array.prototype.forEach.call(c.querySelectorAll('.bccf-pe'), function (b) { b.onclick = function () { var n = b.getAttribute('data-p'); dejar().then(function (si) { if (si) jalar(n); }); }; });
    marcar(); filtrar(); contar();
    var quedan = l.length;
    Array.prototype.forEach.call(c.querySelectorAll('.bcm-ido'), function (f) {
      window.bcMov.sale(f, function () { var b = document.getElementById('bccfNum'); if (b) { b.textContent = --quedan; window.bcMov.pulso(b); } }, function () { if (!quedan && c.isConnected) pintarPendientes(c, d, como); });
    });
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
      var l = d.facturas || [], art = function (f) { return (((f.ticket || {}).lineas || [])[0] || {}).descripcion || deCual(f); };
      c.innerHTML = '<div class="bccf-lh"><span><small style="margin:0">15 días · ' + l.length + '</small></span><button type="button" id="bccfRe" aria-label="Actualizar facturas"><i class="ti ti-refresh"></i></button></div>' +
        (!l.length ? '<div class="bccf-vacio"><i class="ti ti-receipt-2"></i>Sin facturas</div>' : '<div class="bccf-card" style="overflow:hidden;margin-bottom:16px">' + l.map(function (f) { var e = EST_H[f.estado] || ['am', f.estado];
          return '<button type="button" class="bccf-pe" data-f="' + esc(f.id) + '" data-t="' + esc([f.codfactura, f.codprefactura, art(f), f.cajera_nombre].join(' ')) + '"><span class="d"><b>' + esc(f.codfactura || deCual(f)) + '</b><span class="l">' + esc(mayus(art(f))) + ' · ' + esc(horaRD(f.creado_en, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + '</span></span><span class="m">' + rd(f.total) + (f.estado === 'enviada' ? '' : '<span class="bccf-pill bccf-' + e[0] + '">' + e[1] + '</span>') + '</span></button>';
        }).join('') + '</div>');
      document.getElementById('bccfRe').onclick = function () { hechas(); };
      Array.prototype.forEach.call(c.querySelectorAll('.bccf-pe'), function (b) { b.onclick = function () { abrirHecha(l.filter(function (f) { return f.id === b.getAttribute('data-f'); })[0], d.admin); }; });
      marcar(); filtrar();
      if (d.abiertas && yaResuelta !== 'ya') pedirCobradas({ accion: 'resolver' }).then(function (r) { if (r.ok && (r.resueltas || []).length && nl === _nLista && !_hecha && document.getElementById('bccfLista') === c) hechas('ya'); });
    });
  }
  function deCual(f) { return /^D-/.test(f.codprefactura) ? 'Sin prefactura' : 'Prefactura #' + f.codprefactura; }
  function abrirHecha(f, admin) { dejar().then(function (si) { if (si) verHecha(f, admin); }); }
  function verHecha(f, admin) {
    guardarDevuelta(); ESTADO = nuevo(''); _hecha = f.id; marcar(); var vl = document.getElementById('bccfVent'); if (vl && !vl.hidden) cerrarVent(vl);
    var c = document.getElementById('bccfCuerpo'), la = document.getElementById('bccfLado'), p = document.getElementById('bccfPie'), t = f.ticket || {}, e = EST_H[f.estado] || ['am', f.estado], duda = f.estado === 'dudosa' || f.estado === 'enviando';
    if (p) { p.className = ''; p.innerHTML = ''; }
    c.innerHTML = VOLVER.replace('Por cobrar', 'Cobradas') + '<div class="bccf-card bccf-vend"><div class="bccf-av" aria-hidden="true"><i class="ti ti-receipt"></i></div><div class="t"><b>' + esc(f.codfactura || 'Sin número') + '</b><span>' + (f.ncf ? 'NCF ' + esc(f.ncf) + ' · ' : '') + esc(deCual(f)) + '</span></div><span class="bccf-pill bccf-' + e[0] + '">' + e[1] + '</span></div>' +
      '<div class="bccf-card bccf-lst">' + (t.lineas || []).map(function (l) { return '<div class="bccf-it"><div class="ic"><i class="ti ' + icono(l) + '"></i></div><div class="d">' + esc(l.cantidad) + ' × ' + esc(mayus(l.descripcion || l.codarticulo)) + '</div><div class="m">' + rd(Number(l.precio) * Number(l.cantidad)) + '</div></div>'; }).join('') + '</div>' +
      '<div class="bccf-res"><span>' + esc(horaRD(f.creado_en, { dateStyle: 'medium', timeStyle: 'short' })) + '</span><span>· ' + esc(t.caja || 'Caja') + (f.cajera_nombre ? ' · ' + esc(nombreCorto(f.cajera_nombre)) : '') + '</span></div>';
    la.innerHTML = '<div class="bccf-tot" style="margin-top:12px"><span>Total</span><b>' + rd(f.total) + '</b></div>' +
      (f.estado === 'enviada' && t.lineas ? '<button type="button" class="bccf-pri" id="bccfHImp">' + IMPRE + 'Reimprimir</button>' : '') +
      (f.estado === 'enviada' && f.codfactura && admin ? '<button type="button" class="bccf-pri fx-rojo" id="bccfHAnu"><i class="ti ti-file-x"></i>Anular</button>' : '') +
      (duda ? '<div class="bccf-rev" role="alert"><b>Por revisar</b>No la facture otra vez<button type="button" id="bccfHBus">Buscar en Info Plus</button></div><div id="bccfHRes"></div>' : '');
    enlazarVolver();
    var im = document.getElementById('bccfHImp'), bu = document.getElementById('bccfHBus');
    if (im) im.onclick = function () { hoja(this, 2); imprimir(copia(f)); };
    var an = document.getElementById('bccfHAnu'); if (an) an.onclick = function () { anular(f, admin); };
    if (bu) bu.onclick = function () { bu.disabled = true; bu.textContent = 'Buscando…'; pedirCobradas({ accion: 'buscar', id: f.id }).then(function (d) { if (_hecha !== f.id) return; bu.disabled = false; bu.textContent = 'Buscar otra vez'; resultado(f, d); }); };
  }
  // Anular (dueño, 24-dic-2026): la API de Info Plus no anula. Se copia el número, se abre Info Plus Web y el taller comprueba solo si ya no existe.
  var WEB = 'https://infoplusweb.infoplusplatinum.com/login.aspx', _vigila = 0;
  function anular(f, admin) {
    var v = document.getElementById('bccfOtra');
    v.innerHTML = '<div class="fx-vent" role="dialog" aria-modal="true" aria-label="Anular factura"><header><span>Anular factura</span><button type="button" class="bccf-x" data-cierra aria-label="Cerrar"><i class="ti ti-x"></i></button></header><div class="cu"><div class="bccf-tot"><span style="font-size:17px;font-weight:700;color:#0f172a">' + esc(f.codfactura) + '</span><b style="font-size:18px">' + rd(f.total) + '</b></div>' +
      '<button type="button" class="bccf-conf" id="bccfCopia" style="justify-content:center"><i class="ti ti-copy"></i>Copiar número</button><button type="button" class="bccf-pri" id="bccfWeb" style="margin-top:10px;background:#b91c1c;box-shadow:none"><i class="ti ti-external-link"></i>Anular en Info Plus</button><div class="bccf-nota" id="bccfAnuN" role="status"></div></div></div>';
    abrirVent(v); _vigila = 0; var turno = 0, pidiendo = false;
    var copiar = function () { try { return navigator.clipboard.writeText(f.codfactura).then(function () { aviso('Número copiado', 'success'); }, function () { aviso('No se pudo copiar', 'error'); }); } catch (_e) { aviso('No se pudo copiar', 'error'); } };
    document.getElementById('bccfCopia').onclick = function () { if (typeof bcCopiar === 'function') bcCopiar(this, f.codfactura); else copiar(); };
    document.getElementById('bccfWeb').onclick = function () { copiar(); window.open(WEB, '_blank', 'noopener'); turno = _vigila = Date.now(); document.getElementById('bccfAnuN').innerHTML = '<span class="bccf-spin"></span>Esperando que la anule'; setTimeout(mirar, window.__bccfAnula || 8000); };
    // Mira cada 8 s, hasta 5 minutos, mientras la ventana siga abierta. Solo se marca si el servidor lo comprobó.
    function mirar() {
      if (!turno || turno !== _vigila || pidiendo || v.hidden) return;
      if (Date.now() - turno > 300000) { document.getElementById('bccfAnuN').textContent = 'Sigue activa en Info Plus'; _vigila = 0; return; }
      pidiendo = true;
      pedirCobradas({ accion: 'anulada', id: f.id }).then(function (d) {
        pidiendo = false; if (turno !== _vigila || v.hidden) { if (d.anulada) f.estado = 'anulada'; return; }
        if (d.anulada) { f.estado = 'anulada'; cerrarVent(v); aviso('Factura ' + f.codfactura + ' anulada', 'success'); if (_hecha === f.id) verHecha(f, admin); return; }
        setTimeout(mirar, window.__bccfAnula || 8000);
      });
    }
  }
  function resultado(f, d) {
    var r = document.getElementById('bccfHRes'); if (!r) return;
    if (!d.ok) { r.innerHTML = '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(d.error || 'No se pudo leer Info Plus. Intente de nuevo.') + '</span></div>'; return; }
    var otra = document.getElementById('bccfHBus'), varias = (d.candidatas || []).length > 1; if (otra) otra.classList.toggle('bccf-sec', d.situacion === 'encontrada');
    if (d.situacion === 'encontrada') r.innerHTML = (varias ? '<div class="bccf-lb2">Elija la correcta</div>' : '') + d.candidatas.map(function (x) { return '<button type="button" class="bccf-pri bccf-es" data-n="' + esc(x.factura) + '"><i class="ti ti-check"></i>' + (varias ? 'Es la ' : 'Sí, es la ') + esc(x.factura) + '</button>'; }).join('');
    else r.innerHTML = '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>' + (d.situacion === 'no_aparece' ? 'No aparece en Info Plus.' + (d.puede_liberar ? '' : ' Avise al administrador.') : d.situacion === 'sin_comprobar' ? 'No se pudo comprobar. Revísela en Info Plus.' : 'Está facturada, pero no se encontró el número. Revísela en Info Plus.') + '</span></div>' + (d.puede_liberar ? '<button type="button" class="bccf-conf" id="bccfHLib" style="justify-content:center">Permitir facturarla</button>' : '');
    var fin = function (x, m) { if (!x.ok) { aviso(x.error || 'No se guardó. Intente de nuevo.', 'error'); return; } aviso(m, 'success'); if (_hecha === f.id) { volverALista(); abrirLista('hechas'); } };
    Array.prototype.forEach.call(r.querySelectorAll('[data-n]'), function (b) { b.onclick = function () { var num = b.getAttribute('data-n');
      Promise.resolve(typeof confirmar === 'function' ? confirmar('Compruebe ' + num + ' en Info Plus.\n\n¿Es la de ' + rd(f.total) + '?', { ok: 'Sí, es esta', peligro: false }) : false).then(function (si) { if (!si) return; b.disabled = true; pedirCobradas({ accion: 'confirmar', id: f.id, factura: num }).then(function (x) { b.disabled = false; fin(x, 'Factura guardada'); if (x.ok) document.dispatchEvent(new CustomEvent('caja:facturada', { detail: { codprefactura: String(f.codprefactura) } })); }); }); }; });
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
    var q = String((document.getElementById('bccfPref') || {}).value || '').trim(), v = q.replace(/\D/g, '');
    if (_tab === 'hechas') return;
    if (/^#?\d{3,}$/.test(q)) { dejar().then(function (si) { if (si) jalar(v); }); return; }
    var una = Array.prototype.filter.call(document.querySelectorAll('#bccfLista .bccf-pe:not(.bcm-ido)'), function (b) { return b.style.display !== 'none'; });
    if (q && una.length === 1) una[0].click();
  }

  function esBanco(x) { return x.forma === 'transferencia' || x.forma === 'deposito'; }
  // ---- Artículos de la hoja ----
  var LIBRE = { '1121': 1, '1161': 1, '1186': 1, '1187': 1 }, _cuentas;
  var RAPIDOS = [['1161', 'ti-truck-delivery', 'Delivery', { 1: 100, 2: 50, 3: 200 }], ['1121', 'ti-tool', 'Servicio', null], ['1187', 'ti-device-sim', 'Activar', { 1: 100, 2: 100 }], ['1186', 'ti-device-mobile-up', 'Recarga', { 1: 25, 2: 25 }]];
  function c2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function deCatalogo(cod) { try { return (typeof _findInfoplusArt === 'function' && _findInfoplusArt(cod)) || null; } catch (_e) { return null; } }
  function precioDe(niveles, n) { var v = niveles || {}; return c2(v[n] != null ? v[n] : v['1']); }
  // Lo mismo que decide el servidor (_shared/factura-carro.ts); aquí solo sirve para avisar antes.
  function regla() { if (ESTADO.ultimo && ESTADO.ultimo.regla) return ESTADO.ultimo.regla; try { if (typeof isAdminUser === 'function' && isAdminUser()) return 'libre'; return tienePermiso('ventas_facturar_precio') ? 'minimo' : 'subir'; } catch (_e) { return 'subir'; } }
  function piso(x) {
    var k = regla(); if (k === 'libre') return 0;
    if (k === 'minimo') { var m = x.min && Number(x.min[ESTADO.nivel]); if (m > 0) return m; if (x.i != null) return 0; }   // en una jalada el mínimo lo dice el servidor
    if (x.i != null) return x.base;
    var q = quitada(x.cod); return Math.max(LIBRE[x.cod] ? 0 : precioDe(x.niveles, ESTADO.nivel), q ? q.base : 0);
  }
  // La línea de la prefactura que se quitó o se bajó de cantidad, de la más cara a la más barata.
  function quitada(cod) {
    if (ESTADO.nivel !== ESTADO.nivelBase) return null;
    return ESTADO.base.filter(function (b) { return b.cod === cod && b.base > 0 && !ESTADO.carro.some(function (x) { return x.i === b.i && x.cant >= b.cant; }); }).sort(function (a, b) { return b.base - a.base; })[0] || null;
  }
  // Agregar lo que se había quitado lo devuelve a su línea, con el precio que traía. Si no, se cobraba al de lista.
  function devolver(cod) {
    var b = quitada(cod); if (!b) return false; var ya = ESTADO.carro.filter(function (x) { return x.i === b.i; })[0];
    if (ya) ya.cant++; else ESTADO.carro.push(Object.assign({}, b, { cant: Math.min(1, b.cant), vuelta: 1 }));
    return true;
  }
  function faltaPrecio(est) { return (est.carro || []).some(function (x) { return x.i == null && (LIBRE[x.cod] || x.sp) && !(x.precio > 0); }); }   // sp: entró sin precio de lista; un 0 ahí no es un regalo
  // Lo que se ve mientras contesta el servidor: los artículos de aquí con el resto de la última respuesta. Nunca deja cobrar.
  function local() {
    var u = ESTADO.ultimo || {}, l = (ESTADO.carro || []).map(function (x) { return { codarticulo: x.cod, descripcion: x.desc, cantidad: x.cant, precio: x.precio, serial: x.serial, niveles: x.niveles, corto: x.corto || null, precio_antes: x.i != null && x.precio !== x.base ? x.base : null, extra: x.i == null }; });
    var suma = c2(l.reduce(function (a, x) { return a + x.precio * x.cantidad; }, 0)), s = u.resumen || {}, igual = ESTADO.pref && !ESTADO.tocado && s.total != null;
    var esta = function (x) { return (ESTADO.carro || []).some(function (y) { return y.cod === String(x.codarticulo); }); };   // lo que ya se quitó no se sigue pidiendo
    return Object.assign({ imeis: ESTADO.imeis || [], revision: {}, cuentas: _cuentas }, u, { faltan_imeis: (u.faltan_imeis || []).filter(esta), sin_dato: (u.sin_dato || []).filter(esta), listo: false, errores: [], avisos: [], falta: faltaPrecio(ESTADO) ? ['precio'] : [], lineas: l,
      resumen: Object.assign({}, s, { nivel: ESTADO.nivel, total: igual ? s.total : c2(suma - ESTADO.desc), subtotal: igual ? s.subtotal : suma, descuento: igual ? s.descuento : ESTADO.desc }) });
  }
  // Cualquier cambio de artículos: se ve enseguida y el servidor lo revisa detrás.
  function tocar() {
    var est = ESTADO; est.tocado = true; podarImeis(est); est.ultimo = local();
    var tt = Number(est.ultimo.resumen.total), uno = est.pagos.length === 1 ? est.pagos[0] : null; if (uno && uno.monto !== tt) { uno.monto = tt; est.recibido = null; }
    sucio(); alSoltar(function () { if (est === ESTADO && !est.fin) pintar(est.ultimo, true); }); clearTimeout(_tPagos); _tPagos = setTimeout(preparar, 450);
  }
  // Al tocar un botón mientras se escribe en un campo, el campo avisa primero. Si la hoja se repinta ahí, el botón desaparece bajo
  // el dedo y el toque se pierde: se espera a que termine.
  var _abajo = false, _cola = null, _tSuelta = null;
  function soltar() { _abajo = false; clearTimeout(_tSuelta); var f = _cola; _cola = null; if (f) f(); }
  document.addEventListener('mousedown', function () { _abajo = true; clearTimeout(_tSuelta); _tSuelta = setTimeout(soltar, 500); }, true);
  document.addEventListener('click', function () { if (_abajo) soltar(); }, true);   // el recorrido del toque ya está fijado: el botón lo recibe igual
  function alSoltar(f) { if (_abajo) _cola = f; else f(); }
  // Existencia en 0 no se factura (dueño, 27-dic-2026): no entra por ningún lado. Si la copia del taller dice 0 se pregunta en vivo, por si
  // acaba de llegar. El servidor lo revisa igual antes de cobrar.
  function hayAqui(a) { return !!LIBRE[String(a.codigo)] || /^\s*SERVICIO\b/i.test(a.descripcion || '') || Number((a.existencias || {})['7']) > 0; }
  // Los que Info Plus dejó de mandar en su lista (75 el 27-dic-2026: casi todos sin precio Final, como las pegas 1357 y 1451): la copia los
  // pone en 0, pero no es un 0. Se reconocen porque su ficha dejó de actualizarse. Entran y la cajera confirma que lo tiene (dueño, 23-dic-2026).
  var _sinDato = {}, _pSinDato = null;
  function leerSinDato() {
    if (_pSinDato) return _pSinDato; var cli = cliente(); if (!cli) return Promise.resolve();
    var lee = function () { return cli.from('infoplus_articulos'); };
    _pSinDato = Promise.resolve().then(function () { return lee().select('actualizado_en').not('actualizado_en', 'is', null).order('actualizado_en', { ascending: false }).limit(1); }).then(function (r) {
      var t = r && !r.error && r.data && r.data[0] && Date.parse(r.data[0].actualizado_en); if (!t) throw 0;
      return lee().select('codigo').lt('actualizado_en', new Date(t - 86400000).toISOString()).limit(500);
    }).then(function (r) { if (!r || r.error) throw 0; r.data.forEach(function (x) { _sinDato[String(x.codigo)] = 1; }); if (_busca) _busca.repintar(); }).catch(function () { _pSinDato = null; });   // sin esta lista todo 0 se frena
    return _pSinDato;
  }
  function esSinDato(a) { return !!_sinDato[String(a.codigo)] && !LIBRE[String(a.codigo)]; }
  // Sin precio en este nivel no se vende: el servidor solo deja ponérselo al administrador.
  function sinPrecio(a) { return !LIBRE[String(a.codigo)] && !(precioEntra(a) > 0); }
  function meter(a, imei) {
    var est = ESTADO, cli = cliente(), cod = String(a.codigo);
    if (imei && est.imeis && est.imeis.indexOf(imei) >= 0) { aviso('Ese IMEI ya está puesto', 'error'); return Promise.resolve(false); }
    var listo = function (si) {
      if (est !== ESTADO || est.fin || est.ocupada) return false; if (!si) { aviso('Sin existencia en Navarrete', 'error'); return false; }
      if (sinPrecio(a)) {
        if (regla() !== 'libre') { aviso('Sin precio ' + ['', 'Final', 'Por mayor', 'Extremo'][ESTADO.nivel] + ' · Avise al administrador', 'error'); return false; }
        agregar(a, imei || ''); setTimeout(function () { var p = document.querySelector('.fx-pr[data-p="' + (ESTADO.carro.length - 1) + '"]'); if (p) { p.focus(); p.select(); } }, 60); return true;
      }
      agregar(a, imei || ''); return true;
    };
    if (hayAqui(a) || quitada(cod)) return Promise.resolve(listo(true));
    if (!cli) return Promise.resolve(listo(false));
    return Promise.race([leerSinDato(), new Promise(function (r) { setTimeout(r, 3000); })]).then(function () {
      if (esSinDato(a)) return listo(true);
      return Promise.race([Promise.resolve(cli.functions.invoke('infoplus-existencia-art', { body: { codarticulo: cod } })), new Promise(function (r) { setTimeout(r, 6000); })]).then(function (r) {
        var d = r && r.data; if (!d || !d.ok) { if (est === ESTADO) aviso('No se pudo comprobar la existencia', 'error'); return false; } var si = !!(Number((d.existencias || {})['7']) > 0), c = deCatalogo(cod); if (si && c) c.existencias = d.existencias; return listo(si);
      }, function () { if (est === ESTADO) aviso('No se pudo comprobar la existencia', 'error'); return false; });
    });
  }
  function agregar(a, imei) {
    if (!ESTADO.carro || ESTADO.fin || ESTADO.ocupada) return;
    var cod = String(a.codigo), ya = ESTADO.carro.filter(function (x) { return x.cod === cod && x.precio > 0 && cod !== '1121'; })[0];
    // El IMEI de un equipo que ya está en la hoja sin IMEI se le pone a ese, no agrega otro.
    if (imei && ESTADO.imeis && imeisDe(ESTADO, cod).length < cantDe(ESTADO, cod)) { ponerImei(ESTADO, imei, cod); tocar(); return; }
    if (devolver(cod)) { /* volvió a su línea */ } else if (ya) ya.cant++; else ESTADO.carro.push({ i: null, cod: cod, desc: LIBRE[cod] ? a.descripcion : completo(a), precio: precioDe(a.niveles, ESTADO.nivel), cant: 1, niveles: a.niveles || {}, min: a.niveles_min || null, sp: !LIBRE[cod] && !(precioDe(a.niveles, ESTADO.nivel) > 0) });
    if (imei && ESTADO.imeis) ponerImei(ESTADO, imei, cod);
    tocar();
  }
  function rapido(cod) {
    var c = ESTADO.carro, k = -1; if (!c) return; c.forEach(function (x, i) { if (x.cod === cod && (x.i == null || x.vuelta)) k = i; });
    if (k >= 0 && cod !== '1121') { c.splice(k, 1); tocar(); return; }   // el mismo botón pone y quita
    if (devolver(cod)) { tocar(); return; }
    var a = deCatalogo(cod), b = RAPIDOS.filter(function (x) { return x[0] === cod; })[0];
    c.push({ i: null, cod: cod, desc: cod === '1121' ? 'Servicio técnico' : (a && a.descripcion) || b[2], precio: cod === '1121' ? 0 : precioDe((a && a.niveles) || b[3], ESTADO.nivel), cant: 1, niveles: (a && a.niveles) || b[3] || {} });
    tocar(); if (cod === '1121' || cod === '1186') { var p = document.querySelector('.fx-pr[data-p="' + (c.length - 1) + '"]'); if (p) { p.focus(); p.select(); } }
  }
  function ponerNivel(n) {
    if (n === ESTADO.nivel) return; ESTADO.nivel = n;
    (ESTADO.carro || []).forEach(function (x) { if ((x.precio > 0 || x.sp) && !(LIBRE[x.cod] && x.cod === '1121') && x.niveles && (x.niveles[n] != null || x.niveles['1'] != null)) { var v = precioDe(x.niveles, n); if (v > 0) x.precio = v; } });
    if (ESTADO.carro && ESTADO.carro.length) tocar(); else { ESTADO.ultimo = local(); pintar(ESTADO.ultimo); }
  }
  function cuerpoEnvio(est) {
    var b = { imeis: est.imeis ? est.imeis.slice() : null, en_mano: est.enMano.slice(), pagos: est.pagos.map(function (x) { var b = esBanco(x); return { forma: b ? 'transferencia' : x.forma, tipo: b ? x.forma : undefined, confirmado: b ? !!x.confirmado : undefined, monto: x.monto, cuenta: x.cuenta, referencia: x.referencia, detalle: x.detalle }; }), confirmar_revision: !!est.revisada };
    if (est.pref) b.codprefactura = est.pref; else b.directa = { clave: est.clave, codcliente: est.cli.cod, nombre: est.cli.nombre, telefono: est.cli.tel, cedula: est.cli.ced };
    // Jalada y sin tocar: va solo el número, y vale tal como está en Info Plus (también su descuento).
    if (!est.pref || est.tocado) b.carro = { nivel: est.nivel, descuento: est.desc, lineas: est.carro.map(function (x) { return { i: x.i == null ? undefined : x.i, codarticulo: x.cod, precio: x.precio, cantidad: x.cant, descripcion: x.cod === '1121' && x.i == null ? x.desc : undefined }; }) };
    return b;
  }

  function preparar() {
    // Si ya hay una consulta en camino, se repite al volver (con lo último que tocó la cajera) en vez de perder el cambio.
    // Sin artículos, o con un servicio sin precio, no hay nada que preguntar todavía.
    if (ESTADO.carro && ESTADO.tocado && (!ESTADO.carro.length || faltaPrecio(ESTADO))) { ESTADO.ultimo = local(); pintar(ESTADO.ultimo); return; }
    if (ESTADO.carro && !ESTADO.carro.length) return;
    if (ESTADO.ocupado) { ESTADO.pendiente = true; return; }
    var est = ESTADO, vez = est.vez = (est.vez || 0) + 1; est.ocupado = true; est.pendiente = false; est.enviada = est.edicion; clearTimeout(_tPagos);
    var cuerpo = document.getElementById('bccfCuerpo');
    if (cuerpo && !ESTADO.ultimo) { cuerpo.innerHTML = '<div class="bccf-cargando" role="status"><span class="bccf-spin"></span>Leyendo prefactura…</div>'; var tp = document.getElementById('bccfTop'); if (tp) tp.innerHTML = ''; pintarLadoVacio(); pintarPie(null); }
    apagar(true);
    var cli = cliente();
    if (!cli) { est.ocupado = false; pintarError('Sin conexión. Intente de nuevo.'); return; }
    // Respuesta vieja (se cerró la ventana o la cajera cambió algo mientras tanto): no se pinta.
    var vigente = function () { if (est !== ESTADO || vez !== est.vez) return false; est.ocupado = false; if (est.pendiente) { preparar(); return false; } return true; };
    cli.functions.invoke('infoplus-factura-preparar', { body: cuerpoEnvio(est) })
      .then(function (r) {
        if (!vigente()) return;
        var d = r && r.data;
        if (!d && r && r.error && r.error.context && typeof r.error.context.json === 'function') {
          return r.error.context.json().then(function (j) { fallo((j && j.error) || 'No se pudo revisar. Intente de nuevo.'); }, function () { fallo('No se pudo revisar. Intente de nuevo.'); });
        }
        if (!d || !d.ok) { fallo((d && d.error) || 'No se pudo revisar. Intente de nuevo.'); return; }
        // Los pagos los pone la cajera. El IMEI guardado en la prefactura se toma del servidor solo la primera vez.
        if (d.cuentas) _cuentas = d.cuentas;
        if (!est.carro) { est.nivel = Number(d.resumen.nivel) || 1; est.desc = c2(d.resumen.descuento); est.carro = (d.lineas || []).map(function (l, i) { return { i: i, cod: String(l.codarticulo), desc: l.descripcion, precio: c2(l.precio), base: c2(l.precio), cant: Number(l.cantidad), niveles: l.niveles || {}, serial: l.serial }; }); est.nivelBase = est.nivel; est.base = est.carro.map(function (x) { return Object.assign({}, x); }); }
        else if (est.edicion === est.enviada && (d.lineas || []).length === est.carro.length) d.lineas.forEach(function (l, i) { var x = est.carro[i]; x.serial = l.serial; x.corto = l.corto; if (l.niveles && Object.keys(l.niveles).length) x.niveles = l.niveles; });
        recibirImeis(est, d); if (est.edicion === est.enviada && devolverCant(est)) { ESTADO.ultimo = d; tocar(); imvLlego(est); return; }
        ESTADO.ultimo = d; if (est.edicion !== est.enviada && est.tocado) ESTADO.ultimo = local();
        // Si cambió el total y hay un solo pago, el pago sigue al total (y lo recibido se vuelve a contar).
        var tt = Number(ESTADO.ultimo.resumen.total || 0), uno = ESTADO.pagos.length === 1 ? ESTADO.pagos[0] : null;
        if (uno && Math.abs(uno.monto - tt) > 0.009) { uno.monto = tt; ESTADO.recibido = null; if (est.edicion === est.enviada) { preparar(); return; } }
        pintar(ESTADO.ultimo); imvLlego(est);
      }, function () { if (!vigente()) return; fallo('Sin conexión. Intente de nuevo.'); });
  }

  // Si ya hay artículos en pantalla, una falla no los borra: se dice y se deja intentar otra vez.
  function fallo(msg) {
    if (!ESTADO.carro) { pintarError(msg); return; }
    ESTADO.ultimo = Object.assign(local(), { errores: [msg], reintentar: true }); pintar(ESTADO.ultimo); delete ESTADO.ultimo.reintentar; if (_imv.espera) { _imv.espera = ''; imvMal('No se pudo comprobar'); }
  }
  var VOLVER = '<button type="button" class="bccf-volver" id="bccfVolver"><i class="ti ti-chevron-left"></i>Por cobrar</button>';
  function enlazarVolver() { var v = document.getElementById('bccfVolver'); if (v) v.onclick = function () { var h = !!_hecha; volverALista(); abrirLista(h ? 'hechas' : 'pendientes'); }; }
  // Los dos botones de cobrar se apagan y se encienden juntos.
  function apagar(si) { ['bccfCobrar', 'bccfFacturar'].forEach(function (k) { var b = document.getElementById(k); if (b) b.disabled = !!si; }); }
  function pintarError(msg) {
    ESTADO.ultimo = null;
    var c = document.getElementById('bccfCuerpo');
    if (c) { c.innerHTML = VOLVER + '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(msg) + '</span></div>'; enlazarVolver(); }
    pintarLadoVacio();
    pintarPie(null);
  }

  // La impresora con la hoja que sale (dueño, 01-ene-2027: «lo mismo en factura»): el dibujo es el de Prefactura y el movimiento, el de bc-movimientos.
  var IMPRE = window.bcImpresora || '<i class="ti ti-printer"></i>';
  function hoja(b, veces) { try { if (b && window.bcMov && window.bcMov.papel) window.bcMov.papel(b.querySelector('.bcm-imp'), veces); } catch (_e) { /* solo se ve */ } }
  function mueven() { return window.bcMov && window.bcMov.papel && window.bcImpresora ? '' : PUNTOS; }   // sin la hoja que sale, los puntos de siempre
  var PUNTOS = '<span class="bccf-pts" aria-hidden="true"><i></i><i></i><i></i></span>';
  function pintarPie(d) {
    var p = document.getElementById('bccfPie'); if (!p) return;
    if (_desh && hayAlgo()) _desh = null;
    var total = d ? d.resumen.total : 0, listo = !!(d && d.listo && faltaRecibir() <= 0) && !_sucio, duda = !!(d && ESTADO && ESTADO.duda);
    if (duda) listo = false;
    var busca = duda && ESTADO.duda === 3 ? (ESTADO.conTicket === false ? 1 : 2) : 0;   // «Comprobando» sale en el botón que se tocó
    p.className = 'bccf-pie';
    p.innerHTML = '<div class="bccf-tot"><span>Total a cobrar' + (d && d.cajero ? '<small class="bccf-cobra">' + esc((d.caja || 'Caja') + ' · ' + nombreCorto(d.cajero).split(' ')[0]) + '</small>' : '') + (d && Number(d.resumen.descuento) > 0 ? '<small class="bccf-cobra">Descuento ' + rd(d.resumen.descuento, true) + '</small>' : '') + '</span><b' + (d ? '>' + rd(total, true) : ' style="color:#cbd5e1">RD$ 0.00') + '</b></div>' +
      '<div class="fx-btns"><button type="button" class="fx-can" id="bccfCancelar" hidden>Cancelar</button><button type="button" class="bccf-pri fx-solo' + (busca === 1 ? ' bccf-ocup' : '') + '" id="bccfCobrar" ' + (listo ? '' : 'disabled') + '>' + (busca === 1 ? 'Comprobando' + PUNTOS : '<i class="ti ti-cash"></i>Cobrar<span class="bccf-kbd" style="background:rgba(15,23,42,.06)">F9</span>') + '</button>' +
      '<button type="button" class="bccf-pri' + (busca === 2 ? ' bccf-ocup' : '') + '" id="bccfFacturar" title="Cobrar e imprimir · Ctrl+Enter" aria-label="' + (busca === 2 ? 'Comprobando' : 'Cobrar e imprimir') + '" ' + (listo ? '' : 'disabled') + '>' + IMPRE + (busca === 2 ? 'Comprobando' + mueven() : 'Cobrar') + '</button></div>' +
      '<div class="bccf-nota"><i class="ti ti-info-circle"></i>' + (duda ? (ESTADO.duda === 2 ? 'Factura creada · Avise al administrador' : ESTADO.duda === 3 ? 'No la facture otra vez' : 'No la facture otra vez · Avise al administrador') : _desh ? (_desh.pref ? 'Prefactura ' + _desh.pref + ' sigue por cobrar' : 'Factura cancelada') : !d || d.envio === undefined ? 'Factura real · Gasta un NCF' : d.envio ? 'Factura real · Gasta un NCF' : 'Envío apagado · Facture en Info Plus') + '</div>';
    // 01-dic-2026 · Paso 2: el botón llama al envío real (infoplus-factura-enviar). El servidor lo tiene APAGADO hasta
    // que Dagoberto confirme y el dueño apruebe la primera factura; mientras tanto contesta «apagado» y no guarda nada.
    var bf = document.getElementById('bccfFacturar'), bc = document.getElementById('bccfCobrar');
    if (busca === 2) hoja(bf, Infinity);
    bf.onclick = function () { cobrar(true); }; bc.onclick = function () { cobrar(false); };
    document.getElementById('bccfCancelar').onclick = cancelar; verCancelar();
    // El dueño no siempre quiere el ticket (24-dic-2026). La elección va con la venta: si termina después, se respeta igual.
    function cobrar(conTicket) {
      if (bf.disabled || ESTADO.duda || !ESTADO.ultimo || !ESTADO.ultimo.listo || faltaRecibir() > 0) return;
      ESTADO.conTicket = conTicket;
      if (d.envio !== 'prueba') { enviar(false); return; }
      // Prueba del dueño: crea una factura de verdad, así que se confirma antes.
      var est = ESTADO; apagar(true);
      Promise.resolve(typeof confirmar === 'function' ? confirmar('¿Crear una factura real de ' + rd(total, true) + '?', { ok: 'Crear factura' }) : false).then(function (si) {
        if (!document.body.contains(bf) || est !== ESTADO) return;
        apagar(false); if (si) enviar(false);
      });
    }
    function enviar(confirmarRef) {
      var cli = cliente(), est = ESTADO;
      if (!cli) return;
      apagar(true); var bt = est.conTicket === false ? bc : bf, txt = bt.innerHTML; bt.classList.add('bccf-ocup'); bt.innerHTML = bt === bf ? IMPRE + 'Enviando' + mueven() : 'Enviando' + PUNTOS; if (bt === bf) { hoja(bf, Infinity); bf.setAttribute('aria-label', 'Enviando'); }
      var aviso = function (m, tipo) { if (typeof toast === 'function') toast(est === ESTADO ? m : nombreVenta(est) + ': ' + m, tipo); };
      permitirSeguir(est);
      cli.functions.invoke('infoplus-factura-enviar', { body: Object.assign(cuerpoEnvio(est), { confirmar_referencia: !!confirmarRef, recibido: efectivo(est) > 0 ? Number(est.recibido) || 0 : 0 }) })
        .then(function (r) {
          return leerResp(r).then(function (j) {
            bt.classList.remove('bccf-ocup'); bt.innerHTML = txt; if (bt === bf) bf.setAttribute('aria-label', 'Cobrar e imprimir');
            if (j && j.ok && j.enviado) { acabada(j, est); return; }
            if (j && j.confirmar === 'referencia' && est === ESTADO) { quitarSeguir(est); apagar(false); Promise.resolve(typeof confirmar === 'function' ? confirmar(j.error + '\n\n¿Es la misma transferencia?') : false).then(function (si) { if (si && est === ESTADO) enviar(true); }); return; }
            // Una directa reintentada cuyo primer envío sí llegó, tarde: su clave es solo suya, así que se busca esa factura en vez de dejar cobrarla con otra.
            if (j && !est.pref && /^Ya se factur/.test(j.error || '')) { comprobar(est, ''); return; }
            if (!j || j.dudosa) { comprobar(est, !j ? 'perdida' : j.creada ? 'creada' : ''); return; }
            quitarSeguir(est); cambiarDevuelta(est); guardarVenta(est, j.error || 'No se envió'); aviso(j.error || 'No se envió. Intente de nuevo.', j.apagado ? 'info' : 'error');
            if (est === ESTADO) apagar(false);
          });
        }, function () { bt.classList.remove('bccf-ocup'); bt.innerHTML = txt; comprobar(est, 'perdida'); });
    }
  }

  // La devuelta no se pierde (dueño, 24-dic-2026: «Arregla la devuelta»): si la pantalla se suelta mientras la factura termina, queda
  // arriba, con su venta, hasta que la cajera toque «Entregada». Solo en memoria.
  var _devs = [];
  function guardarDevuelta() {
    var e = ESTADO, m = e && e.ocupada && e.ultimo ? devuelta(e) : 0; if (!(m > 0) || _devs.some(function (x) { return x.est === e; })) return;
    _devs.push({ est: e, monto: m, de: e.pref ? 'Prefactura ' + e.pref : 'Factura de ' + rd(e.ultimo.resumen.total) }); pintarDevueltas();
    var c = document.getElementById('bccfDevs'); if (c && c.scrollIntoView) setTimeout(function () { c.scrollIntoView({ block: 'center' }); }, 0);   // en el teléfono la página quedó abajo
  }
  function cambiarDevuelta(est, de) { _devs = _devs.filter(function (x) { if (x.est !== est) return true; if (de) x.de = de; return !!de; }); pintarDevueltas(); }
  function pintarDevueltas() {
    var c = document.getElementById('bccfDevs'); if (!c) return;
    c.innerHTML = _devs.map(function (x, i) { return '<div class="bccf-dv" role="status"><span>Devuelta<small>' + esc(x.de) + '</small></span><b>' + rd(x.monto) + '</b><button type="button" data-dv="' + i + '">Entregada</button></div>'; }).join('');
    Array.prototype.forEach.call(c.querySelectorAll('[data-dv]'), function (b) { b.onclick = function () { _devs.splice(Number(b.getAttribute('data-dv')), 1); pintarDevueltas(); }; });
  }

  // La venta que no se cobró después de soltar la pantalla no se pierde (24-dic-2026): espera arriba, completa y con su misma clave, así
  // el servidor sigue sin dejar cobrarla dos veces. Solo en memoria: al recargar se va, como la devuelta. Una en duda nunca entra aquí.
  var _vuelven = [];
  function guardarVenta(est, por) {
    if (est === ESTADO || est.fin || est.duda || !est.carro || !est.carro.length || _vuelven.some(function (x) { return x.est === est; })) return;
    _vuelven.push({ est: est, por: por }); alSoltar(pintarVuelven);
  }
  function pintarVuelven() {
    var c = document.getElementById('bccfVuelven'); if (!c) return;
    c.innerHTML = _vuelven.map(function (x, i) { return '<div class="bccf-dv bccf-vu" role="status"><span>' + esc(nombreVenta(x.est)) + '<small>' + esc(x.por) + '</small></span><button type="button" data-vu="' + i + '">Abrir</button><button type="button" class="q" data-vx="' + i + '" aria-label="Descartar ' + esc(nombreVenta(x.est)) + '"><i class="ti ti-x"></i></button></div>'; }).join('');
    var cada = function (k, f) { Array.prototype.forEach.call(c.querySelectorAll('[' + k + ']'), function (b) { var x = _vuelven[Number(b.getAttribute(k))]; b.onclick = function () { f(x); }; }); };
    cada('data-vu', retomar);
    cada('data-vx', function (x) { Promise.resolve(typeof confirmar === 'function' ? confirmar('¿Dejar esta factura sin cobrar?', { ok: 'Dejarla' }) : true).then(function (si) { if (si) { _vuelven = _vuelven.filter(function (y) { return y !== x; }); pintarVuelven(); } }); });
  }
  // La que está en pantalla a medias toma su lugar arriba: ninguna tapa a la otra.
  function retomar(x) {
    if (_vuelven.indexOf(x) < 0) return;
    var antes = aMedias() ? ESTADO : null, est = x.est; guardarDevuelta(); clearTimeout(_tPagos);
    _vuelven = _vuelven.filter(function (y) { return y !== x; }); ESTADO = est; if (antes) guardarVenta(antes, 'Sin cobrar'); pintarVuelven(); reponer(est);
  }

  // Sin respuesta clara, el sistema la busca solo y termina como una factura normal. Nadie tiene que ir a buscarla (dueño, 24-dic-2026).
  // Si tampoco así aparece, se queda bloqueada y lo revisa el administrador. Solo se vuelve a permitir si el servidor nunca la recibió.
  var ESPERAS = [1500, 4000, 8000, 15000];
  // «30 segundos es mucho» (dueño, 24-dic-2026): a los 6 s de tocar, la cajera puede seguir con otra.
  // «10 segundos como máximo»: a los 10 s la pantalla se libera sola. El sistema termina solo y avisa; el bloqueo sigue en el servidor.
  function permitirSeguir(est) {
    est.ocupada = 1; verCancelar(); clearTimeout(est.tSeguir); clearTimeout(est.tTope);
    est.tTope = setTimeout(function () { if (!est.ocupada || est !== ESTADO) return; volverALista(); aviso(nombreVenta(est) + ': le avisamos al terminar', 'info'); }, window.__bccfTope || 10000);
    est.tSeguir = setTimeout(function () { if (est.ocupada) { est.seguir = 1; pintarSeguir(est); } }, window.__bccfSeguir || 6000);
  }
  function quitarSeguir(est) { est.ocupada = est.seguir = 0; clearTimeout(est.tSeguir); clearTimeout(est.tTope); var b = document.getElementById('bccfSeguir'); if (b && est === ESTADO) b.remove(); verCancelar(); }
  function pintarSeguir(est) {
    var p = document.getElementById('bccfPie'), n = p && p.querySelector('.bccf-nota'); if (!n || !est.seguir || est !== ESTADO || document.getElementById('bccfSeguir')) return;
    n.innerHTML = '<i class="ti ti-info-circle"></i>Le avisamos al terminar';
    var b = document.createElement('button'); b.type = 'button'; b.id = 'bccfSeguir'; b.className = 'bccf-conf bccf-sig'; b.textContent = 'Cobrar otra'; b.onclick = volverALista; n.after(b);
  }
  function acabada(x, est) {
    quitarSeguir(est); if (est === ESTADO) { terminada(x, est); return; }
    cambiarDevuelta(est, 'Factura ' + (x.codfactura || rd(est.ultimo.resumen.total)));
    aviso('Factura ' + (x.codfactura || rd(est.ultimo.resumen.total)) + ' lista', 'success');
    if (est.conTicket) imprimir(ticket(x, est, devuelta(est)));
    if (est.pref) document.dispatchEvent(new CustomEvent('caja:facturada', { detail: { codprefactura: String(est.pref) } }));   // una directa no cierra ninguna prefactura
  }
  function comprobar(est, como) {
    est.duda = 3; if (est === ESTADO) { pintarPie(est.ultimo); pintarSeguir(est); }
    var k = 0, visto = false;
    (function otra() {
      setTimeout(function () {
        pedirCobradas({ accion: 'resolver', codprefactura: idVenta(est) }).then(function (d) {
          var x = d.ok && (d.resueltas || [])[0]; if (d.ok && d.existe) visto = true;
          if (x) { acabada(x, est); return; }
          if (++k < ESPERAS.length) { otra(); return; }
          var nunca = como === 'perdida' && d.ok && !visto;
          quitarSeguir(est); if (nunca) cambiarDevuelta(est); est.duda = nunca ? 0 : como === 'creada' ? 2 : 1; if (nunca) guardarVenta(est, 'No se envió'); if (est === ESTADO) pintarPie(est.ultimo);
          aviso((est === ESTADO ? '' : nombreVenta(est) + ': ') + (nunca ? 'No se envió. Intente de nuevo.' : como === 'creada' ? 'Factura creada. Avise al administrador.' : 'No la facture otra vez. Avise al administrador.'), como === 'creada' ? 'info' : 'error');
        });
      }, (window.__bccfEsperas || ESPERAS)[k]);
    })();
  }
  function terminada(j, est) {
    var c = document.getElementById('bccfCuerpo'); if (!c) return;
    est.fin = true; var hj = document.querySelector('.bccf-hoja'); if (hj) hj.classList.add('modo-fin');
    var tot = Number(est.ultimo.resumen.total || 0), dev = devuelta(est);
    c.innerHTML = '<div class="bccf-fin" role="status"><svg class="bccf-visto" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.4l3 3 6-6.4"/></svg><b class="n">' + esc(j.codfactura || '') + '</b><dl><dt>NCF</dt><dd>' + esc(j.ncf || 'Ver en Info Plus') + '</dd><dt>Total</dt><dd>' + rd(tot, true) + '</dd>' + (dev > 0 ? '<dt>Devuelta</dt><dd>' + rd(dev, true) + '</dd>' : '') + '</dl><button type="button" class="bccf-pri" id="bccfOtra">Otra factura</button><button type="button" class="bccf-otro" id="bccfReimp" style="margin-top:8px">' + IMPRE + (est.conTicket ? 'Imprimir otra vez' : 'Imprimir') + '</button></div>';
    var l = document.getElementById('bccfLado'), p = document.getElementById('bccfPie'); if (l) l.innerHTML = ''; if (p) { p.className = ''; p.innerHTML = ''; }
    document.getElementById('bccfOtra').onclick = volverALista;
    var html = ticket(j, est, dev); document.getElementById('bccfReimp').onclick = function () { hoja(this, 2); imprimir(html); };
    if (est.conTicket) { hoja(document.getElementById('bccfReimp'), 2); imprimir(html); }
    if (est.pref) document.dispatchEvent(new CustomEvent('caja:facturada', { detail: { codprefactura: String(est.pref) } }));   // una directa no cierra ninguna prefactura
  }
  // Ticket de 80 mm: número y NCF son los que devolvió Info Plus; aquí no se inventa ninguno.
  function ticket(j, est, dev) {
    var d = est.ultimo, s = d.resumen, im = imeisPorLinea(d.lineas, d.imeis), r = function (l, v, c) { return '<div class="r' + (c ? ' ' + c : '') + '"><span>' + l + '</span><span>' + v + '</span></div>'; };
    var yo = d.cajero || '';
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(j.codfactura || 'Factura') + '</title><style>@page{size:80mm auto;margin:0}*{box-sizing:border-box}body{width:72mm;margin:0 auto;padding:3mm 0 8mm;font:12px/1.4 Arial,Helvetica,sans-serif;color:#000;font-variant-numeric:tabular-nums}.c{text-align:center}.t{font-size:15px;font-weight:800;margin:1mm 0}.hr{border-top:1px dashed #000;margin:2.5mm 0}.r{display:flex;justify-content:space-between;gap:3mm}.r span:last-child{white-space:nowrap}.b{font-weight:800;font-size:15px}.m{font-size:11px}</style></head><body>' +
      '<div class="c"><b>BAYOL CELL</b><div class="m">RNC 132095685</div>' + esc(s.tienda) + '<div class="t">FACTURA ' + esc(j.codfactura || '') + '</div>' + (j.copia ? '<b>COPIA</b><br>' : '') + 'NCF ' + esc(j.ncf || (j.copia ? 'ver en Info Plus' : 'pendiente')) + '<div class="m">' + esc((j.fecha ? new Date(j.fecha) : new Date()).toLocaleString('es-DO', { timeZone: 'America/Santo_Domingo', dateStyle: 'short', timeStyle: 'short' })) + '</div></div><div class="hr"></div>' +
      (String(s.cliente) !== '1' ? 'Cliente: ' + esc(titulo(s.cliente_nombre)) + '<br>' : '') + 'Vendedor: ' + esc(nombreCorto(s.vendedor_nombre) || s.vendedor) + '<br>' + esc(d.caja || 'Caja') + (yo ? ' · ' + esc(nombreCorto(yo)) : '') + '<div class="hr"></div>' +
      d.lineas.map(function (l, i) { var x = im[i].map(function (m) { return '<div class="m">IMEI ' + esc(m) + '</div>'; }).join(''); return r(esc(l.cantidad) + ' × ' + esc(mayus(l.descripcion || l.codarticulo)), num2(Number(l.precio) * Number(l.cantidad))) + x; }).join('') + '<div class="hr"></div>' +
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

  // «todo» repinta también los artículos. Sin eso, si alguien está escribiendo un precio o una cantidad, su campo no se toca.
  var _repinta = false;
  function pintar(d, todo) { pintarHoja(d, todo); ponerDice(); }
  // Lo que se le corrigió a un campo se dice debajo de él (30-dic-2026). La hoja se repinta al revisar: se vuelve a poner, ya sin mover.
  var _dice = null;
  function decir(x, msg) {
    if (!window.bcMov) { aviso(msg, 'error'); return; }
    if (_dice) clearTimeout(_dice.t); var yo = _dice = { x: x, msg: msg, est: ESTADO, nuevo: true };
    yo.t = setTimeout(function () { if (_dice !== yo) return; _dice = null; var i = campoDe(yo); if (i && i._bcm) window.bcMov.quita(i); }, 4000);
  }
  function campoDe(z) { return z.est !== ESTADO ? null : z.x ? document.querySelector('#bccfCuerpo input[data-p="' + (ESTADO.carro || []).indexOf(z.x) + '"]') : document.getElementById('bccfDesc'); }
  function ponerDice() {
    var i = _dice && campoDe(_dice); if (!i || i._bcm) return;
    window.bcMov.falta(i, _dice.msg, { junto: _dice.x ? i.closest('.fx-it') : null, tras: _dice.x ? null : i.closest('.fx-desc'), quieto: !_dice.nuevo }); _dice.nuevo = false;
    i.addEventListener('input', function () { if (_dice) clearTimeout(_dice.t); _dice = null; }, { once: true });
  }
  function pintarHoja(d, todo) {
    var c = document.getElementById('bccfCuerpo'); if (!c) return;
    var a = document.activeElement, quieta = !todo && a && a.tagName === 'INPUT' && c.contains(a) && c.querySelectorAll('.fx-it').length === (d.lineas || []).length;
    _repinta = quieta;
    // Si la cajera escribió algo después de preguntar al servidor, esta respuesta ya no vale para facturar.
    _sucio = ESTADO.edicion !== ESTADO.enviada; var escribiendo = guardarFoco();
    var rev = d.revision || {}, cerrada = rev.estado === 'facturada' || rev.estado === 'parcial';
    var s = d.resumen || {}, lineas = d.lineas || [];
    var h = '', unidades = 0;
    if (!lineas.length) h = '<div class="fx-its"><div class="bccf-vacio" style="padding:26px 12px"><i class="ti ti-shopping-cart"></i>Sin artículos</div>' + conQuita([], cerrada) + '</div>';
    else {
      var quieto = cerrada || ESTADO.ocupada || ESTADO.duda ? ' disabled' : '';
      h = '<div class="fx-its"><div class="fx-th" aria-hidden="true"><span>Código</span><span>Artículo</span><span>Precio</span><span>Cant.</span><span>Importe</span><span></span></div>' + conQuita(lineas.map(function (l, i) {
        var n = Number(l.cantidad || 0), x = (ESTADO.carro || [])[i] || {}, pn = partes(l), fino = x.cod === '1121' ? '' : pn[1], nom = pn[0] + (fino ? ' ' + fino : ''), extra = '', boton = ''; unidades += n;
        if (l.serial) {
          var mios = imeisDe(ESTADO, l.codarticulo), todos = cantDe(ESTADO, l.codarticulo), hay = mios.length;
          boton = '<button type="button" class="fx-im' + (hay < todos ? ' falta' : '') + '" data-im="' + esc(l.codarticulo) + '" aria-haspopup="dialog" aria-label="IMEI de ' + esc(nom) + '"' + quieto + '><i class="ti ti-' + (hay < todos ? 'scan' : 'circle-check') + '"></i>' + (todos > 1 ? 'IMEI ' + hay + ' de ' + todos : hay ? 'IMEI ···' + esc(mios[0].slice(-4)) : 'Elegir IMEI') + '</button>';
        } else if (Number(l.precio) === 0 && !(x.i == null && LIBRE[x.cod])) extra = x.sp ? 'Sin precio' : 'Regalo';
        if (l.corto) extra += '<span class="bccf-pill bccf-er" style="height:22px">' + (l.corto.hay > 0 ? 'Hay ' + esc(l.corto.hay) : 'Sin existencia') + (l.corto.otras > 0 ? ' · ' + esc(l.corto.otras) + ' en otras' : '') + '</span>';
        var imp = rd(Number(l.precio) * n), antes = l.precio_antes != null ? rd(Number(l.precio_antes) * n) : '';
        return '<div class="fx-it" style="--im:' + (imp.length + antes.length) + '"><span class="c">' + esc(l.codarticulo) + '</span><div class="d">' + (x.cod === '1121' && x.i == null ? '<input data-d="' + i + '" autocomplete="off" maxlength="80" aria-label="Nombre del servicio" value="' + esc(l.descripcion) + '"' + quieto + '>' : esc(pn[0])) + '<small><span class="cod">' + esc(l.codarticulo) + '</span>' + (fino ? '<span class="fx-fino">' + esc(fino) + '</span>' : '') + extra + '</small>' + boton + '</div>' +
          '<div class="m">' + (antes ? '<s>' + antes + '</s>' : '') + imp + '</div><button type="button" class="x" data-x="' + i + '" aria-label="Quitar ' + esc(nom) + '"' + quieto + '><i class="ti ti-trash"></i></button>' +
          '<div class="fx-l2"><input class="fx-pr" data-p="' + i + '" inputmode="decimal" autocomplete="off" aria-label="Precio de ' + esc(nom) + '" value="' + num2(l.precio) + '"' + (quieto || (x.i != null && x.base === 0 ? ' disabled' : '')) + '><span class="fx-ct"><button type="button" data-m="' + i + '" aria-label="Quitar uno de ' + esc(nom) + '"' + (n <= 1 ? ' disabled' : quieto) + '>−</button><input data-q="' + i + '" inputmode="numeric" autocomplete="off" aria-label="Cantidad de ' + esc(nom) + '" value="' + esc(n) + '"' + quieto + '><button type="button" data-n="' + i + '" aria-label="Agregar uno de ' + esc(nom) + '"' + quieto + '>+</button></span></div></div>';
      }), cerrada) + '</div>';
    }
    var izq = h; h = ''; pintarTop(d, cerrada); pintarTotales(d, unidades, todo, cerrada);
    document.querySelector('.bccf-hoja').classList.toggle('modo-ya', cerrada);

    if (cerrada) {
      h = '<div class="bccf-ya" role="alert"><i class="ti ti-lock"></i><b>' + (rev.estado === 'facturada' ? 'Ya facturada' : 'Facturada en parte') + '</b><span>' + (rev.factura ? 'Parece la ' + esc(rev.factura) : 'Revísela en Info Plus') + '</span></div>';
      if (!quieta) c.innerHTML = izq; var la = document.getElementById('bccfLado'); if (la) la.innerHTML = h; pintarPie(d); return;
    }
    if (!lineas.length) { c.innerHTML = izq; var lv = document.getElementById('bccfLado'); if (lv) lv.innerHTML = ''; pintarPie(d); return; }
    if (rev.confirmar) h += '<div class="bccf-rev" role="alert"><b>' + (rev.estado === 'parecida' ? 'Posible repetida' : 'No se pudo comprobar') + '</b>' +
      (rev.estado === 'parecida' ? 'Se parece a la ' + esc(rev.factura) + '. Si la prefactura ya tiene factura en Info Plus, no la cobre.' : 'Confirme en Info Plus que no está facturada') + '<button type="button" id="bccfRevisada">' + (rev.estado === 'parecida' ? 'Es otra venta' : 'No está facturada') + '</button></div>';

    // Info Plus no devolvió la existencia: la cajera confirma cada artículo. El mismo botón pone y quita.
    if ((d.sin_dato || []).length) h += '<div class="bccf-rev" role="group" aria-label="Existencia sin confirmar"><b>Existencia sin confirmar</b>' + d.sin_dato.map(function (x) {
      return '<button type="button" class="bccf-conf" role="checkbox" aria-checked="' + !!x.confirmado + '" data-mano="' + esc(x.codarticulo) + '"><i class="ti ti-' + (x.confirmado ? 'square-check-filled' : 'square') + '"></i>Tengo ' + esc(x.cantidad) + ' × ' + esc(mayus(x.descripcion || x.codarticulo)) + '</button>'; }).join('') + '</div>';

    // IMEI: se elige en cada equipo; aquí solo se dice cuántos faltan, para saber por qué no deja cobrar.
    var sinIm = faltaImei(ESTADO), nIm = sinIm ? codigosSerie(ESTADO).reduce(function (t, k) { return t + Math.max(0, cantDe(ESTADO, k) - imeisDe(ESTADO, k).length); }, 0) : 0;
    if (sinIm) h += '<button type="button" class="fx-im falta fx-imf" id="bccfFaltaIm" aria-haspopup="dialog"><i class="ti ti-scan"></i>' + (nIm > 1 ? 'Faltan ' + nIm + ' IMEI' : 'Falta 1 IMEI') + '</button>';

    // Forma de pago (una o varias; cada transferencia con banco y referencia)
    h += pagosHtml(d);

    (d.errores || []).forEach(function (e) { h += '<div class="bccf-msg er" role="alert"><i class="ti ti-alert-circle"></i><span>' + esc(e) + '</span></div>'; });
    if (d.reintentar) h += '<button type="button" class="bccf-otro" id="bccfOtraVez"><i class="ti ti-refresh"></i>Reintentar</button>';
    (d.avisos || []).forEach(function (a) { h += '<div class="bccf-msg av"><i class="ti ti-alert-triangle"></i><span>' + esc(a) + '</span></div>'; });
    if (!quieta) c.innerHTML = izq;
    var lado = document.getElementById('bccfLado'); if (lado) lado.innerHTML = h;
    pintarPie(d); var ov = document.getElementById('bccfOtraVez'); if (ov) ov.onclick = preparar;
    c = document.getElementById('facturarContenido'); if (!quieta) enlazarCarro();
    var br = document.getElementById('bccfRevisada'); if (br) br.onclick = function () { ESTADO.revisada = true; preparar(); };

    Array.prototype.forEach.call(c.querySelectorAll('[data-mano]'), function (b) { b.onclick = function () {
      var k = b.getAttribute('data-mano'), i = ESTADO.enMano.indexOf(k); if (i < 0) ESTADO.enMano.push(k); else ESTADO.enMano.splice(i, 1);
      (ESTADO.ultimo.sin_dato || []).forEach(function (x) { if (String(x.codarticulo) === k) x.confirmado = i < 0; }); validarPagos(true);
    }; });

    var fi = document.getElementById('bccfFaltaIm'); if (fi) fi.onclick = function () { abrirImei(faltaImei(ESTADO)); };
    if (d.listo && !escribiendo) { var fb = document.getElementById('bccfFacturar'); if (fb && window.matchMedia('(min-width:1024px)').matches) setTimeout(function () { if (!enCampo()) fb.focus(); }, 30); }
    if (escribiendo) { var fx = c.querySelector(escribiendo.sel); if (fx) { fx.value = escribiendo.v; fx.focus({ preventScroll: true }); try { fx.setSelectionRange(escribiendo.s, escribiendo.e); } catch (_e) { /* sin selección */ } } }
    enlazarPagos(c);
  }
  // El servidor tarda y la hoja se repinta: el campo donde se está escribiendo conserva el foco y lo escrito.
  // En esos 30 ms la cajera pudo tocar un campo: quitarle el foco guardaba el precio a medias (RD$ 2 en vez de 23,900).
  function enCampo() { var a = document.activeElement; return !!(a && a.tagName === 'INPUT' && a.id !== 'bccfArt' && a.closest('#v-facturar,#facturarContenido')); }
  function guardarFoco() {
    var a = document.activeElement; if (!a || a.tagName !== 'INPUT' || !a.closest('#bccfCuerpo,#bccfLado')) return null;
    var pg = a.closest('.bccf-pago'), sel = a.id ? '#' + a.id : a.hasAttribute('data-p') ? 'input[data-p="' + a.getAttribute('data-p') + '"]' : a.hasAttribute('data-q') ? 'input[data-q="' + a.getAttribute('data-q') + '"]' : a.hasAttribute('data-d') ? 'input[data-d="' + a.getAttribute('data-d') + '"]' : pg && a.hasAttribute('data-k') ? '.bccf-pago[data-i="' + pg.getAttribute('data-i') + '"] input[data-k="' + a.getAttribute('data-k') + '"]' : null;
    return sel ? { sel: sel, v: a.value, s: a.selectionStart == null ? a.value.length : a.selectionStart, e: a.selectionEnd == null ? a.value.length : a.selectionEnd } : null;
  }

  // ---- IMEI por equipo (dueño, 31-dic-2026: «como está en Prefactura») ----
  // Cada IMEI va con su artículo (imeiDe). Al servidor sigue yendo la lista sola, y él vuelve a comprobar cada uno en la tienda.
  function imeisDe(est, cod) { return (est.imeis || []).filter(function (m) { return est.imeiDe[m] === String(cod); }); }
  function cantDe(est, cod) { return (est.carro || []).reduce(function (t, x) { return t + (x.cod === String(cod) ? Number(x.cant) || 0 : 0); }, 0); }
  function codigosSerie(est) { var v = []; (est.carro || []).forEach(function (x) { if (x.serial && v.indexOf(x.cod) < 0) v.push(x.cod); }); return v; }
  function faltaImei(est) { return codigosSerie(est).filter(function (k) { return imeisDe(est, k).length < cantDe(est, k); })[0] || ''; }
  function ponerImei(est, m, cod) { if (est.imeis.indexOf(m) < 0) est.imeis.push(m); est.imeiDe[m] = String(cod); }
  function quitarImei(est, m) { est.imeis = (est.imeis || []).filter(function (x) { return x !== m; }); delete est.imeiDe[m]; }
  // Al quitar un equipo o bajar la cantidad, su IMEI se va con él. Si no, el servidor lo rechazaba como de otro modelo.
  function podarImeis(est) { (est.imeis || []).slice().reverse().forEach(function (m) { var k = est.imeiDe[m]; if (k && imeisDe(est, k).length > cantDe(est, k)) { quitarImei(est, m); delete est.imSubio[m]; } }); }
  // El servidor devuelve los IMEI juntos, por código de artículo de menor a mayor, y dice cuántos le faltan a cada uno.
  function repartirImeis(lineas, imeis, faltan) {
    var hacen = {}, r = {}, v = (imeis || []).slice();
    (lineas || []).forEach(function (l) { if (l.serial) hacen[l.codarticulo] = (hacen[l.codarticulo] || 0) + (Number(l.cantidad) || 1); });
    (faltan || []).forEach(function (x) { if (hacen[x.codarticulo]) hacen[x.codarticulo] -= x.faltan; });
    Object.keys(hacen).sort(function (a, b) { return a - b; }).forEach(function (k) { r[k] = v.splice(0, hacen[k]); });
    return r;
  }
  function imeisPorLinea(lineas, imeis) {
    var r = repartirImeis(lineas, imeis);
    return (lineas || []).map(function (l) { return l.serial ? r[l.codarticulo].splice(0, Number(l.cantidad) || 1) : []; });
  }
  function recibirImeis(est, d) {
    var van = d.imeis || [], r, no = /^El IMEI ···(\d{4}) no está/;
    if (est.imeis) {
      var malos = est.imeis.filter(function (m) { return van.indexOf(m) < 0 && (d.errores || []).some(function (e) { var x = no.exec(e); return x && x[1] === m.slice(-4); }); });
      if (malos.length) {
        malos.forEach(function (m) { quitarImei(est, m); }); d.errores = d.errores.filter(function (e) { return !no.test(e); });
        est.imMal = 'El ···' + malos[0].slice(-4) + ' no está en Navarrete o es de otro modelo';
      }
    } else est.imeis = van.slice();
    var sobra = /^Sobran IMEI/;
    if ((d.errores || []).some(function (e) { return sobra.test(e); })) {   // el que se acaba de escribir es de otro equipo de la hoja, que ya tiene los suyos
      var v = _imv.nuevos.filter(function (m) { return est.imeis.indexOf(m) >= 0; }); if (!v.length) return;
      // Escaneados muy seguidos: no se sabe cuál es, así que se repiten.
      v.forEach(function (m) { quitarImei(est, m); }); d.errores = d.errores.filter(function (e) { return !sobra.test(e); }); est.imMal = v.length > 1 ? 'Uno es de otro equipo. Repita los últimos ' + v.length : 'Ese IMEI es de otro equipo de la factura';
      return;
    }
    r = repartirImeis(d.lineas, van, d.faltan_imeis);
    Object.keys(r).forEach(function (k) { r[k].forEach(function (m) { if (est.imeis.indexOf(m) >= 0) est.imeiDe[m] = String(k); }); });
  }

  var _imv = { cod: '', espera: '', nuevos: [] }, _series = {};
  function imvAbierta() { var v = document.getElementById('bccfImv'); return v && !v.hidden ? v : null; }
  function imvMal(t) { var e = document.getElementById('bccfImeiMal'), i = document.getElementById('bccfImei'); if (!imvAbierta() || !e) { if (t) aviso(t, 'error'); return; } e.textContent = t; if (!t) { i.removeAttribute('aria-invalid'); return; } i.setAttribute('aria-invalid', 'true'); i.select(); if (window.bcMov) window.bcMov.sacude(i.closest('.bccf-campo')); }
  function abrirImei(cod) {
    var est = ESTADO, v = document.getElementById('bccfImv'), x = (est.carro || []).filter(function (y) { return y.cod === String(cod); })[0];
    if (!v || !x || !est.imeis || est.fin || est.ocupada || est.duda) return;
    var nom = mayus(x.desc || x.cod); _imv = { cod: x.cod, espera: '', nuevos: [] }; est.imVisto[x.cod] = 1;
    v.innerHTML = '<div class="fx-vent' + '' + '" role="dialog" aria-modal="true" aria-label="IMEI de ' + esc(nom) + '"><header><span>IMEI · ' + esc(nom) + '</span><button type="button" class="imv-vol" data-cierra><i class="ti ti-arrow-left"></i>Volver</button></header><div class="cu"><p class="fx-imn" style="margin-bottom:12px">Escanee, escriba o toque el IMEI. <b>La cantidad se ajusta sola.</b></p><div class="imv-fijo">' +
      '<label class="bccf-campo" for="bccfImei"><i class="ti ti-scan"></i><input id="bccfImei" inputmode="numeric" autocomplete="off" placeholder="IMEI o últimos 4" aria-label="IMEI" aria-describedby="bccfImeiMal"><button type="button" class="bccf-scan" id="bccfImeiAdd">Agregar</button></label>' +
      '<div class="bccf-imal" id="bccfImeiMal" role="alert"></div><div class="imv-n"><span id="bccfImT" role="status"></span><span id="bccfImR"></span></div></div><div class="bccf-chips" id="bccfImP"></div><div class="bccf-lb2">IMEI en Navarrete</div><div id="bccfImL"></div></div><div class="imv-pie"><button type="button" class="bccf-pri" id="bccfImOk">Listo</button></div></div>';
    if (v.hidden) abrirVent(v);
    var i = document.getElementById('bccfImei');
    i.addEventListener('input', function () { imvMal(''); imvPintar(); });
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); imvEscrito(); } });
    document.getElementById('bccfImeiAdd').onclick = imvEscrito;
    // Al completar uno, si a otro equipo le falta el suyo, sigue con ese.
    document.getElementById('bccfImOk').onclick = function () { var k = imeisDe(ESTADO, _imv.cod).length >= cantDe(ESTADO, _imv.cod) && faltaImei(ESTADO); if (k) abrirImei(k); else cerrarVent(v); };
    imvPintar(); leerSeries(x.cod);
    // En el teléfono no se abre el teclado encima de la lista.
    if (window.matchMedia('(min-width:1024px)').matches) i.focus();
  }
  // Los IMEI que Info Plus confirma hoy en Navarrete. Si no cuadran con la existencia no se listan: se escanea.
  function leerSeries(cod) {
    var y = _series[cod], cli = cliente(); if (y && (y.leyendo || (!y.error && Date.now() - y.t < 60000))) return;
    y = _series[cod] = { t: Date.now(), leyendo: true, lista: [] }; imvPintar();
    var fin = function (r) {
      var d = r && r.data; y.leyendo = false;
      if (!d || !d.ok) y.error = 'No se pudo leer la lista. Escanee el IMEI.';
      else { y.lista = (d.imeis || []).map(function (m) { return String(m).trim(); }).filter(function (m) { return /^\d{14,17}$/.test(m); }); y.completa = y.lista.length > 0 && y.lista.length === (d.imeis || []).length; }
      if (_imv.cod === cod) imvPintar();
    };
    if (!cli) { fin(null); return; }
    Promise.race([Promise.resolve(cli.functions.invoke('infoplus-imei-almacen', { body: { codarticulo: cod, codalmacen: '7' } })), new Promise(function (r) { setTimeout(r, 12000); })]).then(fin, function () { fin(null); });
  }
  function imvLibres() {
    var i = document.getElementById('bccfImei'), f = String(i && i.value || '').replace(/\D/g, '');
    return ((_series[_imv.cod] || {}).lista || []).filter(function (m) { return (ESTADO.imeis || []).indexOf(m) < 0 && (!f || m.indexOf(f) >= 0); });
  }
  function imvPintar() {
    var v = imvAbierta(); if (!v || !document.getElementById('bccfImL')) return;
    var caja = v.querySelector('.cu'), alto = document.getElementById('bccfImL').getBoundingClientRect().top;
    var cod = _imv.cod, y = _series[cod] || {}, mios = imeisDe(ESTADO, cod), n = cantDe(ESTADO, cod), l = imvLibres(), p = document.getElementById('bccfImP'), L = document.getElementById('bccfImL');
    // Igual que en Prefactura: los elegidos salen arriba con su × y se van de la lista.
    var lista = y.lista || [], f = document.getElementById('bccfImei').value.replace(/\D/g, ''), resta = n - mios.length; v.firstChild.classList.toggle('muchos', lista.length > 6 || mios.length > 4);
    p.innerHTML = mios.map(function (m) { return '<span class="bccf-chip">' + esc(m) + '<button type="button" aria-label="Quitar IMEI ' + esc(m) + '" data-q="' + esc(m) + '"><i class="ti ti-x"></i></button></span>'; }).join(''); p.scrollTop = p.scrollHeight;
    document.getElementById('bccfImT').innerHTML = _imv.espera ? '<b>Comprobando</b>' : n > 1 ? '<b>' + (resta > 0 ? mios.length + ' de ' + n : n + ' IMEI') + '</b>' : '';
    // Se llevan todos los que quedan: un toque los pone.
    var R = document.getElementById('bccfImR'), todos = y.completa && !f && resta > 1 && l.length === resta;
    R.innerHTML = todos ? '<button type="button" id="bccfImTodos">Poner los ' + resta + '</button>' : '';
    if (todos) document.getElementById('bccfImTodos').onclick = function () { l.forEach(function (m) { ponerImei(ESTADO, m, cod); }); revisarImeis(true); imvPintar(); };
    L.innerHTML = y.leyendo ? '<p class="fx-imn">Buscando' + PUNTOS + '</p>' : y.error ? '<p class="fx-imn">' + esc(y.error) + '</p>' : !lista.length ? '<p class="fx-imn">Sin lista en Info Plus. Escanee el IMEI.</p>'
      : !l.length ? '<p class="fx-imn">' + (f ? 'Ninguno con ese número' : 'Ya están todos') + '</p>'
      : '<div class="fx-ims">' + l.slice(0, 300).map(function (m) { return '<button type="button" data-el="' + esc(m) + '" aria-label="Agregar IMEI ' + esc(m) + '"><i class="ti ti-plus"></i>' + esc(m.slice(0, -4)) + '<b>' + esc(m.slice(-4)) + '</b></button>'; }).join('') + '</div>' + (l.length > 300 ? '<p class="fx-imn">Escriba los últimos números para ver más</p>' : '');
    Array.prototype.forEach.call(L.querySelectorAll('[data-el]'), function (b) { b.onclick = function () { elegirImei(b.getAttribute('data-el'), true); }; });
    Array.prototype.forEach.call(p.querySelectorAll('[data-q]'), function (b) { b.onclick = function () { var va = imeisDe(ESTADO, cod).length === cantDe(ESTADO, cod) && bajarCant(ESTADO, cod); quitarImei(ESTADO, b.getAttribute('data-q')); delete ESTADO.imSubio[b.getAttribute('data-q')]; _imv.espera = ''; imvMal(''); if (va) { tocar(); imvPintar(); } else revisarImeis(true); }; });
    // Los elegidos salen encima de la lista: se baja lo mismo que crecieron, para que la lista no se mueva bajo el dedo.
    if (caja.scrollTop > 0 || mios.length) caja.scrollTop += L.getBoundingClientRect().top - alto;
  }
  function imvEscrito() {
    var i = document.getElementById('bccfImei'), v = String(i.value || '').replace(/\D/g, ''), y = _series[_imv.cod] || {}, l = imvLibres().filter(function (m) { return m.slice(-v.length) === v; });
    if (!v) return imvMal('Escanee o escriba el IMEI');
    if ((ESTADO.imeis || []).indexOf(v) >= 0) return imvMal('Ese IMEI ya está puesto');
    if (v.length >= 4 && l.length === 1) return elegirImei(l[0], true);   // bastan los últimos números si solo uno termina así
    if (v.length < 14) return imvMal(l.length > 1 ? 'Hay ' + l.length + ' con ese número. Elija uno.' : 'IMEI incompleto: ' + v.length + ' de 15 dígitos');
    if (y.completa) return imvMal('No está en Navarrete o es de otro modelo');
    elegirImei(v, false);
  }
  // «sabido»: viene de la lista. El escrito a mano espera a que el servidor diga que está en la tienda.
  function elegirImei(m, sabido) {
    var est = ESTADO, cod = _imv.cod, sube = imeisDe(est, cod).length >= cantDe(est, cod); if (est.ocupada || est.fin) return;
    // La cantidad sigue a los IMEI. Si se escribió una mayor (20), primero se completan esos.
    if (sube) { renglonDe(est, cod).cant++; est.imSubio[m] = cod; }
    ponerImei(est, m, cod); document.getElementById('bccfImei').value = ''; imvMal(''); _imv.espera = sabido ? '' : m;
    if (!sabido) _imv.nuevos.push(m);
    if (sube) { tocar(); imvPintar(); } else { revisarImeis(sabido); if (!sabido && !est.ocupado) { _imv.espera = ''; imvPintar(); } }
    if (window.matchMedia('(min-width:1024px)').matches) document.getElementById('bccfImei').focus({ preventScroll: true });
  }
  function renglonDe(est, cod) { return (est.carro || []).filter(function (x) { return x.cod === String(cod); }).pop(); }
  function bajarCant(est, cod) { var x = renglonDe(est, cod); if (!x || x.cant <= 1 || cantDe(est, cod) <= 1) return false; x.cant--; return true; }
  // Si el servidor no aceptó el IMEI, o era de otro equipo, la cantidad que subió con él vuelve atrás.
  function devolverCant(est) {
    var va = false; Object.keys(est.imSubio).forEach(function (m) { var k = est.imSubio[m]; if (est.imeis.indexOf(m) < 0 || est.imeiDe[m] !== k) va = bajarCant(est, k) || va; });
    est.imSubio = {}; return va;
  }
  // Al elegir varios seguidos el servidor se consulta una vez, al parar.
  function revisarImeis(junto) { sucio(); ESTADO.ultimo = local(); pintar(ESTADO.ultimo, true); clearTimeout(_tPagos); if (junto) { apagar(true); _tPagos = setTimeout(preparar, 450); } else preparar(); imvPintar(); }
  function imvLlego(est) {
    if (!est.imMal && est.edicion !== est.enviada) { if (!imvAbierta()) autoImei(); return; }   // ya se eligió otro: falta su respuesta
    var mal = est.imMal; est.imMal = ''; _imv.espera = ''; _imv.nuevos = [];
    if (mal) { imvPintar(); imvMal(mal); return; }
    if (imvAbierta()) { alSoltar(imvPintar); return; }
    autoImei();
  }
  // Un equipo recién puesto abre su lista solo, una vez, igual que en Prefactura. No interrumpe si se está escribiendo.
  function autoImei() {
    var est = ESTADO, rev = (est.ultimo || {}).revision || {}, cod = est.imeis && codigosSerie(est).filter(function (k) { return !est.imVisto[k] && imeisDe(est, k).length < cantDe(est, k); })[0];
    if (!cod || est.fin || est.ocupada || est.duda || rev.estado === 'facturada' || rev.estado === 'parcial' || rev.confirmar || (_busca && _busca.abierta())) return;
    if (document.querySelector('#facturarContenido .fx-velo:not([hidden])') || document.getElementById('modalConfirm') || document.getElementById('modalBuscadorArt') || !document.getElementById('v-facturar').classList.contains('active')) return;
    if (enCampo()) { est.imVisto[cod] = 1; return; }
    abrirImei(cod);
  }

  // ---- Precio, cantidad y artículos ----
  function enlazarCarro() {
    var c = document.getElementById('bccfCuerpo'), cada = function (s, f) { Array.prototype.forEach.call(c.querySelectorAll(s), f); }, num = function (v) { return c2(String(v).replace(/[^\d.]/g, '')); };
    var fila = function (b, k) { return ESTADO.carro[Number(b.getAttribute(k))]; }, entra = function (inp) { inp.addEventListener('focus', function () { inp.select(); }); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } }); inp.addEventListener('input', sucio); inp.addEventListener('blur', function () { setTimeout(function () { if (_repinta && !_abajo && document.body.contains(inp)) pintar(ESTADO.ultimo, true); }, 0); }); };
    cada('[data-im]', function (b) { b.onclick = function () { abrirImei(b.getAttribute('data-im')); }; });
    cada('[data-x]', function (b) { b.onclick = function () { quitar(Number(b.getAttribute('data-x'))); }; });
    cada('[data-m]', function (b) { b.onclick = function () { var x = fila(b, 'data-m'); if (x.cant > 1) { x.cant--; tocar(); } }; });
    cada('[data-n]', function (b) { b.onclick = function () { fila(b, 'data-n').cant++; tocar(); }; });
    cada('input[data-q]', function (i) { entra(i); i.addEventListener('change', function () { var x = fila(i, 'data-q'), v = Math.min(999, Math.max(1, parseInt(String(i.value).replace(/\D/g, ''), 10) || 1)); x.cant = v; tocar(); }); });
    cada('input[data-d]', function (i) { entra(i); i.addEventListener('change', function () { fila(i, 'data-d').desc = i.value.trim() || 'Servicio técnico'; tocar(); }); });
    cada('input[data-p]', function (i) { entra(i); i.addEventListener('change', function () {
      var x = fila(i, 'data-p'), v = num(i.value), m = piso(x);
      if (i.value.trim() === '') v = x.precio;
      if (v < m) { v = m; decir(x, 'Mín. ' + rd(m)); }
      if (v === x.precio && !_sucio) { i.value = num2(v); ponerDice(); return; }
      x.precio = v; tocar();
    }); });
  }
  // Cliente, nivel, datos, accesos rápidos y buscador. Solo se repinta si cambió algo de esto: así no se pierde lo que se está escribiendo.
  var _topK = '', _tArt = null, _nArt = 0;
  function pintarTop(d, cerrada) {
    var t = document.getElementById('bccfTop'), e = ESTADO, s = d.resumen || {}; if (!t) return;
    var vend = nombreCorto(e.pref ? s.vendedor_nombre || 'Empleado ' + s.vendedor : d.cajero || (typeof sessionUser !== 'undefined' && sessionUser && sessionUser.nombre) || ''), fijo = !!e.pref, cli = fijo ? { cod: String(s.cliente || '1'), nombre: s.cliente_nombre } : e.cli, subir = regla() === 'subir';
    var puestos = (e.carro || []).filter(function (x) { return x.i == null || x.vuelta; }).map(function (x) { return x.cod; }), k = JSON.stringify([idVenta(e), cli.cod, fijo && cli.nombre, e.nivel, vend, subir, cerrada, RAPIDOS.map(function (r) { return puestos.indexOf(r[0]) >= 0; }), !!deCatalogo('1161')]);
    if (k === _topK && t.innerHTML) return; _topK = k;
    var nom = cli.cod === '1' ? (fijo && cli.nombre && !/CONTADO/i.test(cli.nombre) ? titulo(cli.nombre) : 'Contado') : titulo(cli.nombre), h = '<div class="fx-franja"><div class="fx-c"><span>Cliente</span>' + (fijo ? '<div class="fx-fijo">' + esc(nom) + '</div>' : '<button type="button" class="fx-cli" id="bccfCliB" aria-haspopup="dialog"><i class="ti ti-user"></i><span class="n">' + esc(nom) + '</span><span class="c">Cambiar</span></button>') + '</div>';
    h += '<div class="fx-c"><span>Precio</span>' + ((subir && fijo) || cerrada ? '<div class="fx-fijo">' + ['', 'Final', 'Por mayor', 'Extremo'][e.nivel] + '</div>' : '<div class="bccf-seg" role="group" aria-label="Nivel de precio">' + [[1, 'Final'], [2, 'Por mayor'], [3, 'Extremo']].map(function (n) { return '<button type="button" data-niv="' + n[0] + '" aria-pressed="' + (e.nivel === n[0]) + '">' + n[1] + '</button>'; }).join('') + '</div>') + '</div>';
    h += '<div class="fx-c"><span>Almacén</span><div class="fx-fijo">' + esc(s.tienda || 'Navarrete') + '</div></div><div class="fx-c"><span>Vendedor</span><div class="fx-fijo">' + esc(vend || '—') + '</div></div></div>';
    if (!fijo && cli.cod === '1') h += '<div class="fx-datos">' + [['tel', 'WhatsApp', '809-123-4567', 'tel'], ['nombre', 'Nombre', 'Ej. Juan Pérez', 'text'], ['ced', 'Cédula', '001-0000000-0', 'numeric']].map(function (c) { return '<label>' + c[1] + '<input data-c="' + c[0] + '" autocomplete="off" inputmode="' + c[3] + '" placeholder="' + c[2] + '" value="' + esc(cli[c[0]]) + '"></label>'; }).join('') + '</div>';
    h += '<div class="fx-rap" role="group" aria-label="Accesos rápidos">' + RAPIDOS.map(function (r) { var a = deCatalogo(r[0]); return '<button type="button" data-rap="' + r[0] + '" aria-pressed="' + (puestos.indexOf(r[0]) >= 0) + '"><i class="ti ' + r[1] + '"></i><span class="tx"><b>' + r[2] + '</b><small style="display:block">' + (r[3] ? rd(precioDe((a && a.niveles) || r[3], e.nivel)).replace(/\.00$/, '') : 'Precio libre') + '</small></span></button>'; }).join('') + '</div>' +
      '<div class="fx-busca" data-bcbp-no><label class="bccf-campo" for="bccfArt"><i class="ti ti-scan"></i><input id="bccfArt" autocomplete="off" placeholder=" " aria-label="Buscar o escanear artículo"><span class="bus-t">Buscar artículo<small>Nombre, código o IMEI</small></span></label><div id="bccfArtRes"></div></div>';
    var ac = document.activeElement, foco = ac && ac.id === 'bccfArt' ? ac.value : null;   // el lector no pierde el campo si esto se repinta
    t.innerHTML = h;
    if (foco !== null) { var na = document.getElementById('bccfArt'); na.value = foco; na.focus({ preventScroll: true }); }
    var cb = document.getElementById('bccfCliB'); if (cb) cb.onclick = elegirCliente;
    Array.prototype.forEach.call(t.querySelectorAll('[data-niv]'), function (b) { b.onclick = function () { ponerNivel(Number(b.getAttribute('data-niv'))); }; });
    Array.prototype.forEach.call(t.querySelectorAll('[data-rap]'), function (b) { b.onclick = function () { rapido(b.getAttribute('data-rap')); }; });
    Array.prototype.forEach.call(t.querySelectorAll('[data-c]'), function (i) { i.addEventListener('input', function () { e.cli[i.getAttribute('data-c')] = i.value; sucio(); clearTimeout(_tPagos); if (e.carro.length) _tPagos = setTimeout(preparar, 900); else e.enviada = e.edicion; }); });
    var q = document.getElementById('bccfArt'), res = document.getElementById('bccfArtRes');
    q.addEventListener('click', function () { if (!q.value) abrirBusca(''); });
    q.addEventListener('input', function () { clearTimeout(_tArt); if (/[a-záéíóúñ]/i.test(q.value) && abrirBusca(q.value)) { q.value = ''; res.innerHTML = ''; _nArt++; return; } _tArt = setTimeout(function () { buscarArt(q, res); }, 280); });
    q.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); clearTimeout(_tArt); buscarArt(q, res, true); }
      if (ev.key === 'ArrowDown') { var p = res.querySelector('button'); if (p) { ev.preventDefault(); p.focus(); } }
    });
    res.addEventListener('keydown', function (ev) { var b = ev.target, o = ev.key === 'ArrowDown' ? b.nextElementSibling : ev.key === 'ArrowUp' ? b.previousElementSibling || q : null; if (o) { ev.preventDefault(); o.focus(); } });
  }
  function puedeDescuento(d) { if (d.puede_descuento !== undefined) return d.puede_descuento; try { return (typeof isAdminUser === 'function' && isAdminUser()) || tienePermiso('ventas_facturar_descuento'); } catch (_e) { return false; } }
  function pintarTotales(d, unidades, todo, cerrada) {
    var k = document.getElementById('bccfTotales'), s = d.resumen || {}, campo = puedeDescuento(d) && !cerrada && unidades > 0; if (!k) return;
    if (!todo && document.activeElement && document.activeElement.id === 'bccfDesc') return;   // no se pisa lo que se está escribiendo
    k.innerHTML = '<div><span>Artículos</span><b>' + unidades + '</b></div><div><span>Subtotal</span><b>' + rd(s.subtotal != null ? s.subtotal : s.total) + '</b></div>' + (campo ? '<label class="fx-desc" for="bccfDesc"><span>Descuento RD$</span><input id="bccfDesc" class="fx-pr" inputmode="decimal" autocomplete="off" placeholder="0.00" value="' + (Number(s.descuento) > 0 ? num2(s.descuento) : '') + '"' + (ESTADO.ocupada || ESTADO.duda ? ' disabled' : '') + '></label>' : Number(s.descuento) > 0 ? '<div><span>Descuento</span><b>−' + rd(s.descuento) + '</b></div>' : '') + '<div class="t"><span>Total</span><b>' + rd(s.total) + '</b></div>';
    var i = document.getElementById('bccfDesc'); if (!i) return;
    i.addEventListener('focus', function () { i.select(); }); i.addEventListener('input', sucio);
    i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
    i.addEventListener('change', function () {
      var v = c2(String(i.value).replace(/[^\d.]/g, '')), suma = c2((ESTADO.carro || []).reduce(function (a, x) { return a + x.precio * x.cant; }, 0)), pc = d.desc_max === undefined ? 100 : Number(d.desc_max), max = c2(suma * pc / 100);
      if (v > max || (v > 0 && v >= suma)) { v = pc < 100 ? max : 0; decir(null, pc < 100 ? 'Máx. ' + pc + ' % · ' + rd(max) : 'Es mayor que la venta'); }
      ESTADO.desc = v; tocar();
    });
  }
  // ---- Ventana «Buscar artículo» (dueño, 27-dic-2026: «ponlo así en factura también»): la de Prefactura (taller-recepcion.js) con las
  // reglas de Factura: Navarrete, nivel de esta venta y agregar(). Se abre al tocar el campo, con F2 o al escribir una letra; el lector
  // y los números siguen entrando por el campo.
  var _busca = null, _sinCat = false;
  function lineaDe(cod) { return (ESTADO.carro || []).filter(function (x) { return x.cod === cod && x.precio > 0 && cod !== '1121'; })[0]; }
  // El precio con el que va a entrar: el que traía, el de su línea o el de lista (mismo orden que agregar()).
  function precioEntra(a) {
    var cod = String(a.codigo), b = ESTADO.carro ? quitada(cod) : null, ya = ESTADO.carro && lineaDe(cod);
    if (b) return (ESTADO.carro.filter(function (x) { return x.i === b.i; })[0] || b).precio;
    return ya ? ya.precio : precioDe(a.niveles, ESTADO.nivel);
  }
  // Se relee al agregar: el catálogo de la pantalla puede tener horas. Si tarda o falla, va con lo que se ve y el servidor lo revisa.
  function alDia(a) {
    var cli = cliente(); if (!cli) return Promise.resolve(a);
    var lee = Promise.resolve(cli.from('infoplus_articulos').select('codigo,descripcion,referencia,niveles,niveles_min,existencias').eq('codigo', String(a.codigo)).limit(1)).then(function (r) { return (r && !r.error && r.data && r.data[0]) || a; }, function () { return a; });
    return Promise.race([lee, new Promise(function (r) { setTimeout(function () { r(a); }, 1500); })]);
  }
  // Qué se vende y qué va con qué en Navarrete (función factura_sugeridos: solo códigos). Sin ella la ventana abre con el catálogo normal.
  var _sug = null, _sugPide = false;
  function pedirSugeridos() {
    var cli = cliente(); if (_sug || _sugPide || !cli || typeof cli.rpc !== 'function') return; _sugPide = true;
    Promise.resolve(cli.rpc('factura_sugeridos', { p_tienda: 7 })).then(function (r) {
      var d = r && !r.error && r.data; if (!d || !Array.isArray(d.top)) return;
      var puesto = {}; d.top.forEach(function (c, i) { puesto[c] = i; }); _sug = { top: d.top, con: d.con || {}, grupo: d.grupo || {}, puesto: puesto }; if (_busca) _busca.repintar();
    }, function () { });   // si no se puede, no se insiste hasta recargar la página
  }
  function grupoDe(d) { return String(d || '').trim().split(/\s+/)[0].toUpperCase(); }
  window.__bccfSug = function (d) { if (d) { var p = {}; d.top.forEach(function (c, i) { p[c] = i; }); d.puesto = p; _sug = d; } else { _sug = null; _sugPide = false; pedirSugeridos(); } };   // solo para las pruebas
  function deEquipo(d) { return /^\s*(CELULAR|IPHONE|PANTALLA|BATERIA)|ANDROID/i.test(d || ''); }
  // ¿Le sirve a ese equipo? iPhone hasta el 14 lleva Lightning; del 15 en adelante y los demás, Tipo C. Lo que es solo de una marca no va con la otra.
  function sirve(equipo, sug) {
    var v = String(equipo || '').toUpperCase(), x = String(sug || '').toUpperCase(), ip = /IPHONE/.test(v), n = /IPHONE\s+(\d+)/.exec(v), soloIp = /IPHONE/.test(x) && !/SAMSUNG|ANDROID/.test(x);
    if (/ DIAL /.test(v)) return false;   // de teclas: ni cover ni lámina
    if (/^\s*(CARGADOR|CABLE)/.test(x)) return ip && !(n && Number(n[1]) >= 15) ? soloIp : !soloIp && /TIPO C/.test(x);
    return ip ? !/ANDROID/.test(x) : !soloIp;
  }
  function sugeridos() {
    var g = { va: [], top: [] }; if (!_sug) return g;
    var en = {}, pts = {}, hay = function (a) { return !!a && !en[a.codigo] && Number((a.existencias || {})['7']) > 0; };
    var venta = (ESTADO.carro || []).filter(function (x) { en[x.cod] = 1; return !LIBRE[x.cod]; }).map(function (x) { return { cod: x.cod, d: (deCatalogo(x.cod) || {}).descripcion || x.desc || '' }; });
    var equipos = venta.filter(function (x) { return deEquipo(x.d); }), va = function (a) { return hay(a) && (!equipos.length || equipos.some(function (e) { return sirve(e.d, a.descripcion); })); };
    venta.forEach(function (x) {
      var suma = function (l, peso) { (l || []).forEach(function (c, i) { var a = deCatalogo(c); if (va(a) && (peso === 1 || !/^(PANTALLA|BATERIA)$/.test(grupoDe(a.descripcion)))) pts[c] = Math.max(pts[c] || 0, peso * (10 - i)); }); };   // por grupo nunca una pantalla o batería: sería de otro modelo
      suma(_sug.con[x.cod], 1); suma(_sug.grupo[grupoDe(x.d)], 0.5);
    });
    var esCarg = function (a) { return grupoDe(a.descripcion) === 'CARGADOR'; }, arts = _sug.top.map(deCatalogo).filter(hay);
    // Un celular sin cargador entre lo sugerido (el de siempre se agotó o no le sirve): el más vendido que sí le sirve.
    if (equipos.some(function (e) { return grupoDe(e.d) === 'CELULAR'; }) && !venta.some(function (x) { return grupoDe(x.d) === 'CARGADOR'; }) && !Object.keys(pts).some(function (c) { return esCarg(deCatalogo(c)); })) { var cg = arts.filter(function (a) { return esCarg(a) && va(a); })[0]; if (cg) pts[cg.codigo] = 11; }
    var cu = {}; g.va = Object.keys(pts).sort(function (a, b) { return pts[b] - pts[a]; }).map(deCatalogo).filter(function (a) { var k = grupoDe(a.descripcion); return (cu[k] = (cu[k] || 0) + 1) <= 2; }).slice(0, 4);   // máximo dos por tipo
    g.top = arts.filter(function (a) { return g.va.indexOf(a) < 0; }).slice(0, 10);
    return g;
  }
  function abrirBusca(txt) {
    var vista = document.getElementById('v-facturar');
    if (!vista || typeof window.bcRxBuscador !== 'function' || !document.documentElement.classList.contains('bc-pf') || !ESTADO.carro || ESTADO.fin || ESTADO.ocupada || ESTADO.duda) return false;
    if (_sinCat) {   // el catálogo no cargó: se busca directo por el campo, y mientras tanto se intenta otra vez
      if (deCatalogo('1161') || (typeof cache !== 'undefined' && (cache.infoplusArticulos || []).length)) _sinCat = false;
      else { try { if (typeof _infoplusCargando === 'undefined' || !_infoplusCargando) _ensureInfoplusArticulos(); } catch (_e) { } return false; }
    }
    if (!_busca) _busca = window.bcRxBuscador(vista, null, {
      almacen: '7', nivel: function () { return ESTADO.nivel; }, precio: precioEntra, libre: function (a) { return !!LIBRE[String(a.codigo)]; },
      van: function (a) { return (ESTADO.carro || []).reduce(function (n, x) { return n + (x.cod === String(a.codigo) ? x.cant : 0); }, 0); },
      cliente: function () { var s = (ESTADO.ultimo || {}).resumen || {}, c = ESTADO.pref ? { cod: String(s.cliente || '1'), nombre: s.cliente_nombre } : ESTADO.cli; return c.cod === '1' ? '' : titulo(c.nombre); },
      agregar: function (a, imei) { var est = ESTADO; return alDia(a).then(function (x) { return est === ESTADO && meter(x, imei); }); },
      catalogo: function () { if (typeof abrirBuscadorArticulos !== 'function') return; abrirBuscadorArticulos(null, function (a) { meter(a, ''); }); try { _artBusc.estricto = true; } catch (_e) { } },
      sinDato: esSinDato, sinPrecio: function (a) { return sinPrecio(a) ? (regla() === 'libre' ? 1 : 2) : 0; },
      sugeridos: sugeridos, fama: function (a) { var p = _sug && _sug.puesto[String(a.codigo)]; return p == null ? 999 : p; },
      sinCatalogo: function (t) { _sinCat = true; var i = document.getElementById('bccfArt'), r = document.getElementById('bccfArtRes'); if (!i || !r) return; i.value = t; i.focus(); if (t) buscarArt(i, r); },
      alCerrar: function () { var i = document.getElementById('bccfArt'); if (i && i.offsetParent && window.matchMedia('(min-width:1024px)').matches) i.focus(); setTimeout(autoImei, 80); }
    });
    if (!_busca) return false;
    pedirSugeridos(); leerSinDato();
    var r = document.getElementById('bccfArtRes'); if (r) r.innerHTML = '';
    if (!_busca.abierta()) _busca.abrir(txt);
    return true;
  }
  // «solo»: Enter o el lector; con un resultado se agrega sin tocar nada más.
  function buscarArt(q, res, solo) {
    var v = String(q.value || '').trim(), cli = cliente(), n = ++_nArt, dig = v.replace(/\D/g, ''), esImei = /^\d{14,17}$/.test(v), esCod = /^\d{1,7}$/.test(v), pal = v.replace(/[^\wáéíóúñÁÉÍÓÚÑ ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!cli || (!esCod && !esImei && pal.join('').length < 3)) { res.innerHTML = ''; return; }
    var leer = function (f) { return f(cli.from('infoplus_articulos').select('codigo,descripcion,referencia,niveles,niveles_min,existencias')).then(function (r) { if (!r || r.error) throw 0; return r.data || []; }); };
    var pide = esImei ? cli.from('infoplus_seriales').select('codproducto').eq('imei', dig).limit(1).then(function (r) { if (!r || r.error) throw 0; var c = r.data && r.data[0] && r.data[0].codproducto; return c == null ? [] : leer(function (x) { return x.eq('codigo', c).limit(1); }); })
      : esCod ? leer(function (x) { return x.eq('codigo', v).limit(1); }).then(function (l) { return l.length ? l : leer(function (x) { return x.ilike('descripcion', '%' + v + '%').limit(12); }); })
      : leer(function (x) { return x.ilike('descripcion', '%' + pal.join('%') + '%').limit(12); });
    var poner = function (a) { res.innerHTML = ''; q.value = ''; meter(a, esImei ? dig : ''); var x = document.getElementById('bccfArt'); if (x && window.matchMedia('(min-width:1024px)').matches) x.focus(); };
    pide.then(function (l) {
      if (n !== _nArt || !document.body.contains(res)) return;
      if (solo && l.length === 1) { poner(l[0]); return; }
      var hay = function (a) { return Number((a.existencias || {})['7']) || 0; };
      if (!LIBRE[v]) l = l.slice().sort(function (a, b) { return (hay(b) > 0) - (hay(a) > 0); });
      res.innerHTML = l.length ? l.map(function (x, i) { var k = LIBRE[String(x.codigo)] ? null : hay(x); return '<button type="button" class="fx-op' + (k !== null && k <= 0 ? ' sin' : '') + '" data-a="' + i + '"><span class="d">' + esc(mayus(x.descripcion)) + '<small>' + esc(x.codigo) + (function (f) { return f ? ' · ' + esc(f) : ''; })(partes({ descripcion: completo(x), codarticulo: x.codigo })[1]) + (k === null ? '' : esSinDato(x) ? ' · Sin confirmar' : k > 0 ? ' · Hay ' + k : ' · Sin existencia') + '</small></span><span class="m">' + rd(precioDe(x.niveles, ESTADO.nivel)) + '</span></button>'; }).join('') : '<div class="bccf-nota" style="margin:12px">Sin resultados</div>';
      Array.prototype.forEach.call(res.querySelectorAll('button'), function (b) { b.onclick = function () { poner(l[Number(b.getAttribute('data-a'))]); }; });
    }, function () { if (n === _nArt) res.innerHTML = '<div class="bccf-msg er" style="margin:0"><span>No se pudo buscar. Intente de nuevo.</span></div>'; });
  }
  document.addEventListener('pointerdown', function (e) { var r = document.getElementById('bccfArtRes'); if (r && r.innerHTML && !(e.target.closest && e.target.closest('.fx-busca'))) r.innerHTML = ''; }, true);
  // Su nivel de precio sale de la ficha de Info Plus (dueño, 24-dic-2026). El cliente cambia cuando ya se sabe: nunca se supone uno.
  function leerNivel(cod) { var cli = cliente(); return cli ? cli.functions.invoke('infoplus-clientes', { body: { nivel_de: cod } }).then(leerResp).then(function (d) { return (d && d.ok && Number(d.nivel)) || 0; }, function () { return 0; }) : Promise.resolve(0); }
  function elegirCliente() {
    var v = document.getElementById('bccfOtra'), l = null;
    v.innerHTML = '<div class="fx-vent" role="dialog" aria-modal="true" aria-label="Cliente"><header><span>Cliente</span><button type="button" class="bccf-x" data-cierra aria-label="Cerrar"><i class="ti ti-x"></i></button></header><div class="cu"><label class="bccf-campo" for="bccfCliQ"><i class="ti ti-search"></i><input id="bccfCliQ" autocomplete="off" placeholder="Nombre, teléfono o cédula" aria-label="Buscar cliente"></label><div id="bccfCliL"></div></div></div>';
    abrirVent(v); var q = document.getElementById('bccfCliQ'), c = document.getElementById('bccfCliL');
    var est = ESTADO, vez = 0, elegir = function (x, b) {
      if (!x) { vez++; poner(null, 1); return; }
      var n = ++vez; b.setAttribute('aria-busy', 'true'); b.querySelector('small').innerHTML = 'Leyendo precio…';
      leerNivel(String(x.codcliente)).then(function (nv) {
        if (n !== vez || est !== ESTADO || !document.body.contains(c)) return;
        if (nv) poner(x, nv); else { aviso('No se pudo leer el precio del cliente', 'error'); ver(); }
      });
    };
    var poner = function (x, nv) { ESTADO.cli = x ? { cod: String(x.codcliente), nombre: x.nombre, tel: '', ced: '' } : { cod: '1', nombre: '', tel: '', ced: '' }; cerrarVent(v); if (nv !== ESTADO.nivel) ponerNivel(nv); else if (ESTADO.carro.length) tocar(); else pintar(ESTADO.ultimo); };
    var ver = function () {
      if (!l) { c.innerHTML = '<div class="bccf-cargando" role="status"><span class="bccf-spin"></span>Leyendo…</div>'; return; }
      var k = norm(q.value), d = k.replace(/\D/g, ''), r = l.filter(function (x) { return String(x.codcliente) !== '1' && (!k || norm(x.nombre).indexOf(k) >= 0 || String(x.codcliente) === k || (d.length > 3 && (String(x.telefono) + ' ' + x.cedula + ' ' + x.rnc).replace(/[^\d ]/g, '').indexOf(d) >= 0)); }), t = r.slice(0, 40);
      c.innerHTML = (k ? '' : '<button type="button" class="fx-op" data-k="-1"><span class="d">Contado<small>Cliente final</small></span></button>') + t.map(function (x, i) { return '<button type="button" class="fx-op" data-k="' + i + '"><span class="d">' + esc(titulo(x.nombre) || 'Sin nombre') + '<small>' + esc(x.codcliente) + (x.telefono ? ' · ' + esc(x.telefono) : '') + '</small></span></button>'; }).join('') + (!l.length ? '<div class="bccf-msg er"><span>No se pudieron leer los clientes</span></div>' : !r.length ? '<div class="bccf-nota">Sin resultados</div>' : '');
      Array.prototype.forEach.call(c.querySelectorAll('[data-k]'), function (b) { b.onclick = function () { elegir(t[Number(b.getAttribute('data-k'))] || null, b); }; });
    };
    q.addEventListener('input', function () { vez++; ver(); }); ver(); if (window.matchMedia('(min-width:1024px)').matches) q.focus();
    Promise.resolve(typeof _ensureInfoplusClientes === 'function' ? _ensureInfoplusClientes() : []).then(function (x) { l = x || []; if (document.body.contains(c)) ver(); }, function () { l = []; if (document.body.contains(c)) ver(); });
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
        if (pagos.filter(esBanco)[0] === x) h += (cuentas.length ? '' : '<span class="bccf-nota">' + (d.cuentas ? 'No se pudieron leer los bancos' : 'Leyendo bancos…') + '</span>') + '</div>';
        h += '<label class="bccf-campo"><i class="ti ti-hash"></i><input autocomplete="off" placeholder="Número de referencia" aria-label="Número de referencia" data-k="referencia" value="' + esc(x.referencia || '') + '"></label><button type="button" class="bccf-conf" role="checkbox" aria-checked="' + !!x.confirmado + '"><i class="ti ti-' + (x.confirmado ? 'square-check-filled' : 'square') + '"></i>Confirmado en el banco</button>';
      }
      if (x.forma === 'efectivo') h += '<label class="bccf-campo bccf-monto"><span>Recibido RD$</span><input inputmode="decimal" autocomplete="off" aria-label="Efectivo recibido" id="bccfRecibido" value="' + (ESTADO.recibido ? Number(ESTADO.recibido).toFixed(2) : '') + '"></label>' +
        '<div class="bccf-bill">' + billetes(efectivo()).map(function (v, k) { return '<button type="button" data-r="' + v + '">' + (k ? Number(v).toLocaleString('es-DO') : 'Exacto') + '</button>'; }).join('') + '</div><div class="bccf-dev" id="bccfDev"></div>';
      if (x.forma === 'equipo') h += '<label class="bccf-campo"><i class="ti ti-device-mobile"></i><input autocomplete="off" placeholder="Equipo recibido (modelo o IMEI)" aria-label="Equipo recibido" data-k="detalle" value="' + esc(x.detalle || '') + '"></label>';
      h += '</div>';
    });
    if (sin && !(d.falta || []).length) return h;
    var pide = (d.falta || []).filter(function (k, i, t) { return k !== 'existencia' && t.indexOf(k) === i; }).map(function (k) { return { precio: 'precio', banco: 'banco', referencia: 'referencia', confirmar: 'confirmación', equipo: 'equipo recibido' }[k] || k; });
    if (pide.length) h += '<div class="bccf-pide" role="status"><i class="ti ti-arrow-up"></i>Falta ' + esc(pide.join(', ').replace(/, ([^,]*)$/, ' y $1')) + '</div>';
    if (sin) return h;
    var cu = cuadre(total);
    h += '<div class="bccf-cuadre"><span id="bccfFalta" role="status" class="' + cu[0] + '">' + cu[1] + '</span>' +
      (pagos.length < 3 ? '<button type="button" class="bccf-otro" id="bccfOtroPago"><i class="ti ti-plus"></i>Dividir pago</button>' : '') + '</div>';
    return h;
  }
  // «Pago completo» solo cuando de verdad lo está (30-dic-2026): cuadra el monto, se recibió el efectivo y el banco tiene
  // sus datos. Si falta algo que ya se dice arriba («Falta RD$ …», «Falta referencia»), aquí no se repite.
  function cuadre(total) {
    var f = Math.round((total - sumaPagos()) * 100) / 100;
    if (Math.abs(f) >= 0.01) return ['mal', f > 0 ? 'Falta ' + rd(f, true) : 'Sobra ' + rd(-f, true)];
    if (efectivo() > 0 && !Number(ESTADO.recibido)) return ['mal', 'Falta lo recibido'];
    var ok = !(efectivo() > 0 && faltaRecibir() > 0) && ESTADO.pagos.every(function (x) {
      return x.forma && (!esBanco(x) || (x.cuenta && String(x.referencia || '').replace(/\W/g, '').length > 3 && x.confirmado)) && (x.forma !== 'equipo' || String(x.detalle || '').trim().length > 2); });
    return ok ? ['ok', '<i class="ti ti-circle-check"></i> Pago completo'] : ['', ''];
  }
  function pintarCuadre() {
    var el = document.getElementById('bccfFalta'); if (!el || !ESTADO.ultimo) return;
    var c = cuadre(Number(ESTADO.ultimo.resumen.total || 0)); if (el.className !== c[0]) el.className = c[0]; if (el.innerHTML !== c[1]) el.innerHTML = c[1];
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
    pintarCuadre(); verCancelar();
    if (!ESTADO.ocupado) apagar(!!ESTADO.duda || !(ESTADO.ultimo && ESTADO.ultimo.listo && f <= 0) || _sucio);
  }
  var _sucio = false;
  var _tPagos = null;
  // Cualquier cambio apaga «Facturar» hasta que el servidor vuelva a revisar.
  function sucio() { _sucio = true; ESTADO.edicion++; apagar(true); verCancelar(); }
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
          pintarCuadre(); if (k === 'monto') apagar(true);
        });
        inp.addEventListener('change', function () { if (_sucio) validarPagos(); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
      });
      var q = fila.querySelector('.bccf-quitar'); if (q) q.onclick = function () { ESTADO.pagos.splice(i, 1); if (ESTADO.pagos.length === 1) ESTADO.pagos[0].monto = Number(ESTADO.ultimo.resumen.total || 0); Array.prototype.forEach.call(document.querySelectorAll('.bccf-quitar'), function (z) { z.disabled = true; }); validarPagos(); };
    });
    var rec = document.getElementById('bccfRecibido');
    if (rec) {
      rec.addEventListener('input', function () { ESTADO.recibido = Number(String(rec.value).replace(/[^\d.]/g, '')) || 0; pintarDevuelta(); var dv = document.getElementById('bccfDev'); if (dv && dv.scrollIntoView) dv.scrollIntoView({ block: 'nearest' }); });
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
