/* Punto de equilibrio: gastos que salen de la tabla de pagos, conta_movimientos (dueño, 14-dic-2026).
 * DATOS INVENTADOS. No usa Internet, Supabase real ni navegador: carga conta-base.js, conta-captura.js y
 * conta-equilibrio.js en un entorno simulado de Node, con una base de mentira y la fecha fija en 14-dic-2026.
 *   node scripts/pruebas/equilibrio-movimientos.cjs
 * Qué comprueba: sin pagos en la tabla todo da igual que antes; noviembre de 2026 no lee de la tabla; diciembre suma
 * solo los pagos de tipo «gasto» por el mes al que corresponden; la tabla manda sobre lo escrito a mano; nada se cuenta
 * dos veces con el estimado del mes anterior; mercancía, préstamos, socio y pases no entran; un fallo de lectura se
 * avisa; y bc_pe_mov_off='1' apaga la lectura. También sirve de banco para otras pruebas: require(...).crear(opciones). */
'use strict';
process.env.TZ = 'America/Santo_Domingo';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RAIZ = path.join(__dirname, '..', '..');
const leer = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const copia = x => JSON.parse(JSON.stringify(x));
const espera = ms => new Promise(r => setTimeout(r, ms));

function elemento() {
  return { innerHTML: '', textContent: '', hidden: false, value: '', offsetWidth: 0, dataset: {}, style: { setProperty() {} },
    classList: { add() {}, remove() {}, toggle() { return false; }, contains() { return false; } },
    setAttribute() {}, removeAttribute() {}, getAttribute() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; },
    addEventListener() {}, removeEventListener() {}, insertAdjacentHTML() {}, appendChild() {}, remove() {}, focus() {}, scrollIntoView() {}, closest() { return null; } };
}

// Base de mentira: responde como Supabase a lo que pide la pantalla. datos = { filas: { 'AAAA-MM': [filas] }, movs: [pagos],
// ventas: { 'AAAA-MM': { cod: { venta, costo } } }, fallaMovs: true|false }
function cliente(datos, reg) {
  function responder(q) {
    if (q.tabla === 'conta_equilibrio') {
      const mes = (q.f.find(x => x[0] === 'eq' && x[1] === 'mes') || [])[2] || '';
      const varios = (q.f.find(x => x[0] === 'in' && x[1] === 'mes') || [])[2];
      if (varios) return { data: copia([].concat(...varios.map(m => (datos.filas || {})[m.slice(0, 7)] || []))), error: datos.fallaFilas ? { message: 'fallo simulado' } : null };
      return { data: copia((datos.filas || {})[mes.slice(0, 7)] || []), error: null };
    }
    if (q.tabla === 'conta_movimientos') {
      reg.movs.push(q);
      if (datos.fallaMovs) return { data: null, error: { message: 'fallo simulado' } };
      const tipo = q.f.find(x => x[0] === 'eq' && x[1] === 'tipo');
      const sel = q.f.find(x => x[0] === 'select');
      if (!sel || !/(^|,)estado(,|$)/.test(String(sel[1]))) return { data: null, error: { message: 'la consulta no pide el estado: ' + JSON.stringify(sel) } };
      const m = /^mes_corresponde\.eq\.(\d{4}-\d{2}-01),and\(mes_corresponde\.is\.null,fecha\.gte\.(\d{4}-\d{2}-01),fecha\.lt\.(\d{4}-\d{2}-01)\)$/.exec(q.or || '');
      if (!tipo || tipo[2] !== 'gasto' || !m || m[1] !== m[2] || !q.rango) return { data: null, error: { message: 'filtro inesperado: ' + JSON.stringify(q) } };
      const filas = (datos.movs || []).filter(x => x.tipo === 'gasto' && (x.mes_corresponde === m[1] || (x.mes_corresponde == null && x.fecha >= m[2] && x.fecha < m[3])))
        .sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : String(a.id) < String(b.id) ? -1 : 1);
      return { data: copia(filas.slice(q.rango[0], q.rango[1] + 1)), error: null };
    }
    return { data: [], error: null };
  }
  function consulta(tabla) {
    const q = { tabla, f: [] };
    const ch = new Proxy({}, { get(_, k) {
      if (k === 'then') return (ok, mal) => Promise.resolve().then(() => responder(q)).then(ok, mal);
      if (k === 'or') return s => { q.or = s; return ch; };
      if (k === 'range') return (a, b) => { q.rango = [a, b]; return ch; };
      return (...a) => { q.f.push([k].concat(a)); return ch; };
    } });
    return ch;
  }
  return {
    from: consulta,
    rpc(nombre, a) {
      let data = [];
      if (nombre === 'estado_mensual_cat') { const v = (((datos.ventas || {})[String(a.p_ini).slice(0, 7)] || {})[a.p_localidad]); data = v ? [{ venta: v.venta, costo: v.costo }] : []; }
      if (nombre === 'facturas_por_tienda') data = Object.entries((datos.facturas || {})[String(a.p_ini).slice(0, 7)] || {}).map(x => ({ codlocalidad: +x[0], facturas: x[1] }));
      return Promise.resolve({ data, error: null });
    },
    storage: { from() { return { upload: async () => ({ error: null }), createSignedUrl: async () => ({ error: { message: 'no' } }) }; } }
  };
}

