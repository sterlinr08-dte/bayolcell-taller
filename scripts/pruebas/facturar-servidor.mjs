// Prueba del servidor de «Facturar» con Info Plus simulado (node --experimental-strip-types). No sale a internet.
import { register } from 'node:module';
const FAKE = 'data:text/javascript,' + encodeURIComponent('export const createClient=(...a)=>globalThis.__sb(...a);');
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s.startsWith('jsr:')?{url:${JSON.stringify(FAKE)},shortCircuit:true}:n(s,c)}`));
let mal = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const env = { INFOPLUS_BASE: 'x', INFOPLUS_CLAVE: 'k', INFOPLUS_MOVIL_USUARIO: 'a@b', INFOPLUS_MOVIL_CLAVE: 'c', SUPABASE_URL: 'http://sb', SUPABASE_ANON_KEY: 'a', SUPABASE_SERVICE_ROLE_KEY: 's' };
let servir = null; globalThis.Deno = { env: { get: (k) => env[k] }, serve: (f) => { servir = f; } };
const W = { permiso: true, precio: false, filas: {}, consulta: 'bien', imei: '', serie: [], posts: 0, inserts: 0, rutas: [] };
const L = (a, p, c = 1) => ({ codarticulo: a, precio: p, cantidad: c, codunidad: 1, descripcion: 'ART ' + a });
const PRE = { 1001: [L(10, 300)], 1002: [L(10, 300)], 1003: [L(20, 15000)], 1004: [L(30, 500)], 1005: [L(20, 9000)], 1006: [L(40, 700), L(41, 0)] };
const filaP = (c, o, f, loc = 7) => ({ CodigoPedido: String(c), CodigoLocalidad: loc, CantidadOrden: o, CantidadFacturada: f, Costo: 5 });
const CONS = { Prefactura: [filaP(1001, 1, 1), filaP(1002, 1, 0), filaP(1003, 1, 0), filaP(1004, 2, 1), filaP(1005, 1, 0), filaP(1006, 1, 0), filaP(1006, 1, 0), filaP(2001, 1, 0, 1)],
  factura: [['CO1', 7, 20, 14500, '833'], ['CO1', 7, 99, 0, '833'], ['CO2', 1, 40, 700, '833'], ['CN3', 7, 40, 700, '833'], ['CO4', 7, 10, 300, '1192'], ['CO5', 7, 10, 100, '833']].map(([f, t, a, p, e]) => ({ FacturaID: f, codlocalidad: t, ProductoID: a, PrecioVenta: p, CantidadProducto: 1, codempleado: e, FechaFactura: '2026-12-22T00:00:00' })) };
// Lo que Info Plus contesta de verdad (caja_facturas.respuesta, 24-dic-2026): nunca dice el número. La factura se lee aparte.
const REAL = { bien: { Data: null, Status: 200, Message: 'Se ha creado correctamente' }, coma: { Data: null, Status: 400, Message: 'syntax error at or near "," ' }, punto: { Data: null, Status: 400, Message: 'invalid input syntax for type point: "" ' } };
const guardarFactura = (cod, x = {}) => { const f = W.mandado; (W.enInfo = W.enInfo || {})[cod] = { ...f, codfactura: cod, ncf: 'R02' + cod.slice(2), codempleado: null, codempleado3: null, codprefactura: null, ...x }; };
const RESP = () => { const q = W.contesta || 'bien'; if (q === 'corta') throw new Error('red'); if (q === 'bien' || q === 'huerfana') { W.enInfo = {}; if (!W.perdida) guardarFactura(W.numero || 'CO9', W.cambiada); } else W.enInfo = {}; return new Response(JSON.stringify(REAL[q === 'huerfana' ? 'coma' : q] || q), { status: 200 }); };
globalThis.fetch = async (u, o = {}) => {
  u = String(u); W.rutas.push(u); const J = (b, s = 200) => new Response(JSON.stringify(b), { status: s });
  let m; if (u.endsWith('/Login')) return J({ Data: [{ jwt: 't' }] });
  if ((o.method || 'GET') !== 'GET') { W.posts++; W.mandado = JSON.parse(o.body); return RESP(o); }
  if ((m = /\/Factura\?codfactura=(CO\d+)&obtenerfactura=true$/.exec(u))) { if (W.factura === 'cae') throw new Error('red'); if (W.factura === 'texto') return J({ Status: 400, Data: null, Message: 'x' }); const x = (W.enInfo || {})[m[1]]; if (W.factura === 'vacia') return J({ Status: 400, Data: [], Message: 'timeout' }); return J(x ? { Status: 200, Data: [x] } : { Status: 400, Message: 'Factura no válida', Data: [] }); }
  if ((m = /PreFactura\?buscaruno=true&codprefactura=(\d+)/.exec(u))) { const l = PRE[m[1]]; return J({ Data: l ? [{ codprefactura: m[1], codempleado: W.vend === undefined ? '833' : W.vend, codlocalidad: '7', codcliente: m[1] === '1006' ? '55' : '1', nombre: 'ANA P', telefono: '809', fecha: '2026-12-22', hora: '14:12:23', codnivelprecio: 1, total: l.reduce((s, x) => s + x.precio * x.cantidad, 0), ...(W.cab || {}), detallesPreFactura: l }] : [] }); }
  if (u.includes('Arqueo?codarqueo')) return J({ Data: [{ codarqueo: 'AN120', fecha: '2026-12-23', codlocalidad: 7, codempleado: '833', transferencia: 1500, total: 1500, fcon: 1500, detallearqueo2: [] }] });
  if (u.includes('Empleado?')) return J({ Data: [{ codempleado: '833', nombre: 'JOSE PRUEBA' }] });
  if ((m = /listaarticulos\?.*codarticulo=(\d+)&codalmacen=7$/.exec(u))) { W.leeHay = (W.leeHay || 0) + 1; const x = (W.hay || {})[m[1]]; if (x === 'cae') throw new Error('red'); if (x === 'texto') return J({ status: 200, message: 'Input string was not in a correct format.', data: null }); return J({ data: x === 'no' ? [] : [{ codigo: m[1], cantidad: x ?? 99 }] }); }
  if (u.includes('ListaArticulos')) return J({ data: /codarticulo=20\b/.test(u) && /codalmacen=7/.test(u) ? W.serie.map((s) => ({ serie: s, localidad: 'NAVARRETE' })) : [] });
  if (u.includes('cuentabanco')) return J({ data: [{ Cuenta: '1234567890', Banco: 'BANCO BHD', Moneda: 'DOP' }, ...(W.bancos ? [{ Cuenta: '5554444', Banco: 'BANCO POPULAR', Moneda: 'DOP' }] : [])] });
  if ((m = /apicliente.*\/api\/(Prefactura|factura)\?/.exec(u))) { if (W.larga && W.larga.test(u)) throw new Error('red'); if (W.consulta === 'cae') throw new Error('red'); if (W.consulta === 'texto') return J({ status: 200, message: 'Input string was not in a correct format.', data: null }); return J({ status: 200, data: CONS[m[1]] }); }
  throw new Error('ruta no simulada ' + u);
};
globalThis.__sb = () => ({
  rpc: async (f, a) => ({ data: f === 'app_actor_tiene_permiso' ? (a.p_permiso === 'ventas_facturar_precio' ? W.precio : W.permiso) : f === 'app_actor_identity' ? [W.yo || { actor_type: 'tecnico', actor_ref_id: 't1' }] : f === 'app_is_admin' ? (W.yo || {}).actor_type === 'usuario' : false, error: null }),
  from: (t) => { const q = { data: t === 'infoplus_articulos' ? [10, 20, 30, 40, 41].map((c) => ({ codigo: String(c), descripcion: 'A' + c, costo: 5, niveles_min: c === 10 ? { 1: 250, 2: 200 } : null, niveles: { 1: c * 10, 2: c * 8 } })) : t === 'caja_factura_pagos' && W.pagosDia ? W.pagosDia : t === 'recepcion_prefacturas' ? (W.items ? [{ imei: W.imei, items: W.items }] : W.imei ? [{ imei: W.imei }] : []) : [], count: 0, error: null }; const p = new Proxy(q, { get: (o, k) => k === 'then' ? (r) => r(q) : k in o ? o[k] : k === 'maybeSingle' && t === 'tecnicos' ? () => { q.data = { nombre: 'YOSMEIRY PRUEBA', infoplus_codempleado: W.cod === undefined ? '1192' : W.cod, sucursal_id: W.suc === null ? null : 's' }; return p; } : k === 'maybeSingle' && t === 'sucursales' ? () => { q.data = W.sucFalla ? null : { codigo: W.suc || 'NAV' }; return p; } : k === 'maybeSingle' && t === 'caja_cuadres' ? () => { q.data = W.filas.caja_cuadres || null; return p; } : k === 'update' ? (v) => { (W.cambia = W.cambia || []).push([t, v]); return p; } : k === 'insert' ? (v) => { W.inserts++; W.filas[t] = v; if (t === 'caja_facturas') q.data = { id: 'f1' }; if (t === W.fallaEn) q.error = { code: 'x' }; return p; } : () => p }); return p; },
});
const D = '../../supabase/functions/';
const { estadoPorCantidad, revisarPrefactura } = await import(D + '_shared/prefactura-estado.ts');
const { armarFactura } = await import(D + '_shared/factura-armar.ts');
const pago = (m) => [{ forma: 'efectivo', monto: m }];
const hayErr = (x, re) => !x.listo && x.vista.errores.some((e) => re.test(e));
const arma = async (c, pagos, x = {}, opc = { fresca: true }) => armarFactura({ codprefactura: String(c), pagos, imeis: [], ...x }, 't', { cajero: { tipo: 'tecnico', id: 't1', cod: '1192', nombre: 'YOSMEIRY PRUEBA', loc: '7' }, ...opc });
let r;
r = await arma(1001, pago(300)); ok('facturada: no deja seguir', !r.listo && r.vista.revision.estado === 'facturada' && r.vista.errores.length === 1, r.vista);
r = await arma(1001, pago(300), { confirmar_revision: true }); ok('facturada: confirmar no la salta', !r.listo);
r = await arma(1004, pago(500), { confirmar_revision: true }); ok('en parte: no deja seguir', !r.listo && r.vista.revision.estado === 'parcial', r.vista);
r = await arma(1002, pago(300)); ok('pendiente: lista (otra venta del artículo, de otro vendedor o a otro precio, no alarma)', r.listo && r.vista.revision.estado === 'libre', r.vista);
{ // Cruce prefactura → factura (24-dic-2026). 1007 = caso 122418; 1008 = caso 122404, dueña de la CO7.
  const G = structuredClone(CONS), fila = (c, f, p) => ({ ...filaP(c, 1, f), PrecioVenta: p }), venta = (id, l, e = '833', d = '2026-12-22') => l.map(([a, p]) => ({ FacturaID: id, codlocalidad: 7, ProductoID: a, PrecioVenta: p, CantidadProducto: 1, codempleado: e, FechaFactura: d + 'T00:00:00' }));
  const tres = [[41, 500], [30, 450], [40, 2000]]; PRE[1007] = [L(30, 400)]; PRE[1008] = tres.map(([a, p]) => L(a, p)); PRE[1009] = PRE[1008];
  CONS.Prefactura.push(fila(1007, 0, 400), ...tres.map(([, p]) => fila(1008, 1, p))); CONS.factura.push(...venta('CO7', tres));
  const v = async (n, c, est, fac, x) => { const q = await arma(c, pago(PRE[c].reduce((s, y) => s + y.precio, 0)), x); ok(n, q.vista.revision.estado === est && q.vista.revision.factura === fac, q.vista.revision); return q; };
  await v('cruce: la parecida ya es de otra prefactura, no avisa', 1007, 'libre', undefined);
  await v('cruce: facturada dice su número', 1008, 'facturada', 'CO7');
  CONS.factura.push(...venta('CO8', tres)); await v('cruce: dos facturas iguales y una sola prefactura, sigue avisando', 1007, 'parecida', 'CO7'); await v('cruce: con dos iguales no dice número', 1008, 'facturada', undefined);
  CONS.Prefactura.push(...tres.map(([, p]) => fila(1009, 1, p))); await v('cruce: dos y dos, no avisa', 1007, 'libre', undefined);
  PRE[1009] = [L(41, 500), L(30, 450), L(20, 2000)]; await v('cruce: mismos precios y otro artículo no cuenta', 1007, 'parecida', 'CO7');
  delete PRE[1009]; await v('cruce: sin el detalle, sigue avisando', 1007, 'parecida', 'CO7');
  CONS.factura = G.factura.concat(venta('CO7', tres, '1192')); await v('cruce: factura de otro vendedor no es suya', 1008, 'facturada', undefined);
  CONS.factura = G.factura.concat(venta('CO7', tres, '833', '2026-12-20')); await v('cruce: factura con fecha atrasada también se encuentra', 1008, 'facturada', 'CO7');
  CONS.factura = G.factura.concat(venta('CO7', tres)); W.larga = /factura\?.*fechainicial=2026-12-09/;
  await v('cruce: falla la lectura larga, la facturada sigue bloqueada', 1008, 'facturada', undefined); await v('cruce: falla la lectura larga, la parecida sigue avisando', 1007, 'parecida', 'CO7'); W.larga = null;
  CONS.factura = G.factura; CONS.Prefactura = G.Prefactura; ok('cruce: solo lecturas', W.posts === 0 && W.rutas.some((u) => /Prefactura\?.*fechainicial=2026-12-19/.test(u)) && W.rutas.some((u) => /factura\?.*fechainicial=2026-12-09/.test(u)), W.rutas.filter((u) => /apicliente/.test(u)).slice(0, 2));
}
W.serie = ['350000000000001'];
r = await arma(1003, pago(15000), { imeis: ['350000000000001'] }); ok('caso 122311 (otro precio): avisa con la factura', !r.listo && r.vista.revision.estado === 'parecida' && r.vista.revision.factura === 'CO1' && r.vista.revision.confirmar, r.vista);
r = await arma(1003, pago(15000), { imeis: ['350000000000001'], confirmar_revision: true }); ok('parecida confirmada: sigue', r.listo, r.vista);
r = await arma(1006, pago(700)); ok('otra tienda y nota de crédito no cuentan como parecida; regalo en 0 pasa', r.listo && r.vista.lineas[1].precio === 0, r.vista);
for (const f of ['cae', 'texto']) { W.consulta = f; r = await arma(1002, pago(300)); ok(`Info Plus falla (${f}): sin comprobar, no lista`, !r.listo && r.vista.revision.estado === 'sin_comprobar' && r.vista.revision.confirmar, r.vista); }
W.consulta = 'bien';
ok('respuesta sin los campos: no se adivina', estadoPorCantidad([{ CodigoPedido: '5' }], '5') === 'no_aparece');
ok('fecha rara: sin comprobar', (await revisarPrefactura({ cod: '1', loc: '7', fecha: '', vendedor: '', lineas: [] }, '2026-12-23', async () => [])).estado === 'sin_comprobar');
r = await arma(1002, []); ok('sin forma de pago: falta, sin error rojo', !r.listo && r.vista.falta_pago && !r.vista.errores.length, r.vista);
r = await arma(1002, undefined); ok('pantalla publicada hoy (sin lista de pagos): sigue igual, efectivo', r.listo && r.vista.pagos[0].forma === 'efectivo', r.vista);
r = await arma(1002, pago(200)); ok('pago incompleto: no lista', !r.listo);
r = await arma(1002, [{ forma: 'efectivo', monto: 300, precio: 1 }], { total: 1, lineas: [{ codarticulo: 10, precio: 1 }] }); ok('precio alterado en la petición: se ignora', r.factura.total === 300 && r.factura.detallesFactura[0].precio === 300);
W.imei = '350000000000001';
r = await arma(1005, pago(9000), { imeis: null, confirmar_revision: true }); ok('IMEI guardado: viene puesto', r.listo && r.vista.imeis[0] === W.imei, r.vista);
r = await arma(1005, pago(9000), { imeis: [], confirmar_revision: true }); ok('IMEI quitado por la cajera: no vuelve solo', r.vista.imeis.length === 0 && !r.listo);
W.imei = '359999999999999'; r = await arma(1005, pago(9000), { imeis: null }); ok('IMEI guardado que ya no está: avisa y pide otro', r.vista.avisos.length === 1 && r.vista.faltan_imeis.length === 1, r.vista);
W.rutas = []; await arma(1002, pago(300), {}, {}); await arma(1002, pago(300), {}, {}); ok('vista previa: la revisión se reutiliza', W.rutas.filter((u) => /api\/Prefactura\?/.test(u) && u.includes('apicliente')).length <= 1);
ok('la vista no lleva costos', !/costo/i.test(JSON.stringify(r.vista)));
const pedir = async (body = {}, h = { Authorization: 'Bearer x' }) => { const q = await servir(new Request('http://f', { method: 'POST', headers: h, body: JSON.stringify(body) })); return [q.status, await q.json()]; };
await import(D + 'infoplus-prefacturas-pendientes/index.ts'); W.serie = [];
const RealDate = Date; globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : ['2026-12-23T16:00:00Z'])); } static now() { return RealDate.parse('2026-12-23T16:00:00Z'); } };
let [s, j] = await pedir(); const n = (j.prefacturas || []).map((x) => x.codprefactura);
ok('lista: solo sin facturar, de Navarrete, nuevas primero', s === 200 && n.join() === '1006,1005,1003,1002' && j.prefacturas.filter((x) => x.revisar).length === 1, j);
ok('lista: marca la 122311 para revisar', j.prefacturas.find((x) => x.codprefactura === '1003').revisar === 'CO1');
ok('lista: sin costos, teléfono ni código de cliente', !/costo|809|codcliente|"55"/i.test(JSON.stringify(j)), j);
W.larga = /factura\?.*fechainicial=2026-11-25/; W.rutas = []; [s, j] = await pedir(); ok('lista: si falla la lectura del cruce, carga igual y sigue avisando', s === 200 && j.prefacturas.length === 4 && j.prefacturas.find((x) => x.codprefactura === '1003').revisar === 'CO1' && W.rutas.some((u) => W.larga.test(u)), j); W.larga = null;
W.permiso = false; [s] = await pedir(); ok('lista: sin permiso 403', s === 403); [s] = await pedir({}, {}); ok('lista: sin sesión 401', s === 401); W.permiso = true;
W.consulta = 'texto'; [s, j] = await pedir(); ok('lista: si Info Plus falla dice error, no «vacía»', s === 502 && !j.ok); W.consulta = 'bien';
await import(D + 'infoplus-factura-enviar/index.ts'); const enviar = servir, pedirA = async (f, body) => { const q = await f(new Request('http://f', { method: 'POST', headers: { Authorization: 'Bearer x' }, body: JSON.stringify(body) })); return [q.status, await q.json()]; }; W.posts = 0; W.inserts = 0; W.rutas = [];
[s, j] = await pedir({ codprefactura: '1002', pagos: pago(300) }); ok('envío apagado: 423, sin registro y sin tocar Info Plus', s === 423 && j.apagado && !W.posts && !W.inserts && !W.rutas.length, j);
// Interruptor de pruebas: solo la cuenta del dueño
const DUENO = { actor_type: 'usuario', actor_ref_id: '8ccbe4c8-e699-4cab-80a0-0d1634862d80' }, cero = () => !W.posts && !W.inserts && !W.rutas.length;
W.yo = DUENO; [s, j] = await pedir({ codprefactura: '1002', pagos: pago(300) }); ok('dueño sin el interruptor de pruebas: 423 y nada escrito', s === 423 && cero(), j);
env.INFOPLUS_FACTURA_PRUEBA_DUENO = 'encendido';
for (const [q, yo] of [['cajera', null], ['otro administrador', { actor_type: 'usuario', actor_ref_id: 'otro' }], ['empleado con el mismo id', { ...DUENO, actor_type: 'tecnico' }], ['sin identidad', {}]]) { W.yo = yo; [s, j] = await pedir({ codprefactura: '1002', pagos: pago(300) }); ok('pruebas encendido, ' + q + ': 423 y nada escrito', s === 423 && j.apagado && cero(), [s, j]); }
W.yo = DUENO; [s, j] = await pedir({ codprefactura: '1002', pagos: pago(300) }); ok('pruebas encendido, dueño: envía una sola vez', s === 200 && j.enviado && W.posts === 1, [s, j]);
await import(D + 'infoplus-factura-preparar/index.ts'); const preparar = servir; [s, j] = await pedirA(preparar, { codprefactura: '1002', pagos: pago(300) }); ok('la vista del dueño dice que es prueba real', j.envio === 'prueba', j);
W.yo = null; [s, j] = await pedirA(preparar, { codprefactura: '1002', pagos: pago(300) }); ok('la vista de la cajera sigue apagada', j.envio === '', j);
delete env.INFOPLUS_FACTURA_PRUEBA_DUENO; servir = enviar; W.posts = 0; W.inserts = 0; W.rutas = [];
env.INFOPLUS_FACTURA_ENVIO = 'encendido'; [s, j] = await pedir({ codprefactura: '1001', pagos: pago(300), confirmar_revision: true }); ok('simulado encendido: una facturada no se envía', s === 422 && !W.posts && !W.inserts, j);

// Banco: transferencia o depósito, cuenta, referencia y confirmación
const bco = (x) => [{ forma: 'transferencia', tipo: 'deposito', monto: 300, cuenta: '7890', referencia: 'AB1234', confirmado: true, ...x }];
r = await arma(1002, bco({})); ok('depósito completo: va con la forma 6 y dice «Depósito»', r.listo && r.factura.formasPago.find((x) => x.monto).codformadepago === 6 && /Depósito BHD/.test(r.factura.comentario) && r.pagosVista[0].tipo === 'deposito', r.vista);
r = await arma(1002, bco({ confirmado: false })); ok('sin confirmar en el banco: no lista', !r.listo && r.vista.falta.join() === 'confirmar', r.vista);
r = await arma(1002, bco({ cuenta: '', referencia: '', confirmado: false })); ok('dice lo que falta, sin errores rojos', !r.listo && r.vista.falta.join() === 'banco,referencia,confirmar' && !r.vista.errores.length, r.vista);
r = await arma(1002, bco({ cuenta: '0000' })); ok('cuenta que no es de Info Plus: no pasa', !r.listo && r.vista.falta.includes('banco'));
// Cambios de precio, nivel y artículos
const P = { fresca: true, precio: true }, C = (x) => ({ cambios: x });
r = await arma(1002, pago(300), C({ precios: [{ i: 0, codarticulo: 10, precio: 1 }] })); ok('sin permiso: petición alterada rechazada entera', r.falla && r.status === 403, r);
r = await arma(1002, pago(300), { ...C({ extra: [{ codarticulo: 41, precio: 0 }] }), precio: true, admin: true }); ok('sin permiso: decir «admin» en la petición no sirve', r.falla && r.status === 403);
r = await arma(1002, pago(260), C({ precios: [{ i: 0, codarticulo: 10, precio: 260 }] }), P); ok('con permiso: precio y total nuevos', r.listo && r.total === 260 && r.factura.detallesFactura[0].precio === 260 && r.cambios[0].antes === 300 && r.cambios[0].despues === 260, r.vista);
r = await arma(1002, pago(300), C({ precios: [{ i: 0, codarticulo: 10, precio: 260 }] }), P); ok('el pago viejo ya no cuadra: no lista', !r.listo);
r = await arma(1002, pago(100), C({ precios: [{ i: 0, codarticulo: 10, precio: 100 }] }), P); ok('bajo el mínimo: con permiso no pasa', !r.listo && /no puede bajar/.test(r.vista.errores[0]), r.vista);
r = await arma(1002, pago(100), C({ precios: [{ i: 0, codarticulo: 10, precio: 100 }] }), { fresca: true, admin: true }); ok('bajo el mínimo: administrador sí, con aviso', r.listo && r.vista.avisos.length === 1, r.vista);
r = await arma(1002, pago(210), C({ nivel: 2, precios: [{ i: 0, codarticulo: 10, precio: 210 }] }), P); ok('nivel nuevo usa el mínimo de ese nivel', r.listo && r.factura.codnivelprecio === 2 && r.cambios.length === 2, r.vista);
r = await arma(1002, pago(300), C({ extra: [{ codarticulo: 41, precio: 0, cantidad: 1 }] }), { precio: true, admin: true, fresca: true }); ok('regalo en 0, administrador: entra y no cambia el total', r.listo && r.total === 300 && r.factura.detallesFactura.length === 2 && r.vista.lineas[1].extra, r.vista);
r = await arma(1002, pago(300), C({ extra: [{ codarticulo: 41, precio: 0, cantidad: 1 }] }), P); ok('regalo en 0 sin ser administrador: no pasa', hayErr(r, /Solo un administrador puede regalar/) && !r.listo, r.vista);
r = await arma(1002, pago(300), C({ extra: [{ codarticulo: 41, precio: 0.004, cantidad: 1 }] }), P); ok('ni con menos de un centavo', hayErr(r, /Solo un administrador puede regalar/) && !r.listo, r.vista);
for (const [n, cab, cobra, bien] of [['pesos y por ciento', { total: 270, descuento: 10, descuentototal: 30 }, 270, true], ['solo pesos', { total: 270, descuentototal: 30 }, 270, true], ['solo por ciento', { total: 270, descuento: 10 }, 270, true],
  ['un tercio, con redondeo', { total: 200, descuento: 33.3333, descuentototal: 100 }, 200, true], ['total sin rebajar', { total: 300, descuento: 10, descuentototal: 30 }, 300, false], ['rebajado dos veces', { total: 240, descuento: 10, descuentototal: 30 }, 240, false],
  ['por ciento y pesos distintos', { total: 270, descuento: 50, descuentototal: 30 }, 270, false], ['pesos puestos como por ciento', { total: 0, descuento: 500 }, 300, false], ['sin descuento y no cuadra', { total: 270 }, 270, false], ['descuento negativo', { total: 330, descuentototal: -30 }, 330, false]]) {
  W.cab = cab; r = await arma(1002, pago(cobra)); ok('descuento, ' + n + ': ' + (bien ? 'pasa' : 'se frena'), r.listo === bien && (!bien || (r.total === cobra && r.vista.resumen.descuento === 300 - cobra && r.vista.resumen.subtotal === 300 && r.factura.detallesFactura[0].precio === 300 && r.factura.total === cobra)), r.vista); }
W.cab = { total: 270, descuento: 10, descuentototal: 30 }; r = await arma(1002, pago(270), C({ precios: [{ i: 0, codarticulo: 10, precio: 290 }] }), P); ok('con descuento no se cambia el precio aquí', hayErr(r, /Tiene descuento/), r.vista); W.cab = null;
r = await arma(1006, pago(600), C({ precios: [{ i: 0, codarticulo: 40, precio: 600 }] }), P); ok('sin mínimo guardado: no baja', !r.listo && /Solo puede subir/.test(r.vista.errores[0]), r.vista);
r = await arma(1006, pago(800), C({ precios: [{ i: 0, codarticulo: 40, precio: 800 }] }), P); ok('sin mínimo guardado: sí sube', r.listo, r.vista);
r = await arma(1002, pago(400), C({ extra: [{ codarticulo: 41, precio: 100 }] }), P); ok('agregado sin mínimo: no baja del precio de su nivel', !r.listo, r.vista);
r = await arma(1002, pago(710), C({ extra: [{ codarticulo: 41, precio: 410 }] }), P); ok('agregado al precio de su nivel: entra', r.listo, r.vista);
W.serie = ['350000000000001']; r = await arma(1002, pago(9300), C({ extra: [{ codarticulo: 20, precio: 9000 }] }), P); ok('equipo agregado: pide su IMEI', !r.listo && r.vista.faltan_imeis.length === 1, r.vista); W.serie = [];
for (const [n, c] of [['0', { precios: [{ i: 0, codarticulo: 10, precio: 0 }] }], ['negativo', { precios: [{ i: 0, codarticulo: 10, precio: -5 }] }], ['otra línea', { precios: [{ i: 0, codarticulo: 99, precio: 300 }] }], ['artículo inventado', { extra: [{ codarticulo: 777, precio: 5 }] }], ['cantidad 1.5', { extra: [{ codarticulo: 41, precio: 5, cantidad: 1.5 }] }], ['nivel 9', { nivel: 9 }]]) { r = await arma(1002, pago(300), C(c), P); ok('valor malo no pasa: ' + n, !r.listo && r.vista.errores.length > 0, r.vista); }
W.precio = false; W.posts = 0; [s, j] = await pedir({ codprefactura: '1002', pagos: pago(260), imeis: [], ...C({ precios: [{ i: 0, codarticulo: 10, precio: 260 }] }) }); ok('envío: sin permiso no cambia el precio', s === 403 && !W.posts, j);
W.precio = true; W.fallaEn = 'caja_factura_cambios'; [s, j] = await pedir({ codprefactura: '1002', pagos: pago(260), imeis: [], ...C({ precios: [{ i: 0, codarticulo: 10, precio: 260 }] }) }); ok('envío: si no se anota el cambio, no se envía', s === 500 && !W.posts, j); W.fallaEn = '';
[s, j] = await pedir({ codprefactura: '1002', pagos: pago(260), imeis: [], ...C({ precios: [{ i: 0, codarticulo: 10, precio: 260 }] }) }); const an = W.filas.caja_factura_cambios; ok('envío simulado: queda anotado antes, después y quién', s === 200 && W.posts === 1 && an[0].antes === 300 && an[0].despues === 260 && an[0].actor_tipo === 'tecnico' && an[0].actor_nombre === 'YOSMEIRY PRUEBA', [s, j, an]);
[s, j] = await pedir({ codprefactura: '1002', pagos: bco({}), imeis: [] }); const pb = W.filas.caja_factura_pagos[0]; ok('envío simulado: guarda tipo, cuenta, referencia y confirmado', s === 200 && pb.tipo === 'deposito' && pb.cuenta_ult4 === '7890' && pb.referencia === 'AB1234' && pb.confirmado === true, pb);
// Cuadre: cuánto entró a cada banco, por transferencia o depósito
await import(D + 'infoplus-arqueo/index.ts'); const pg = (m, tipo, ref, f) => ({ cuenta_ult4: '7890', monto: m, tipo, referencia: ref, caja_facturas: { codfactura: f, codprefactura: '1' } });
W.pagosDia = [pg(1000, 'transferencia', 'T1', 'CO1'), pg(300, 'deposito', 'D1', 'CO2'), pg(200, null, 'V', 'CO3')];
[s, j] = await pedir({ accion: 'ver', codarqueo: 'AN120' }); const db = (j.taller_banco_detalle || {})['7890']; ok('cuadre: separa transferencia y depósito por banco', s === 200 && j.taller_por_banco['7890'] === 1500 && db.transferencias === 1200 && db.depositos === 300 && db.pagos.length === 3 && db.pagos[1].referencia === 'D1', j);
W.fallaEn = ''; W.filas = {}; [s, j] = await pedir({ accion: 'cerrar', codarqueo: 'AN120', reparto: [{ cuenta: '7890', monto: 1400 }] }); ok('cuadre: si el reparto no suma igual, no cierra', s === 422 && !W.filas.caja_cuadres, j);
[s, j] = await pedir({ accion: 'cerrar', codarqueo: 'AN120', reparto: [{ cuenta: '7890', monto: 1500 }] }); ok('cuadre cerrado: guarda el detalle del banco', W.filas.caja_cuadres && W.filas.caja_cuadres.banco_reparto[0].taller.depositos === 300, [s, j]);
// Existencia (dueño, 23-dic-2026: «1-B»): sin existencia no se factura
Object.assign(PRE, { 1010: [L(10, 300, 2)], 1011: [L(10, 300), L(10, 0)], 1012: [L(1121, 500), L(1161, 100), L(1187, 100), L(1186, 25)], 1013: [L(40, 700), L(41, 0)], 1014: [L(20, 9000, 2)] });
Object.keys(PRE).filter((c) => c > 1009).forEach((c) => PRE[c].forEach((l) => CONS.Prefactura.push(filaP(c, l.cantidad, 0))));
W.imei = ''; W.serie = []; 
W.hay = { 10: 0 }; r = await arma(1002, pago(300)); ok('existencia 0: no deja facturar y marca la línea', hayErr(r, /Sin existencia en Navarrete/) && r.vista.lineas[0].corto.hay === 0, r.vista);
r = await arma(1002, pago(300), { confirmar_revision: true }, { fresca: true, admin: true, precio: true }); ok('existencia 0: el administrador tampoco la salta', hayErr(r, /Sin existencia/), r.vista);
W.hay = { 10: -2 }; r = await arma(1002, pago(300)); ok('existencia negativa: igual que 0', hayErr(r, /Sin existencia/) && r.vista.lineas[0].corto.hay === 0, r.vista);
W.hay = { 10: 'no' }; r = await arma(1002, pago(300)); ok('sin dato de existencia: pide confirmar, sin error', !r.listo && !r.vista.errores.length && r.vista.falta.join() === 'existencia' && r.vista.sin_dato.length === 1 && r.vista.sin_dato[0].cantidad === 1 && !r.vista.sin_dato[0].confirmado && !r.vista.lineas[0].corto, r.vista);
r = await arma(1002, pago(300), { en_mano: ['10'] }); ok('en la mano: deja facturar', r.listo && r.vista.sin_dato[0].confirmado, r.vista);
r = await arma(1002, pago(300), { en_mano: ['99'] }); ok('confirmar otro artículo no vale', !r.listo && r.vista.falta.includes('existencia'), r.vista);
await arma(1002, pago(300), {}, {}); r = await arma(1002, pago(300), {}, {}); ok('sin dato: se mantiene en la vista previa', !r.listo && r.vista.falta.includes('existencia'), r.vista);
W.posts = 0; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('sin confirmar no se envía', s === 422 && !W.posts && j.falta.includes('existencia'), j);
W.hay = { 10: 0 }; r = await arma(1002, pago(300), { en_mano: ['10'] }); ok('un 0 no se confirma: sigue frenado', hayErr(r, /Sin existencia/) && !r.vista.sin_dato.length, r.vista);
W.hay = { 10: 'cae' }; r = await arma(1002, pago(300), { en_mano: ['10'] }); ok('si Info Plus no contesta tampoco se confirma', hayErr(r, /No se pudo comprobar la existencia/), r.vista); W.hay = {};
W.bancos = true; const pb1 = { forma: 'transferencia', tipo: 'transferencia', monto: 100, cuenta: '7890', referencia: 'AAAA1', confirmado: true }, pb2 = { ...pb1, monto: 200, referencia: 'BBBB2' };
r = await arma(1002, [pb1, { ...pb2, cuenta: '4444' }]); ok('dos bancos: se frena', hayErr(r, /Un solo banco por factura/), r.vista);
r = await arma(1002, [pb1, pb2]); ok('dos pagos al mismo banco: una sola línea sumada', r.listo && r.factura.monto === 300 && r.factura.autorizacion === 'AAAA1 / BBBB2' && r.factura.banco2 === null && r.factura.monto2 === 0 && r.factura.formasPago.reduce((a, x) => a + x.monto, 0) === 300 && r.pagosVista.length === 2, r.factura); W.bancos = false;
W.hay = { 10: 1 }; r = await arma(1010, pago(600)); ok('pide 2 y hay 1: no deja', hayErr(r, /Pide 2 y hay 1/), r.vista);
r = await arma(1011, pago(300)); ok('vendido más regalo del mismo artículo: suma los dos', hayErr(r, /Pide 2 y hay 1/), r.vista);
W.hay = { 10: 2 }; r = await arma(1010, pago(600)); ok('justo lo que hay: pasa', r.listo && !r.vista.lineas[0].corto, r.vista);
for (const f of ['cae', 'texto']) { W.hay = { 10: f }; r = await arma(1002, pago(300)); ok(`existencia sin leer (${f}): no dice 0, pide intentar de nuevo`, hayErr(r, /No se pudo comprobar la existencia/) && !r.vista.errores.some((e) => /Sin existencia/.test(e)), r.vista); }
W.hay = { 1121: 0, 1161: 0, 1187: 0, 1186: 0 }; W.leeHay = 0; r = await arma(1012, pago(725)); ok('servicio, envío, activación y recarga: no se revisan', r.listo && !W.leeHay, r.vista);
W.hay = { 41: 0 }; r = await arma(1013, pago(700)); ok('regalo sin existencia: tampoco sale', hayErr(r, /Sin existencia/), r.vista);
W.hay = { 40: 0 }; r = await arma(1002, pago(700), { cambios: { nivel: null, precios: [], extra: [{ codarticulo: 40, precio: 400, cantidad: 1 }] } }, { fresca: true, admin: true, precio: true }); ok('artículo agregado sin existencia: no deja', hayErr(r, /Sin existencia/), r.vista);
W.hay = {}; W.leeHay = 0; await arma(1002, pago(300), {}, {}); await arma(1002, pago(300), {}, {}); const c1 = W.leeHay; await arma(1002, pago(300)); ok('vista previa reutiliza 60 s; el envío lee de nuevo', c1 <= 1 && W.leeHay === c1 + 1, [c1, W.leeHay]);
W.serie = ['350000000000001', '350000000000002', '350000000000003']; W.items = [{ cod: '20', imeis: W.serie.slice() }]; W.hay = { 20: 0 };
r = await arma(1014, pago(18000), { imeis: null, confirmar_revision: true }); ok('IMEI de las líneas: pone los 2 que pide y no sobra', r.listo && r.vista.imeis.length === 2, r.vista);
ok('equipo con IMEI: vale la serie, no la cantidad', r.listo && !r.vista.lineas[0].corto); W.items = null; W.serie = [];
W.hay = { 10: 0 }; W.posts = 0; W.cambia = []; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('envío simulado encendido: sin existencia no se envía', s === 422 && !W.posts, j);
W.hay = {}; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('facturada: la prefactura del taller queda «facturada»', s === 200 && W.posts === 1 && W.cambia.some(([t, v]) => t === 'recepcion_prefacturas' && v.estado === 'facturada' && Object.keys(v).length === 1), [s, j, W.cambia]);
ok('la factura sale a nombre de quien cobra y conserva el vendedor', W.mandado.codempleado3 === '1192' && W.mandado.codempleado2 === '833' && W.mandado.codempleado === '833', W.mandado);
{ const real = ['promocion', 'excencionitbi', 'boletos', 'direccion', 'telefono', 'rnc', 'cedula', 'fechafirmadigital', 'codigoseguridad', 'urlecf', 'codseguro', 'afiliado', 'aprobacion', 'doctor', 'receta', 'notasaplicadas', 'codempleado', 'codempleado2', 'codempleado3'], det = ['inicio', 'mes', 'despachado', 'devuelto', 'analogoi', 'analogof', 'caracteristicas', 'descripcionunidad', 'referencia'];
  ok('manda llenos los campos que trae una factura real', W.mandado.promocion === '0' && W.mandado.coordenadas === '0,0' && real.every((k) => W.mandado[k] != null) && W.mandado.detallesFactura.every((l) => det.every((k) => l[k] != null)), W.mandado); }
await pedirA(enviar, { codprefactura: '1002', pagos: pago(300), cajero: { cod: '833' }, codempleado3: '833' }); ok('no se puede poner otro cajero desde la pantalla', W.mandado.codempleado3 === '1192', W.mandado);
W.yo = { actor_type: 'usuario', actor_ref_id: '8ccbe4c8-e699-4cab-80a0-0d1634862d80' }; await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('si cobra el dueño, sale con su código 6', W.mandado.codempleado3 === '6', W.mandado);
W.yo = { actor_type: 'usuario', actor_ref_id: 'otro' }; W.posts = 0; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('otra cuenta sin código: no se envía', s === 422 && !W.posts, j);
W.yo = null; W.cod = null; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('empleado sin código: no se envía y lo dice', s === 422 && !W.posts && /código de Info Plus/.test(j.errores.join()), j); W.cod = undefined;
{ const t = (await import('node:fs')).readFileSync(new URL('../../supabase/functions/infoplus-factura-enviar/index.ts', import.meta.url), 'utf8'), d = [...t.matchAll(/dudosa: true, error: "([^"]+)"/g)].map((m) => m[1]); ok('las dudosas dicen no facturar otra vez y revisar en Info Plus', d.length === 2 && d.every((x) => /No la facture otra vez/.test(x) && /Revísela en Info Plus/.test(x)), d); }
W.yo = null; for (const v of ['', null, '0']) { W.vend = v; W.posts = 0; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('prefactura sin vendedor: no se envía (' + v + ')', s === 422 && !W.posts && /no tiene vendedor/.test(j.errores.join()), j); } W.vend = undefined;
W.suc = 'MOC'; W.posts = 0; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('cajera de Moca no cobra en Navarrete', s === 422 && !W.posts && /otra caja/.test(j.errores.join()), j); W.suc = 'NAV'; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('cajera de Navarrete sí cobra en su caja', s === 200 && W.posts === 1, j); for (const f of ['sin', 'falla']) { W.suc = f === 'sin' ? null : undefined; W.sucFalla = f === 'falla'; W.posts = 0; [s, j] = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); ok('sucursal ' + f + ': no cobra y no culpa al código', s === 422 && !W.posts && /no tiene sucursal/.test(j.errores.join()) && !/código/.test(j.errores.join()), j); } W.suc = undefined; W.sucFalla = false;
[s, j] = await pedirA(preparar, { codprefactura: '1002', pagos: pago(300) }); ok('la vista previa dice quién cobra, sin su código', j.cajero === 'YOSMEIRY PRUEBA' && !/1192/.test(JSON.stringify(j)), j);
// Respuesta de Info Plus: número solo y rechazo comprobado (24-dic-2026)
{ W.yo = null; W.vend = undefined; const manda = async () => { W.posts = 0; W.cambia = []; const q = await pedirA(enviar, { codprefactura: '1002', pagos: pago(300) }); const e = W.cambia.filter(([t]) => t === 'caja_facturas').map(([, v]) => v); return [...q, e, W.cambia.some(([t, v]) => t === 'recepcion_prefacturas' && v.estado === 'facturada')]; };
  let e, pf; const bien = () => s === 200 && j.enviado && j.codfactura === 'CO9' && j.ncf === 'R029';
  [s, j, e, pf] = await manda(); ok('creada sin número (respuesta real): lo busca y trae el NCF', bien() && pf && W.posts === 1, [s, j]);
  ok('primero anota que se creó y después el número', e.length === 2 && e[0].estado === 'dudosa' && /^Creada/.test(e[0].error) && e[1].estado === 'enviada' && e[1].codfactura === 'CO9' && e[1].error === null, e);
  ok('guarda la hora y el comentario enviados', W.filas.caja_facturas.ticket.envio.hora === W.mandado.hora && W.filas.caja_facturas.ticket.envio.comentario === W.mandado.comentario);
  const otra = { FacturaID: 'CO8', codlocalidad: 7, ProductoID: 10, PrecioVenta: 300, CantidadProducto: 1, codempleado: '1192', FechaFactura: W.mandado.fecha + 'T00:00:00' }, G = CONS.factura; CONS.factura = G.concat(otra);
  [s, j] = await manda(); ok('otra venta igual del mismo día (sin leerse): no se confunde', bien(), j);
  const dobla = (x) => { Object.defineProperty(W, 'enInfo', { configurable: true, get() { return this._e; }, set(v) { this._e = v; if (v && !Object.keys(v).length) v.CO8 = x(); } }); };
  dobla(() => ({ ...W.mandado, codfactura: 'CO8', ncf: 'R02X', hora: '08:00:01' })); [s, j] = await manda(); ok('dos ventas iguales, otra hora: elige la suya', bien(), j);
  dobla(() => ({ ...W.mandado, codfactura: 'CO8', ncf: 'R02X' })); [s, j, e, pf] = await manda(); ok('dos idénticas en todo: no adivina', !j.ok && j.creada && j.dudosa && e.at(-1).estado === 'dudosa' && pf, [j, e]);
  Object.defineProperty(W, 'enInfo', { configurable: true, writable: true, enumerable: true, value: {} }); CONS.factura = G;
  for (const [n, k, v] of [['no aparece', 'perdida', true], ['no se puede leer', 'factura', 'cae'], ['responde un error', 'factura', 'texto'], ['trae otro total', 'cambiada', { total: 299 }], ['trae otra tienda', 'cambiada', { codlocalidad: 1 }], ['trae otro comentario', 'cambiada', { comentario: 'otro' }]]) { W[k] = v; [s, j, e, pf] = await manda(); ok('creada pero ' + n + ': dice creada, manda a Hechas y queda bloqueada', !j.ok && j.creada && j.dudosa && /^Factura creada/.test(j.error) && e.length === 1 && e[0].estado === 'dudosa' && pf && W.posts === 1, [j, e]); W[k] = undefined; }
  for (const c of ['coma', 'punto']) { W.contesta = c; [s, j, e, pf] = await manda(); ok('rechazo real (' + c + ') y nada creado: rechazada, se puede repetir', s === 422 && !j.dudosa && /no la aceptó/.test(j.error) && !/syntax/.test(j.error) && e.length === 1 && e[0].estado === 'rechazada' && !pf, [s, j, e]); }
  W.contesta = 'huerfana'; [s, j, e] = await manda(); ok('error, pero la factura quedó: en duda', s === 502 && j.dudosa && !j.creada && e.at(-1).estado === 'dudosa', [s, j, e]);
  W.contesta = 'coma'; for (const q of ['vacia', 'texto']) { W.factura = q; [s, j, e] = await manda(); ok('error y la lectura responde otra falla (' + q + '): en duda', s === 502 && j.dudosa && e.at(-1).estado === 'dudosa', [s, j, e]); } W.factura = 'cae'; [s, j, e] = await manda(); ok('error y no se pudo comprobar: en duda', s === 502 && j.dudosa && e.at(-1).estado === 'dudosa', [s, j, e]); W.factura = undefined;
  W.contesta = { Data: null, Status: 500, Message: 'x' }; [s, j, e] = await manda(); ok('respuesta rara: en duda', s === 502 && j.dudosa && e.at(-1).estado === 'dudosa', j);
  W.contesta = { algo: 1 }; [s, j, e] = await manda(); ok('sin Status: en duda', s === 502 && j.dudosa, j);
  W.contesta = 'corta'; [s, j, e] = await manda(); ok('Info Plus no contesta: en duda', s === 504 && j.dudosa && e.at(-1).estado === 'dudosa', j); W.contesta = undefined; }
console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
