// Pantalla Factura (24-dic-2026): lista completa, regla de precio por persona, venta directa y anular. Info Plus y base simulados.
// node --experimental-strip-types --no-warnings scripts/pruebas/factura-carro.mjs
import { register } from 'node:module';
const FAKE = 'data:text/javascript,' + encodeURIComponent('export const createClient=(...a)=>globalThis.__sb(...a);');
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s.startsWith('jsr:')?{url:${JSON.stringify(FAKE)},shortCircuit:true}:n(s,c)}`));
let mal = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const env = { INFOPLUS_CLAVE: 'k', INFOPLUS_MOVIL_USUARIO: 'a@b', INFOPLUS_MOVIL_CLAVE: 'c', SUPABASE_URL: 'http://sb', SUPABASE_ANON_KEY: 'a', SUPABASE_SERVICE_ROLE_KEY: 's', INFOPLUS_FACTURA_ENVIO: 'encendido' };
let servir; globalThis.Deno = { env: { get: (k) => env[k] }, serve: (f) => { servir = f; } };
const W = { admin: false, precio: false, suc: 'NAV', posts: 0, resp: 200, enInfo: {}, clientes: 'bien' }, T = {}, TOCA = [];
const ACTIVO = ['enviando', 'enviada', 'dudosa'];
const tabla = (t) => { const f = []; let modo = 'leer', val, uno = false; const filas = () => (T[t] = T[t] || []);
  const q = { select: () => q, order: () => q, limit: () => q, gte: () => q, not: () => q, eq: (c, v) => (f.push((r) => c.includes('.') || String(r[c]) === String(v)), q), neq: (c, v) => (f.push((r) => String(r[c]) !== String(v)), q), in: (c, v) => (f.push((r) => c.includes('.') || v.map(String).includes(String(r[c]))), q),
    insert: (v) => { modo = 'insert'; val = v; return q; }, update: (v) => { modo = 'update'; val = v; return q; }, maybeSingle: () => { uno = true; return q; }, single: () => { uno = true; return q; },
    then: (res) => { let d, error = null; if (modo === 'insert') { const l = [].concat(val); if (t === 'caja_facturas' && filas().some((r) => r.codprefactura === l[0].codprefactura && ACTIVO.includes(r.estado))) error = { code: '23505' }; else { d = l.map((v, i) => ({ id: 'n' + (filas().length + i + 1), ...v })); filas().push(...d); } } else { d = filas().filter((r) => f.every((g) => g(r))); if (modo === 'update') { TOCA.push([t, val]); d.forEach((r) => Object.assign(r, val)); } }
      return Promise.resolve({ data: uno ? (d || [])[0] ?? null : d, count: 0, error }).then(res); } }; return q; };
globalThis.__sb = () => ({ from: tabla, rpc: async (f, a) => ({ error: null, data: f === 'app_is_admin' ? W.admin : f === 'app_actor_tiene_permiso' ? (a.p_permiso === 'ventas_facturar_precio' ? W.precio : a.p_permiso === 'ventas_facturar_descuento' ? !!W.desc : true) : W.nadie ? [] : [W.admin ? { actor_type: 'usuario', actor_ref_id: '8ccbe4c8-e699-4cab-80a0-0d1634862d80' } : { actor_type: 'tecnico', actor_ref_id: 't1' }] }) });
T.tecnicos = [{ id: 't1', nombre: 'YOSMEIRY PRUEBA', infoplus_codempleado: '1192', sucursal_id: 's' }]; T.sucursales = [{ id: 's', get codigo() { return W.suc; } }];
T.infoplus_articulos = [['10', 300, 250], ['40', 700], ['1121', 0], ['1161', 100]].map(([codigo, p, m]) => ({ codigo, descripcion: codigo === '1121' ? 'SERVICIO TECNICO' : 'ART ' + codigo, costo: 5, niveles: p ? { 1: p, 2: p - 100 } : {}, niveles_min: m ? { 1: m } : null }));
T.config_taller = [{ id: 1, prefactura_desc_max_pct: 10 }]; T.recepcion_prefacturas = [{ codprefactura: '', estado: 'x' }, { codprefactura: '2001', estado: 'x' }];
const PRE = { 2001: { l: [['10', 300, 1], ['40', 700, 2], ['1121', 500, 1]] }, 2002: { l: [['10', 300, 1]], desc: 10 }, 2003: { l: [['10', 300, 1]], pct: 5 }, 2004: { l: [['10', 300, 1], ['40', 0, 1]] },
  2006: { l: [['10', 450, 1], ['10', 350, 1]] }, 2007: { l: [['10', 450, 2]] }, 2008: { l: [['40', 900, 1], ['40', 0, 1]] }, 2009: { l: [['10', 250, 1]] } };
globalThis.fetch = async (u, o = {}) => { u = String(u); const J = (b) => new Response(JSON.stringify(b)); let m;
  if (u.endsWith('/Login')) return J({ Data: [{ jwt: 't' }] });
  if ((o.method || 'GET') !== 'GET') { W.posts++; W.mandado = JSON.parse(o.body); if (W.resp === 'corta') throw new Error('red'); if (W.resp !== 200) return J({ Data: null, Status: 400, Message: 'x' }); if (!W.oculta) W.enInfo.CO9 = { ...W.mandado, codfactura: 'CO9', ncf: 'R029' }; return J({ Data: null, Status: 200, Message: 'Se ha creado correctamente' }); }
  if ((m = /\/Factura\?codfactura=(\w+)/.exec(u))) { if (W.lee === 'cae') throw new Error('red'); const x = W.enInfo[m[1]]; return J(x ? { Status: 200, Data: [x] } : { Status: 400, Message: W.lee === 'raro' ? 'otra cosa' : 'Factura no válida', Data: [] }); }
  if ((m = /PreFactura\?buscaruno=true&codprefactura=(\d+)/.exec(u))) { const p = PRE[m[1]]; return J({ Data: p ? [{ codprefactura: m[1], codempleado: '833', codlocalidad: '7', codcliente: '1', nombre: 'CONTADO', codnivelprecio: 1, fecha: '2026-12-24', descuento: p.desc || 0, total: p.l.reduce((s, x) => s + x[1] * x[2], 0) * (1 - (p.desc || 0) / 100), detallesPreFactura: p.l.map(([a, pr, c]) => ({ codarticulo: a, precio: pr, cantidad: c, codunidad: 1, descripcion: 'ART ' + a, porcentaje: p.pct || 0 })) }] : [] }); }
  if ((m = /\/Cliente\?filtro=(\d+)&ultimoCreado=$/.exec(u))) { if (W.nivel === 'cae') throw new Error('red'); return J({ Status: 200, Data: W.nivel === 'nada' ? [] : [{ codcliente: '9' + m[1], codnivelprecio: 1 }, { codcliente: m[1], codnivelprecio: W.nivel ?? 2 }] }); }
  if (/\/api\/cliente\?/.test(u)) { if (W.clientes === 'cae') throw new Error('red'); return J({ status: 200, data: [{ codcliente: '55', nombre: 'TIENDA PRUEBA', telefono: '809-555-0101', cedula: '001-0000000-1' }] }); }
  if (u.includes('Empleado?')) return J({ Data: [{ codempleado: '1192', nombre: 'YOSMEIRY PRUEBA' }, { codempleado: '833', nombre: 'JOSE PRUEBA' }, { codempleado: '6', nombre: 'ESTERLIN' }] });
  if (u.includes('cuentabanco')) return J({ data: [{ Cuenta: '1234567890', Banco: 'BHD', Moneda: 'DOP' }] });
  if ((m = /listaarticulos\?.*codarticulo=(\d+)/.exec(u))) return J({ data: [{ codigo: m[1], cantidad: 50 }] }); if (/ListaArticulos/.test(u)) return J({ data: [] });
  if ((m = /apicliente.*\/api\/(Prefactura|factura)\?/.exec(u))) return J({ status: 200, data: m[1] === 'factura' ? [{ FacturaID: 'CO8', codlocalidad: 7, FechaFactura: '2026-12-24', ProductoID: 99, PrecioVenta: 1, CantidadProducto: 1 }] : [2001, 2002, 2003, 2004, 2006, 2007, 2008, 2009].flatMap((c) => PRE[c].l.map(() => ({ CodigoPedido: String(c), CodigoLocalidad: 7, CantidadOrden: 1, CantidadFacturada: 0 }))) });
  throw new Error('ruta ' + u); };
const D = '../../supabase/functions/', carga = async (f) => { await import(D + f + '/index.ts'); const s = servir; return async (b) => { const r = await s(new Request('http://f', { method: 'POST', headers: { Authorization: 'Bearer x' }, body: JSON.stringify(b) })); return [r.status, await r.json()]; }; };
const ver = await carga('infoplus-factura-preparar'), enviar = await carga('infoplus-factura-enviar'), hechas = await carga('infoplus-facturas-taller');
const L = (i, a, p, c = 1, x = {}) => ({ i, codarticulo: a, precio: p, cantidad: c, ...x }), N = (a, p, c = 1, x) => L(null, a, p, c, x), ef = (m) => [{ forma: 'efectivo', monto: m }], BASE = [L(0, '10', 300), L(1, '40', 700, 2), L(2, '1121', 500)];
const pre = (lineas, m, x = {}) => ver({ codprefactura: '2001', pagos: ef(m), imeis: [], carro: { lineas, ...x } }), err = (j, re) => !j.listo && (j.errores || []).some((e) => re.test(e));
let s, j; const con = (l, k, v) => l.map((x, i) => i === k ? { ...x, ...v } : x);
// ---- Regla de precio con prefactura jalada ----
[s, j] = await pre(BASE, 2200); ok('igual a la prefactura: lista, sin cambios', j.listo && j.cambios === 0 && j.regla === 'subir' && j.resumen.total === 2200, j);
[s, j] = await pre(con(BASE, 0, { precio: 350 }), 2250); ok('solo subir: sube', j.listo && j.cambios === 1, j);
[s, j] = await pre(con(BASE, 0, { precio: 299.99 }), 2199.99); ok('solo subir: no baja ni un centavo', err(j, /no puede bajar de RD\$ 300\.00/), j);
[s, j] = await pre(con(BASE, 2, { precio: 400 }), 2100); ok('solo subir: tampoco baja un servicio que ya venía', err(j, /no puede bajar de RD\$ 500/), j);
[s, j] = await pre(BASE, 2200, { nivel: 2 }); ok('solo subir: no cambia el nivel', err(j, /nivel/), j);
[s, j] = await pre(con(BASE, 1, { cantidad: 1 }), 1500); ok('cambiar la cantidad sí', j.listo && j.resumen.total === 1500, j);
[s, j] = await pre(BASE.slice(0, 2), 1700); ok('quitar un artículo sí', j.listo && j.lineas.length === 2 && j.cambios === 1, j);
[s, j] = await pre([...BASE, N('40', 650)], 2850); ok('agregado por debajo de la lista: no', err(j, /no puede bajar de RD\$ 700/), j);
[s, j] = await pre([...BASE, N('40', 700)], 2900); ok('agregado al precio de lista: sí', j.listo && j.lineas[3].extra, j);
[s, j] = await pre([...BASE, N('1121', 150, 1, { descripcion: 'Cambio de <b>pin</b>' })], 2350); ok('servicio nuevo: precio y nombre libres, sin etiquetas', j.listo && j.lineas[3].descripcion === 'Cambio de b pin /b', j.lineas);
[s, j] = await pre([...BASE, N('10', 0)], 2200); ok('regalo: solo administrador', err(j, /regalar/), j);
[s, j] = await ver({ codprefactura: '2004', pagos: ef(300), imeis: [], carro: { lineas: [L(0, '10', 300), L(1, '40', 0)] } }); ok('regalo que ya venía: pasa', j.listo, j);
[s, j] = await ver({ codprefactura: '2004', pagos: ef(300), imeis: [], carro: { lineas: [L(0, '10', 300), L(1, '40', 0, 3)] } }); ok('regalo que ya venía: no crece', err(j, /regalar/), j);
for (const [n, l] of [['línea repetida', [BASE[0], BASE[0]]], ['código cambiado', [L(0, '40', 700)]], ['línea que no existe', [L(9, '10', 300)]], ['código inventado', [N('777', 5)]], ['cantidad 0', [L(0, '10', 300, 0)]], ['cantidad 1.5', [N('10', 300, 1.5)]], ['precio negativo', [L(0, '10', -5)]], ['precio texto', [L(0, '10', 'abc')]], ['vacía', []]]) { [s, j] = await pre(l, 300); ok('petición alterada, ' + n + ': no', s === 200 && !j.listo && j.errores.length, j); }
[s, j] = await ver({ codprefactura: '2001', pagos: ef(2100), imeis: [], regla: 'libre', admin: true, carro: { regla: 'libre', lineas: con(BASE, 0, { precio: 200 }) } }); ok('decir «libre» en la petición no sirve', err(j, /no puede bajar/) && j.regla === 'subir', j);
// ---- Quitar y volver a agregar no baja el precio que traía (24-dic-2026). La lista del 10 es 300; la prefactura lo trae más caro. ----
const pp = (c, l, m) => ver({ codprefactura: String(c), pagos: ef(m), imeis: [], carro: { lineas: l } });
[s, j] = await pp(2007, [N('10', 300, 2)], 600); ok('quitado y agregado al precio de lista: no', err(j, /no puede bajar de RD\$ 450\.00/), j);
[s, j] = await pp(2007, [N('10', 450, 2)], 900); ok('quitado y agregado al precio que traía: sí', j.listo, j);
[s, j] = await pp(2007, [L(0, '10', 450, 1), N('10', 300)], 750); ok('bajar la cantidad y agregar otro más barato: no', err(j, /450\.00/), j);
[s, j] = await pp(2007, [L(0, '10', 450, 2), N('10', 300)], 1200); ok('completo más uno nuevo a precio de lista: sí', j.listo, j);
[s, j] = await pp(2007, [L(0, '10', 450, 1)], 450); ok('llevar menos: sí', j.listo, j);
[s, j] = await pp(2006, [L(1, '10', 350)], 350); ok('dos precios: quitar el caro y dejar el barato: sí', j.listo, j);
[s, j] = await pp(2006, [L(0, '10', 450)], 450); ok('dos precios: quitar el barato: sí', j.listo, j);
[s, j] = await pp(2006, [L(1, '10', 350, 2)], 700); ok('dos precios: quitar el caro y subir la cantidad del barato: no', err(j, /450\.00/), j);
[s, j] = await pp(2006, [L(1, '10', 350), N('10', 300)], 650); ok('dos precios: quitar el caro y agregarlo a la lista: no', err(j, /450\.00/), j);
[s, j] = await pp(2006, [L(0, '10', 450), N('10', 300)], 750); ok('dos precios: quitar el barato y agregarlo a la lista: no', err(j, /350\.00/), j);
[s, j] = await pp(2006, [L(1, '10', 350), N('10', 450)], 800); ok('dos precios: agregarlo a su precio: sí', j.listo, j);
[s, j] = await pp(2006, [L(0, '10', 450, 2), L(1, '10', 350)], 1250); ok('dos precios: más cantidad del caro: sí', j.listo, j);
[s, j] = await pp(2006, [N('10', 300)], 300); ok('dos precios: quitar los dos y agregar uno más barato: no', err(j, /350\.00/), j);
[s, j] = await pp(2008, [N('40', 700)], 700); ok('quitar también el regalo no abre la puerta', err(j, /900\.00/), j);
[s, j] = await pp(2009, [L(0, '10', 250), N('10', 300)], 550); ok('venía por debajo de la lista: se respeta', j.listo, j);
[s, j] = await pre([BASE[0], BASE[1], N('1121', 200)], 1900); ok('un servicio quitado y agregado tampoco baja', err(j, /500\.00/), j);
W.precio = true; [s, j] = await pp(2007, [N('10', 260, 2)], 520); ok('con permiso y mínimo guardado: baja hasta el mínimo', j.listo, j);
[s, j] = await pp(2008, [N('40', 700), L(1, '40', 0)], 700); ok('con permiso y sin mínimo: tampoco baja', err(j, /900\.00/), j); W.precio = false;
W.admin = true; [s, j] = await pp(2007, [N('10', 300, 2)], 600); ok('administrador: puede', j.listo, j); W.admin = false;
{ const np0 = W.posts; [s, j] = await enviar({ codprefactura: '2007', pagos: ef(600), imeis: [], recibido: 600, carro: { lineas: [N('10', 300, 2)] } }); ok('al enviar decide el servidor: no sale', s === 422 && W.posts === np0, j); }
W.precio = true;
[s, j] = await pre(con(BASE, 0, { precio: 250 }), 2150); ok('con permiso: baja hasta el mínimo', j.listo && j.regla === 'minimo', j);
[s, j] = await pre(con(BASE, 0, { precio: 249 }), 2149); ok('con permiso: del mínimo no pasa', err(j, /250\.00/), j);
[s, j] = await pre(con(BASE, 1, { precio: 699 }), 2198); ok('con permiso y sin mínimo guardado: solo sube', err(j, /700\.00/), j);
[s, j] = await pre(con(con(BASE, 0, { precio: 200 }), 1, { precio: 600 }), 1900, { nivel: 2 }); ok('con permiso: al pasar a por mayor valen los precios de ese nivel', j.listo && j.resumen.nivel === 2, j);
W.precio = false; W.admin = true;
[s, j] = await pre(con(BASE, 0, { precio: 100 }), 2000); ok('administrador: baja, con aviso', j.listo && j.avisos.length === 1 && j.regla === 'libre', j);
[s, j] = await pre([...BASE, N('10', 0)], 2200); ok('administrador: regala', j.listo, j);
[s, j] = await pre([L(0, '10', 0)], 0); ok('total en cero: ni el administrador', err(j, /total/), j); W.admin = false;
[s, j] = await ver({ codprefactura: '2002', pagos: ef(270), imeis: [], carro: { lineas: [L(0, '10', 300)] } }); ok('con descuento y sin tocar: cobra el neto', j.listo && j.resumen.total === 270, j);
[s, j] = await ver({ codprefactura: '2002', pagos: ef(350), imeis: [], carro: { lineas: [L(0, '10', 350)] } }); ok('con descuento y cambiada: se frena', err(j, /Tiene descuento/), j);
[s, j] = await ver({ codprefactura: '2003', pagos: ef(350), imeis: [], carro: { lineas: [L(0, '10', 350)] } }); ok('con descuento por línea y cambiada: se frena', err(j, /Tiene descuento/), j);
// ---- Venta directa ----
const K = 'abcdef0123456789abcd', dir = (lineas, m, x = {}, c = {}) => ({ directa: { clave: K, codcliente: '1', ...x }, pagos: ef(m), imeis: [], carro: { lineas, ...c } });
{ const a40 = T.infoplus_articulos.find((a) => a.codigo === '40'); a40.referencia = '256GB'; [s, j] = await ver(dir([N('40', 700)], 700)); ok('directa: a Info Plus va el nombre con su detalle', j.lineas[0].descripcion === 'ART 40 · 256GB', j.lineas);
  const a11 = T.infoplus_articulos.find((a) => a.codigo === '1161'); a11.referencia = 'MOTOR'; [s, j] = await ver(dir([N('10', 300), N('1161', 150)], 450)); ok('delivery: sin el detalle interno', j.lineas[1].descripcion === 'ART 1161', j.lineas); delete a40.referencia; delete a11.referencia; }
[s, j] = await ver(dir([N('10', 300), N('1161', 150)], 450, { nombre: 'Juan Pérez' })); ok('directa: lista, y vende quien entró', j.listo && j.directa && j.resumen.vendedor === '1192' && j.resumen.codprefactura === '' && j.resumen.cliente_nombre === 'JUAN PÉREZ', j);
[s, j] = await ver(dir([N('10', 299)], 299)); ok('directa: solo subir también', err(j, /no puede bajar/), j);
[s, j] = await ver(dir([N('10', 200)], 200, {}, { nivel: 2 })); ok('directa: puede escoger por mayor, como en Prefactura', j.listo && j.resumen.nivel === 2, j);
[s, j] = await ver(dir([N('10', 199)], 199, {}, { nivel: 2 })); ok('directa por mayor: no baja de la lista de ese nivel', err(j, /no puede bajar de RD\$ 200/), j);
[s, j] = await ver(dir([N('10', 200)], 200, {}, { nivel: 7 })); ok('directa: nivel inventado no', !j.listo, j);
// Nivel de precio del cliente: el de su ficha en Info Plus (dueño, 24-dic-2026).
for (const [k, n, m] of [[1, 1, 300], [3, 3, 300], [5, 2, 200]]) { W.nivel = k; [s, j] = await ver(dir([N('10', m)], m, { codcliente: '55' })); ok(`cliente con nivel ${k} en Info Plus: va por el ${n}`, j.listo && j.resumen.nivel === n && j.cambios === 1, j); }
W.nivel = 1; [s, j] = await ver(dir([N('10', 200)], 200, { codcliente: '55' })); ok('cliente final: no se le vende al por mayor sin escogerlo', err(j, /300\.00/), j);
[s, j] = await ver(dir([N('10', 200)], 200, { codcliente: '55' }, { nivel: 2 })); ok('en la venta directa el nivel se puede escoger, y queda anotado', j.listo && j.resumen.nivel === 2 && j.cambios === 2, j);
for (const k of ['cae', 'nada', 0, 9]) { W.nivel = k; [s, j] = await ver(dir([N('10', 200)], 200, { codcliente: '55' })); ok('nivel sin leer (' + k + '): no se supone', s === 502 && /precio del cliente/.test(j.error), j); } delete W.nivel;
{ const cl = await carga('infoplus-clientes'); W.nivel = 3; [s, j] = await cl({ nivel_de: '55' }); ok('clientes: contesta el nivel de uno', s === 200 && j.nivel === 3 && !j.clientes, j); [s, j] = await cl({ nivel_de: '1' }); ok('clientes: contado es final', j.nivel === 1, j); W.nivel = 'cae'; [s, j] = await cl({ nivel_de: '55' }); ok('clientes: si no se lee, lo dice', !j.ok && !j.nivel, j); delete W.nivel;
  [s, j] = await cl({}); ok('clientes: la lista sigue igual', j.ok && j.clientes.length === 1 && j.clientes[0].codcliente === '55', j); W.nadie = 1; [s, j] = await cl({}); ok('clientes: sin sesión no sale nada', s === 401 && !j.clientes, j); [s, j] = await cl({ nivel_de: '55' }); ok('clientes: sin sesión tampoco el nivel', s === 401, j); delete W.nadie; }
[s, j] = await ver(dir([N('10', 200)], 200, { codcliente: '55', nombre: 'OTRO NOMBRE' })); ok('directa: cliente con código va por mayor y con su nombre de Info Plus', j.listo && j.resumen.nivel === 2 && j.resumen.cliente_nombre === 'TIENDA PRUEBA', j);
[s, j] = await ver(dir([N('10', 200)], 200, { codcliente: '999' })); ok('directa: cliente inventado no', s === 404, j);
W.clientes = 'cae'; [s, j] = await ver(dir([N('10', 200)], 200, { codcliente: '998' })); ok('directa: si no se lee el cliente, no sigue', s === 502, j); W.clientes = 'bien';
for (const [n, d] of [['sin clave', {}], ['clave corta', { clave: '123' }], ['clave rara', { clave: "x' or 1=1 -- aaaaaaaaaa" }]]) { [s, j] = await ver({ directa: d, pagos: [], carro: { lineas: [N('10', 300)] } }); ok('directa ' + n + ': no', s === 400, j); }
W.suc = 'STI'; [s, j] = await ver(dir([N('10', 300)], 300)); ok('directa: otra tienda no factura aquí', s === 422, j); W.suc = null; [s, j] = await ver(dir([N('10', 300)], 300)); ok('directa: sin sucursal no', s === 422 && /sucursal/.test(j.error), j); W.suc = 'NAV';
[s, j] = await ver({ ...dir([], 0), pagos: [] }); ok('directa vacía: pide un artículo', err(j, /Agregue un artículo/), j);
const fila = () => T.caja_facturas.at(-1), otra = (k, x = {}) => ({ ...dir([N('10', 300)], 300, { ...x }), directa: { clave: k.padEnd(20, '0'), codcliente: '1', ...x } });
[s, j] = await enviar(otra('uno', { nombre: 'juan', telefono: '809-555-0000', cedula: '001-1111111-1' })); const m = W.mandado;
ok('directa: se envía y trae número y NCF', s === 200 && j.codfactura === 'CO9' && j.ncf === 'R029' && fila().estado === 'enviada', [s, j]);
ok('directa: Info Plus recibe vendedor y cajera iguales, sin prefactura ni la clave', m.codempleado === '1192' && m.codempleado2 === '1192' && m.codempleado3 === '1192' && m.codprefactura === null && !JSON.stringify(m).includes('uno000') && m.telefono === '8095550000' && m.cedula === '00111111111' && m.nombre === 'JUAN', m);
ok('directa: no toca ninguna prefactura', !TOCA.some(([t]) => t === 'recepcion_prefacturas') && T.recepcion_prefacturas.every((x) => x.estado === 'x')); ok('directa: queda con su clave', fila().codprefactura === 'D-uno'.padEnd(22, '0'), fila().codprefactura);
let n = W.posts; [s, j] = await enviar(otra('uno')); ok('la misma venta dos veces: se frena sin enviar', s === 409 && W.posts === n, j);
W.enInfo = {}; W.resp = 400; [s, j] = await enviar(otra('dos')); ok('directa rechazada y sin factura: se libera', s === 422 && fila().estado === 'rechazada', [s, j]);
W.resp = 200; [s, j] = await enviar(otra('dos')); ok('y se puede cobrar de nuevo', s === 200 && j.enviado, j);
W.enInfo = {}; W.resp = 'corta'; [s, j] = await enviar(otra('tres')); ok('sin respuesta: en duda', s === 504 && fila().estado === 'dudosa', j); n = W.posts; [s, j] = await enviar(otra('tres')); ok('en duda no se repite', s === 409 && W.posts === n, j);
W.enInfo.CO9 = { ...W.mandado, codfactura: 'CO9', ncf: 'R029' }; T.caja_facturas.forEach((x) => { if (x.codfactura) x.codfactura += 'z'; });
[s, j] = await hechas({ accion: 'resolver', codprefactura: 'D-tres'.padEnd(22, '0') }); ok('en duda: el sistema la encuentra solo por su clave', j.ok && j.existe && (j.resueltas || [])[0]?.codfactura === 'CO9', j);
W.resp = 200; W.enInfo = {}; [s, j] = await enviar({ codprefactura: '2001', pagos: ef(2250), imeis: [], carro: { lineas: con(con(BASE, 0, { precio: 350 }), 1, { cantidad: 2 }) } }); ok('jalada y cambiada: se envía con su número y su vendedor', s === 200 && W.mandado.codprefactura === '2001' && W.mandado.codempleado2 === '833' && W.mandado.codempleado3 === '1192', [s, j]);
ok('queda anotado quién subió el precio', T.caja_factura_cambios.at(-1).campo === 'precio' && T.caja_factura_cambios.at(-1).antes === 300 && T.caja_factura_cambios.at(-1).actor_nombre === 'YOSMEIRY PRUEBA'); ok('la prefactura queda facturada, y solo esa', T.recepcion_prefacturas[1].estado === 'facturada' && T.recepcion_prefacturas[0].estado === 'x');
// ---- Anular ----
const id = fila().id, anu = () => hechas({ accion: 'anulada', id });
[s] = await anu(); ok('anular: la cajera no', s === 403); W.admin = true;
[s, j] = await anu(); ok('sigue viva en Info Plus: no la marca', j.ok && !j.anulada && fila().estado === 'enviada', j);
for (const q of ['cae', 'raro']) { W.enInfo = {}; W.lee = q; [s, j] = await anu(); ok('si Info Plus falla (' + q + '): no la marca', s === 502 && fila().estado === 'enviada', j); } W.lee = '';
[s, j] = await anu(); ok('ya no existe: queda anulada, con quién', j.anulada && fila().estado === 'anulada' && /Esterlin/.test(fila().error), fila()); [s, j] = await anu(); ok('otra vez: dice que ya está', j.anulada);
Object.assign(fila(), { estado: 'enviada', ncf: null }); [s, j] = await anu(); ok('sin NCF leído antes: no se da por anulada', s === 409 && fila().estado === 'enviada', j);
W.admin = false; W.lee = '';
// ---- Devuelta en la copia ----
W.enInfo = {}; for (const [k, dio, q] of [['r1', 500, 500], ['r2', 300, 300], ['r3', 100, null], ['r4', 'x', null], ['r5', undefined, null]]) { W.enInfo = {}; [s, j] = await enviar({ ...otra(k), recibido: dio }); T.caja_facturas.forEach((x) => { if (x.codfactura) x.codfactura += 'z'; }); ok('recibido ' + dio + ': queda ' + q, s === 200 && fila().ticket.recibido === q && !('recibido' in W.mandado) && W.mandado.montodevuelto === 0, [s, j, fila().ticket.recibido]); }
// ---- Descuento (dueño: «también puedo autorizar»): administrador o permiso, con tope ----
W.admin = false; W.precio = false; W.desc = false; W.resp = 200;
[s, j] = await pre(BASE, 2100, { descuento: 100 }); ok('descuento sin permiso: no', err(j, /No tiene permiso para dar descuento/) && !j.puede_descuento, j);
[s, j] = await pre(BASE, 2200, { descuento: 0 }); ok('sin permiso y en 0: pasa', j.listo, j);
[s, j] = await ver({ codprefactura: '2002', pagos: ef(0), imeis: [], carro: { descuento: 0, lineas: [L(0, '10', 300)] } }); ok('sin permiso tampoco quita el que ya traía', err(j, /No tiene permiso/), j);
W.desc = true;
[s, j] = await pre(BASE, 2100, { descuento: 100 }); ok('autorizada: descuenta', j.listo && j.puede_descuento && j.desc_max === 10 && j.resumen.total === 2100 && j.resumen.subtotal === 2200 && j.resumen.descuento === 100, j);
[s, j] = await pre(BASE, 1980, { descuento: 220 }); ok('autorizada: justo el máximo', j.listo, j);
[s, j] = await pre(BASE, 1979.98, { descuento: 220.02 }); ok('autorizada: del máximo no pasa', err(j, /máximo 10 %/), j);
[s, j] = await pre(con(BASE, 0, { precio: 250 }), 2050, { descuento: 100 }); ok('autorizada a descontar no puede bajar precios', err(j, /no puede bajar/), j);
for (const d of [-5, 'abc', 2200, 9999]) { [s, j] = await pre(BASE, 100, { descuento: d }); ok('descuento ' + d + ': no', !j.listo && j.errores.length, j); }
[s, j] = await ver({ codprefactura: '2002', pagos: ef(320), imeis: [], carro: { descuento: 30, lineas: [L(0, '10', 350)] } }); ok('jalada con descuento y cambiada: autorizada sí puede', j.listo && j.resumen.total === 320, j);
[s, j] = await ver({ codprefactura: '2003', pagos: ef(290), imeis: [], carro: { descuento: 10, lineas: [L(0, '10', 300)] } }); ok('con descuento por artículo: se frena', err(j, /por artículo/), j);
W.enInfo = {}; T.caja_facturas.forEach((x) => { if (x.codfactura) x.codfactura += 'y'; }); PRE[2005] = { l: [['10', 300, 1], ['40', 700, 1]] };
[s, j] = await enviar({ ...dir([N('10', 300)], 270, {}, { descuento: 30 }), directa: { clave: 'desc'.padEnd(20, '0'), codcliente: '1' } }); ok('directa con descuento: a Info Plus van el por ciento, los pesos y el neto', s === 200 && W.mandado.descuento === 10 && W.mandado.descuentototal === 30 && W.mandado.total === 270 && W.mandado.efectivo === 270 && W.mandado.detallesFactura[0].precio === 300, [s, j, W.mandado]);
ok('queda anotado quién dio el descuento', T.caja_factura_cambios.at(-1).campo === 'descuento' && T.caja_factura_cambios.at(-1).despues === 30 && T.caja_factura_cambios.at(-1).actor_nombre === 'YOSMEIRY PRUEBA', T.caja_factura_cambios.at(-1));
W.desc = false; W.enInfo = {}; const np = W.posts; [s, j] = await enviar({ ...dir([N('10', 300)], 270, {}, { descuento: 30 }), directa: { clave: 'desc2'.padEnd(20, '0'), codcliente: '1' } }); ok('envío: sin permiso no sale', s === 422 && W.posts === np, j);
W.admin = true; [s, j] = await pre(BASE, 1000, { descuento: 1200 }); ok('administrador: sin tope', j.listo && j.desc_max === 100, j); W.admin = false;
console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