// Crea una pantalla simulada. op = { hoy, datos, equilibrio (código fuente; por defecto el del repo), captura (true), ls: {} }
function crear(op) {
  op = op || {};
  const reg = { movs: [], avisos: [], errores: [] }, ls = Object.assign({ bc_pe_demora_off: '1' }, op.ls || {}), cont = elemento();
  const ctx = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    localStorage: { getItem: k => Object.prototype.hasOwnProperty.call(ls, k) ? ls[k] : null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
    document: { readyState: 'complete', head: elemento(), body: elemento(), documentElement: elemento(), addEventListener() {}, removeEventListener() {},
      getElementById: id => id === 'pe_contenido' ? cont : null, querySelector: () => null, querySelectorAll: () => [], createElement: () => elemento() },
    matchMedia: () => ({ matches: true }), requestAnimationFrame: fn => setTimeout(fn, 0),
    isAdminUser: () => true, sessionUser: { nombre: 'Prueba' }, toast: (m, t) => reg.avisos.push([m, t || '']), logError: (d, e) => reg.errores.push([d, (e && e.message) || String(e)]),
    supabaseClient: cliente(op.datos || {}, reg)
  };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  // Fecha fija: «hoy» siempre es el mismo día para que el mes en curso no dependa de cuándo se corra la prueba.
  vm.runInContext('(function(){var R=Date,T=' + new Date(op.hoy || '2026-12-14T10:00:00-04:00').getTime() + ';function D(){if(!arguments.length)return new R(T);return new (Function.prototype.bind.apply(R,[null].concat([].slice.call(arguments))))();}D.now=function(){return T;};D.UTC=R.UTC;D.parse=R.parse;D.prototype=R.prototype;Date=D;})();', ctx);
  vm.runInContext(leer('conta-base.js'), ctx, { filename: 'conta-base.js' });
  if (op.captura !== false) vm.runInContext(leer('conta-captura.js'), ctx, { filename: 'conta-captura.js' });
  vm.runInContext(op.equilibrio || leer('conta-equilibrio.js'), ctx, { filename: 'conta-equilibrio.js' });
  const E = ctx.BayolEquilibrio;
  if (!E) throw new Error('BayolEquilibrio no cargó');
  return {
    E, reg, cont, ls, ctx,
    // Abre un mes y espera a que termine de cargar.
    async mes(m) {
      E._estado().sucio = false; E.mes(m);
      for (let i = 0; i < 400 && (E._estado().cargando || E._estado().mes !== m); i++) await espera(5);
      if (E._estado().cargando) throw new Error('la carga de ' + m + ' no terminó');
      return E.calcular();
    },
    // HTML de una pestaña: 'general', 1, 4, 7 o 'comunes'
    html(tab) { E.tab(tab); return cont.innerHTML; },
    resumen(c) { c = c || E.calcular(); const o = { comunes: r2(c.tiendas.reduce((s, x) => s + x.gc, 0)) }; c.tiendas.forEach(x => { o[x.t.cod] = r2(x.gf); o['est' + x.t.cod] = r2(x.est); o['faltan' + x.t.cod] = x.faltan; }); return o; }
  };
}
function r2(n) { return Math.round(n * 100) / 100; }

