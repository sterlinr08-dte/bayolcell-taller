/* Punto de equilibrio (01-ene-2027): comienzo de mes, mes cerrado con gastos en blanco, gastos con otro nombre y la
 * función que alimenta los estados (gastosDelMes). DATOS INVENTADOS. Sin Internet ni navegador.
 *   node scripts/pruebas/equilibrio-cierre.cjs */
'use strict';
const { crear } = require('./equilibrio-movimientos.cjs');
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log((c ? 'PASS ' : 'FAIL ') + t); };
const r2 = n => Math.round(n * 100) / 100, igual = (a, b) => Math.abs(a - b) < 0.02;
const F = (mes, cod, g) => ({ mes: mes + '-01', codlocalidad: cod, gastos: g.map(x => x[2] ? { concepto: x[0], monto: x[1], clave: x[2] } : { concepto: x[0], monto: x[1] }),
  variables: cod ? { garantias_pct: 1, tarjeta_pct: 0, tarjeta_parte: 0 } : { base: 'anterior', itbis_pct: 0, capital: 0 }, reparto: cod ? null : 'venta', reparto_pct: {}, dias_habiles: cod ? 26 : null });
const filas = {
  '2026-11': [F('2026-11', 0, [['Contadora', 10000], ['GASTOS DE PUBLICIDAD', 20000], ['Seguros', 3000]]),
    F('2026-11', 1, [['Alquiler', 40000], ['Agua', 1000]]), F('2026-11', 4, [['Alquiler', 20000]]), F('2026-11', 7, [['Alquiler', 15000]])],
  '2026-12': [F('2026-12', 0, [['Contadora', ''], ['Publicidad fija', ''], ['Seguros', ''], ['Pago al contador', 10000], ['Publicidad Meta', 26000]]),
    F('2026-12', 1, [['Alquiler', ''], ['Agua', 1000]]), F('2026-12', 4, [['Alquiler', 20000]]), F('2026-12', 7, [['Alquiler', 15000]])]
};
const V = (a, b, c) => ({ 1: a, 4: b, 7: c }), v = (venta, costo) => ({ venta, costo });
const ventas = { '2026-11': V(v(600000, 420000), v(200000, 150000), v(200000, 160000)), '2026-12': V(v(700000, 490000), v(200000, 150000), v(100000, 80000)) };
(async () => {
  // ---- día 1: sin ventas todavía
  let p = crear({ hoy: '2027-01-01T10:00:00-04:00', datos: { filas, ventas } }), c = await p.mes('2027-01'), s = c.tiendas[0];
  ok(s.margenAnt && igual(s.mb, 0.3) && igual(s.mc, 0.29), 'día 1: Santiago usa el margen de diciembre (30 %)');
  ok(s.pe > 0 && c.g.pe > 0 && s.diaNecesario > 0, 'día 1: hay punto de equilibrio y venta por día');
  ok(igual(c.g.mb, 0.27), 'día 1: la General pesa los márgenes por la venta de diciembre (27 %)');
  ok(/margen del mes anterior/.test(p.html(1)) && /margen del mes anterior/.test(p.html('general')), 'día 1: lo dice en pantalla');
  // ---- pocas ventas con pérdida: lo que mira adelante usa el margen anterior; lo ya ganado, el real
  const pocas = Object.assign({}, ventas, { '2027-01': V(v(10000, 12000), v(0, 0), v(0, 0)) });
  p = crear({ hoy: '2027-01-02T10:00:00-04:00', datos: { filas, ventas: pocas, facturas: { '2027-01': { 1: 3 } } } }); c = await p.mes('2027-01'); s = c.tiendas[0];
  ok(igual(s.mb, 0.3) && igual(s.mcReal, -0.21), 'pocas facturas: margen anterior para la meta, real para lo ganado');
  ok(s.aporte < -2100, 'pocas facturas: la pérdida real no se tapa');
  // ---- con 20 facturas vuelve al margen del mes
  p = crear({ hoy: '2027-01-20T10:00:00-04:00', datos: { filas, ventas: pocas, facturas: { '2027-01': { 1: 20 } } } }); c = await p.mes('2027-01');
  ok(!c.tiendas[0].margenAnt && igual(c.tiendas[0].mb, -0.2), '20 facturas: usa el margen del mes');
  p = crear({ hoy: '2027-01-02T10:00:00-04:00', datos: { filas, ventas: pocas, facturas: { '2026-12': { 1: 4 }, '2027-01': { 1: 3 } } } }); c = await p.mes('2027-01');
  ok(!c.tiendas[0].margenAnt, 'mes anterior con 4 facturas: no sirve de referencia');
  p = crear({ hoy: '2027-01-02T10:00:00-04:00', datos: { filas, ventas: pocas } }); c = await p.mes('2027-01');
  ok(!c.tiendas[0].margenAnt, 'sin conteo de facturas y con ventas: usa el margen del mes');
  // ---- mismo gasto con otro nombre: no se estima dos veces
  p = crear({ hoy: '2026-12-31T10:00:00-04:00', datos: { filas, ventas } }); c = await p.mes('2026-12');
  ok(igual(c.g.est, 43000), 'estimado = alquiler + seguros; contador y publicidad no se repiten · ' + r2(c.g.est));
  ok(c.g.faltan === 2, 'gastos sin monto: 2 (los ya anotados con otro nombre no cuentan) · ' + c.g.faltan);
  // ---- mes cerrado: la cifra queda como se anotó y se avisa lo que falta
  p = crear({ hoy: '2027-01-01T10:00:00-04:00', datos: { filas, ventas } }); c = await p.mes('2026-12');
  ok(c.g.est === 0 && igual(c.g.ft, 72000), 'mes cerrado: no suma estimados');
  ok(igual(c.g.porAnotar, 43000) && igual(c.tiendas.reduce((a, x) => a + x.porAnotar, 0), 43000), 'mes cerrado: faltan 43,000 por anotar, igual sumando tiendas');
  const h = p.html('general'); ok(/Faltan unos[^<]*43,000/.test(h) && !/Gastos cubiertos: lo demás es ganancia/.test(h), 'mes cerrado: avisa y no canta ganancia'); ok(/Resultado provisional/.test(h), 'mes cerrado incompleto: el resultado sale «provisional»');
  // ---- gastos para los estados
  const st = p.E._estado(), antes = JSON.stringify(st.filas), todos = await p.E.gastosDelMes('2026-12', null);
  ok(igual(todos.total, c.g.ft) && igual(270000 + 10000 - 0 - todos.total - todos.variables, c.g.resultado), 'estados: mismo total y mismo resultado que el equilibrio · ' + todos.total);
  const partes = await Promise.all([1, 4, 7].map(k => p.E.gastosDelMes('2026-12', k)));
  ok(igual(partes.reduce((a, x) => a + x.total, 0), todos.total) && igual(partes[0].total, c.tiendas[0].ft), 'estados: las tres tiendas suman lo mismo que el combinado');
  ok(igual(todos.porAnotar, 43000) && todos.lineas.some(l => l.comun && l.concepto === 'Pago al contador'), 'estados: dice lo que falta y separa los comunes');
  ok(p.E._estado() === st && JSON.stringify(st.filas) === antes, 'estados: no toca lo que se está viendo en el equilibrio');
  p = crear({ hoy: '2027-01-01T10:00:00-04:00', datos: { filas, ventas, fallaFilas: true } });
  ok(await p.E.gastosDelMes('2026-12', null).then(() => false, () => true), 'estados: si no se leen los gastos, falla (no devuelve 0)');
  console.log(mal ? mal + ' FALLAS' : 'Todo bien'); process.exit(mal ? 1 : 0);
})();