// ---------------- datos inventados ----------------
const G = (concepto, monto, clave) => clave ? { concepto, monto, clave } : { concepto, monto };
const FILA = (mes, cod, gastos, extra) => Object.assign({ mes: mes + '-01', codlocalidad: cod, gastos, variables: cod ? { garantias_pct: 1 } : {}, reparto: cod ? null : 'iguales', reparto_pct: {}, dias_habiles: null, actualizado_en: '2026-12-01T12:00:00Z' }, extra || {});
const FILAS = {
  '2026-11': [
    FILA('2026-11', 1, [G('Alquiler', 50000), G('Luz (Edenorte)', 9000), G('Nómina de la tienda (sueldos)', 78000, 'nomina'), G('TSS patronal', 12700, 'tss'), G('Comisiones de vendedores', 9000, 'comisiones'), G('Internet y teléfono', 3000), G('Agua', 700)]),
    FILA('2026-11', 4, [G('Alquiler', 30000), G('Luz (Edenorte)', 5200)]),
    FILA('2026-11', 7, [G('Alquiler', 20000), G('Luz (Edenorte)', 4000)]),
    FILA('2026-11', 0, [G('Contadora', 15000), G('Info Plus', 6000), G('Publicidad fija', 8000), G('Seguros', 2500)])
  ],
  '2026-12': [
    FILA('2026-12', 1, [G('Alquiler', 50000), G('Luz (Edenorte)', ''), G('Nómina de la tienda (sueldos)', 80000, 'nomina'), G('TSS patronal', '', 'tss'), G('Comisiones de vendedores', 10000, 'comisiones'), G('Internet y teléfono', 3000)]),
    FILA('2026-12', 4, [G('Alquiler', 30000), G('Luz (Edenorte)', 5000)]),
    FILA('2026-12', 7, [G('Alquiler', 20000)]),
    FILA('2026-12', 0, [G('Contadora', 15000), G('Info Plus', ''), G('Publicidad fija', 8000)])
  ]
};
const VENTAS = { '2026-11': { 1: { venta: 900000, costo: 600000 }, 4: { venta: 500000, costo: 340000 }, 7: { venta: 300000, costo: 200000 } },
  '2026-12': { 1: { venta: 400000, costo: 270000 }, 4: { venta: 210000, costo: 140000 }, 7: { venta: 120000, costo: 80000 } } };
const M = (id, tipo, fecha, monto, sucursal, renglon, mesC, prov) => ({ id, tipo, fecha, monto, sucursal, renglon_equilibrio: renglon, mes_corresponde: mesC || null, categoria: 'Inventada', descripcion: 'Pago inventado ' + id, proveedor_nombre: prov || null, metodo_pago: 'transferencia', estado: 'confirmado', anotado_por: null });
// Igual que M, pero con otro estado ('por_confirmar', o undefined para simular un pago sin estado) y quién lo anotó.
const MP = (estado, por, ...a) => Object.assign(M(...a), { estado, anotado_por: por || null });
const MOVS = [
  M('m01', 'gasto', '2026-12-03', 9500, 'Santiago', 'Luz (Edenorte)', null, 'Edenorte inventada'),          // llena un renglón en blanco
  M('m02', 'gasto', '2026-12-15', 40000, 'Santiago', 'Nómina de la tienda (sueldos)'),                       // dos pagos al mismo renglón:
  M('m03', 'gasto', '2026-12-30', 41000, 'Santiago', 'Nómina de la tienda (sueldos)'),                       //   81,000 manda sobre los 80,000 a mano
  M('m04', 'gasto', '2026-12-05', 7000, 'Santiago', 'Agua', '2026-11-01'),                                   // pagado en diciembre pero es de noviembre: no entra
  M('m05', 'gasto', '2027-01-02', 3100, 'Santiago', 'Internet y teléfono', '2026-12-01'),                    // pagado en enero pero es de diciembre: entra
  M('m06', 'compra', '2026-12-10', 500000, 'Santiago', 'Alquiler'),                                          // mercancía: nunca entra
  M('m07', 'prestamo', '2026-12-10', 90000, 'General', 'Contadora'),                                         // capital de préstamo: nunca entra
  M('m08', 'socio', '2026-12-10', 25000, 'General', 'Contadora'),                                            // socio: nunca entra
  M('m09', 'traspaso', '2026-12-10', 60000, 'General', 'Contadora'),                                         // pase entre cuentas: nunca entra
  M('m10', 'gasto', '2026-12-08', 1200, 'Moca', 'Fumigación'),                                               // renglón que no está en la lista: se suma aparte
  M('m11', 'gasto', '2026-12-09', 800, 'General', null),                                                     // sin renglón: comunes, «Pagos sin renglón»
  M('m12', 'gasto', '2026-12-12', 6200, null, 'Info Plus'),                                                  // sin sucursal: comunes
  M('m13', 'gasto', '2026-12-11', 13100, 'santiago', 'TSS de diciembre'),                                    // otro nombre, misma clave (TSS)
  M('m14', 'gasto', '2026-12-11', 450, 'Almacén inventado', 'Mensajería'),                                   // sucursal que no es tienda: comunes
  M('m15', 'gasto', '2026-11-20', 9999, 'Santiago', 'Alquiler')                                              // de noviembre: no entra en diciembre
];

async function correr() {
  let fallos = 0;
  const c = (n, ok, d) => { console.log((ok ? 'OK   ' : 'FALLO') + ' ' + n + (ok ? '' : '  → ' + JSON.stringify(d))); if (!ok) fallos++; };
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  // 1. Sin pagos en la tabla: diciembre da lo mismo que da hoy (anotado + estimado del mes anterior).
  let p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: [] } });
  let r = p.resumen(await p.mes('2026-12'));
  c('sin pagos: Santiago 143,000 anotado + 22,400 estimado = 165,400', r[1] === 165400 && r.est1 > 22400 - 0.01, r);
  c('sin pagos: Moca 35,000, Navarrete 24,000, comunes 31,500', r[4] === 35000 && r[7] === 24000 && r.comunes === 31500, r);
  c('sin pagos: Santiago tiene 2 renglones sin monto', r.faltan1 === 2, r);
  c('sin pagos: la pantalla no muestra «Pagos registrados»', !/Pagos registrados/.test(p.html(1) + p.html('comunes')), 0);
  c('diciembre pregunta a la tabla una vez por diciembre (noviembre no se lee)', p.reg.movs.length === 1 && /2026-12-01/.test(p.reg.movs[0].or), p.reg.movs.map(x => x.or));

  // 2. Con pagos: la tabla manda en sus renglones y no se cuenta doble con el estimado.
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: MOVS } });
  let cal = await p.mes('2026-12'); r = p.resumen(cal);
  c('Santiago: 50,000 + luz 9,500 + nómina 81,000 + TSS 13,100 + comisiones 10,000 + internet 3,100 + agua estimada 700 = 167,400', r[1] === 167400, r);
  c('Moca: 35,000 + fumigación 1,200 = 36,200', r[4] === 36200, r);
  c('Navarrete sin pagos: 24,000 como antes', r[7] === 24000, r);
  c('Comunes: 15,000 + Info Plus 6,200 + 8,000 + sin renglón 800 + mensajería 450 + seguros estimado 2,500 = 32,950', r.comunes === 32950, r);
  c('Santiago ya no tiene renglones sin monto', r.faltan1 === 0, r);
  let le = copia(p.E._listaEf(1));
  const de = n => le.find(x => x.concepto === n) || {};
  c('nómina: banco 81,000 en 2 pagos, a mano 80,000 queda de referencia', de('Nómina de la tienda (sueldos)').banco === 81000 && de('Nómina de la tienda (sueldos)').n === 2 && de('Nómina de la tienda (sueldos)').mano === 80000, de('Nómina de la tienda (sueldos)'));
  c('«TSS de diciembre» cae en el renglón «TSS patronal» por su clave', de('TSS patronal').banco === 13100, de('TSS patronal'));
  c('internet pagado en enero pero de diciembre: 3,100', de('Internet y teléfono').banco === 3100, de('Internet y teléfono'));
  c('el pago de agua de noviembre y el alquiler de noviembre no entran en diciembre', de('Alquiler').banco == null && !le.some(x => x.concepto === 'Agua'), le.map(x => [x.concepto, x.banco]));
  c('mercancía, préstamo, socio y pase no tocan «Contadora» ni «Alquiler»', copia(p.E._listaEf(0)).find(x => x.concepto === 'Contadora').banco == null, 0);
  c('lo escrito a mano no se pisa: la nómina guardada sigue en 80,000', p.E._estado().filas[1].gastos[2].monto === 80000 && p.E._estado().sucio === false, p.E._estado().filas[1].gastos[2]);
  let h1 = p.html(1), h0 = p.html('comunes'), h4 = p.html(4);
  c('pantalla Santiago: 4 renglones de solo lectura con «Pagos registrados»', (h1.match(/class="pe-banco"/g) || []).length === 4 && /Pagos registrados · 2 pagos · a mano decía/.test(h1), (h1.match(/class="pe-banco/g) || []).length);
  c('pantalla Santiago: alquiler y comisiones siguen editables', /oninput="BayolEquilibrio\._m\(1,0,this\.value\)"/.test(h1) && /oninput="BayolEquilibrio\._m\(1,4,this\.value\)"/.test(h1) && !/_m\(1,2,/.test(h1), 0);
  c('pantalla Moca: «Fumigación» aparte, marcada como fuera de la lista', /pe-banco pe-banco-x/.test(h4) && /Fumigación/.test(h4) && /no está en la lista/.test(h4), 0);
  c('pantalla comunes: «Pagos sin renglón» avisado', /Pagos sin renglón/.test(h0) && /no dicen a qué renglón van/.test(h0), 0);
  c('sin aviso de error de lectura', cal.errMovs === false && !p.reg.errores.length, p.reg.errores);
  if (p.ctx.BayolCaptura) { const s = p.ctx.BayolCaptura.resumen([p.E._estado().filas[1]]); c('captura: los 4 renglones con pagos cuentan como confirmados (4 de 6), sin «sin monto»', s.confirmados === 4 && s.pendientes === 0 && s.total === 6, s); }

  // 3. Noviembre de 2026 queda como se anotó: no pregunta a la tabla aunque tenga pagos de noviembre.
  r = p.resumen(await p.mes('2026-11'));
  c('noviembre: Santiago 162,400 (lo anotado), sin leer la tabla', r[1] === 162400 && p.reg.movs.every(x => !/eq\.2026-11-01/.test(x.or)) && p.E._estado().movs === null, [r, p.reg.movs.map(x => x.or)]);

  // 4. Enero de 2027 (mes futuro): estima con diciembre, y diciembre incluye sus pagos de la tabla.
  r = p.resumen(await p.mes('2027-01'));
  c('enero: sin nada anotado, Santiago se estima con diciembre efectivo = 166,700', r[1] === 166700 && r.est1 > 166700 - 0.01, r);
  c('enero: «Fumigación» de Moca se arrastra (36,200) y «Pagos sin renglón» no (comunes 29,650)', r[4] === 36200 && r.comunes === 29650, r);

  // 5. Si la lectura de pagos falla: se avisa y queda lo anotado a mano, nunca un cero en silencio.
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: MOVS, fallaMovs: true } });
  cal = await p.mes('2026-12'); r = p.resumen(cal);
  c('fallo de lectura: bandera encendida, total como sin pagos (165,400) y error anotado', cal.errMovs === true && r[1] === 165400 && p.reg.errores.some(e => /pagos registrados/.test(e[0])), [r, p.reg.errores]);
  c('fallo de lectura: la pantalla lo dice', /No se pudieron leer los pagos registrados/.test(p.html('general')), 0);

  // 6. Interruptor de apagado: con bc_pe_mov_off='1' no se lee la tabla.
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: MOVS }, ls: { bc_pe_mov_off: '1' } });
  r = p.resumen(await p.mes('2026-12'));
  c('apagado con bc_pe_mov_off: total como antes (165,400) y ninguna consulta a la tabla', r[1] === 165400 && p.reg.movs.length === 0, [r, p.reg.movs.length]);

  // 7. Más de mil pagos en el mes: se leen todos (de mil en mil).
  const muchos = []; for (let i = 0; i < 2350; i++) muchos.push(M('x' + String(i).padStart(5, '0'), 'gasto', '2026-12-' + String(1 + i % 28).padStart(2, '0'), 10, 'Navarrete', 'Alquiler'));
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: muchos } });
  r = p.resumen(await p.mes('2026-12'));
  c('2,350 pagos de 10: alquiler de Navarrete 23,500 (+ luz estimada 4,000) en 3 lecturas', r[7] === 27500 && p.reg.movs.length === 3, [r[7], p.reg.movs.length]);

  // 8. Sin el módulo de captura la pantalla también funciona.
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: MOVS }, captura: false });
  r = p.resumen(await p.mes('2026-12'));
  c('sin captura: mismos totales y renglones de solo lectura', r[1] === 167400 && /class="pe-banco"/.test(p.html(1)), r);

  // 9. Dos renglones del mismo gasto (mismo nombre o misma clave): los pagos registrados no se suman encima de lo anotado a mano.
  const DOBLES = { '2026-11': FILAS['2026-11'], '2026-12': [
    FILA('2026-12', 1, [G('Alquiler', 50000), G('Combustible', 1900, 'combustible'), G('Combustible ', 2400, 'combustible'),
      G('Comisiones primera quincena', 15000, 'comisiones'), G('Comisiones segunda quincena', 17000, 'comisiones'), G('TSS patronal', 12000, 'tss'), G('Pago TSS (banco)', 12500, 'tss')]),
    FILA('2026-12', 4, [G('Alquiler', 30000)]), FILA('2026-12', 7, [G('Alquiler', 20000)]), FILA('2026-12', 0, [G('Contadora', 15000)]) ] };
  const MD = [
    M('d1', 'gasto', '2026-12-04', 2000, 'Santiago', 'Combustible'), M('d2', 'gasto', '2026-12-18', 2500, 'Santiago', 'combustible'),  // mismo nombre que 2 renglones
    M('d3', 'gasto', '2026-12-30', 17400, 'Santiago', 'Comisiones segunda quincena'),                                                  // nombre exacto: solo ese renglón
    M('d4', 'gasto', '2026-12-10', 12600, 'Santiago', 'TSS de diciembre')                                                              // otra forma de decirlo: cubre la clave TSS
  ];
  p = crear({ datos: { filas: DOBLES, ventas: VENTAS, movs: MD } });
  cal = await p.mes('2026-12'); r = p.resumen(cal); le = copia(p.E._listaEf(1));
  c('dobles: combustible 4,500 de la tabla en el primero; el segundo queda cubierto en 0 con su monto a mano de referencia',
    le[1].banco === 4500 && le[1].n === 2 && le[2].banco === 0 && le[2].mano === 2400 && !!le[2].cub, [le[1], le[2]]);
  c('dobles: pago con el nombre exacto de la segunda quincena no toca la primera (15,000 a mano sigue contando)',
    le[3].banco == null && le[3].ef === 15000 && le[4].banco === 17400, [le[3], le[4]]);
  c('dobles: «TSS de diciembre» cubre los dos renglones de TSS (12,600 y 0)', le[5].banco === 12600 && le[6].banco === 0 && le[6].mano === 12500, [le[5], le[6]]);
  const esperado = 50000 + 4500 + 15000 + 17400 + 12600;
  // De noviembre se estiman los que diciembre no trae: luz 9,000 + nómina 78,000 + internet 3,000 + agua 700 = 90,700.
  c('dobles: total de Santiago = 99,500 + 90,700 estimado de noviembre = 190,200, sin sumar dos veces', esperado === 99500 && r[1] === 190200, r);
  c('dobles: la pantalla dice «Ya está contado» en los renglones cubiertos y lo guardado a mano no cambia',
    (p.html(1).match(/Ya está contado en los pagos registrados/g) || []).length === 2 && p.E._estado().filas[1].gastos[2].monto === 2400 && p.E._estado().sucio === false, 0);

  // 10. Solo suma lo confirmado: lo que está «por confirmar» (o sin estado) se ve aparte y no entra al total.
  const MPEND = [
    MP('por_confirmar', 'Muse', 'p1', 'gasto', '2026-12-03', 9500, 'Santiago', 'Luz (Edenorte)', null, 'Edenorte inventada'),   // renglón en blanco: sigue estimado (9,000)
    MP('por_confirmar', 'Muse', 'p2', 'gasto', '2026-12-15', 85000, 'Santiago', 'Nómina de la tienda (sueldos)'),               // renglón con monto a mano: sigue lo de a mano (80,000)
    M('p3', 'gasto', '2026-12-10', 3100, 'Santiago', 'Internet y teléfono'),                                                    // confirmado: 3,100
    MP('por_confirmar', 'Muse', 'p4', 'gasto', '2026-12-20', 900, 'Santiago', 'Internet y teléfono'),                           //   más uno por confirmar al mismo renglón: no suma
    MP(undefined, null, 'p5', 'gasto', '2026-12-08', 1200, 'Moca', 'Fumigación'),                                               // sin estado: cuenta como por confirmar, no crea renglón aparte
    MP('otro', null, 'p6', 'gasto', '2026-12-09', 800, 'General', null),                                                        // estado desconocido: tampoco suma
    MP('por_confirmar', 'Muse', 'p7', 'compra', '2026-12-10', 500000, 'Santiago', 'Alquiler')                                   // mercancía: ni suma ni sale en por confirmar
  ];
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: MPEND } });
  cal = await p.mes('2026-12'); r = p.resumen(cal); le = copia(p.E._listaEf(1));
  const dp = n => le.find(x => x.concepto === n) || {};
  c('por confirmar: Santiago = 165,400 de siempre + 100 del internet confirmado = 165,500; lo por confirmar no suma', r[1] === 165500, r);
  c('por confirmar: luz sigue sin pago (se estima), nómina sigue con los 80,000 a mano', dp('Luz (Edenorte)').banco == null && dp('Nómina de la tienda (sueldos)').banco == null && dp('Nómina de la tienda (sueldos)').ef === 80000, [dp('Luz (Edenorte)'), dp('Nómina de la tienda (sueldos)')]);
  c('por confirmar: internet toma solo el pago confirmado (3,100 en 1 pago)', dp('Internet y teléfono').banco === 3100 && dp('Internet y teléfono').n === 1, dp('Internet y teléfono'));
  c('por confirmar: Moca 35,000 y comunes 31,500 como sin pagos; no aparece renglón aparte', r[4] === 35000 && r.comunes === 31500 && !copia(p.E._listaEf(4)).some(x => !x.g) && !copia(p.E._listaEf(0)).some(x => !x.g), r);
  const pd1 = copia(p.E._pend(1)), pd4 = copia(p.E._pend(4)), pd0 = copia(p.E._pend(0));
  c('por confirmar: Santiago 3 pagos por 95,400; Moca 1 por 1,200 (sin estado); comunes 1 por 800 (estado desconocido); la mercancía no sale', pd1 && pd1.n === 3 && pd1.monto === 95400 && pd4 && pd4.n === 1 && pd4.monto === 1200 && pd0 && pd0.n === 1 && pd0.monto === 800 && p.E._pend(7) === null, [pd1, pd4, pd0]);
  h1 = p.html(1);
  c('por confirmar: la pantalla de Santiago lo dice, con quién lo anotó y que no suma', /Por confirmar · 3 pagos/.test(h1) && /anotó Muse/.test(h1) && /No suman todavía/.test(h1) && /Por confirmar · 1 pago /.test(p.html(4)), 0);
  c('por confirmar: nada escrito a mano cambia y no queda nada por guardar', p.E._estado().filas[1].gastos[2].monto === 80000 && p.E._estado().sucio === false, 0);
  // Los mismos pagos, ya confirmados: ahora sí entran, y el aviso desaparece.
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: MPEND.map(m => Object.assign({}, m, { estado: 'confirmado' })) } });
  r = p.resumen(await p.mes('2026-12'));
  // 50,000 + luz 9,500 + nómina 85,000 + TSS estimada 12,700 + comisiones 10,000 + internet 4,000 + agua estimada 700 = 171,900
  c('ya confirmados: Santiago 171,900, Moca 36,200, y ningún «Por confirmar» en pantalla', r[1] === 171900 && r[4] === 36200 && p.E._pend(1) === null && !/Por confirmar/.test(p.html(1) + p.html(4) + p.html('comunes')), r);
  // 2 (repaso): con todo confirmado no hay aviso de «Por confirmar».
  p = crear({ datos: { filas: FILAS, ventas: VENTAS, movs: MOVS } });
  await p.mes('2026-12');
  c('todo confirmado (datos del escenario 2): sin aviso de «Por confirmar»', !/Por confirmar/.test(p.html(1) + p.html(4) + p.html(7) + p.html('comunes')), 0);

  console.log(fallos ? '\n' + fallos + ' FALLO(S)' : '\nTodo bien');
  return fallos;
}

module.exports = { crear, FILAS, VENTAS, MOVS };
if (require.main === module) correr().then(f => process.exit(f ? 1 : 0), e => { console.error(e); process.exit(1); });
