// Cobros repartidos por factura (28-dic-2026). Datos inventados. node --experimental-strip-types --no-warnings scripts/pruebas/cobros-reparto.mjs
import { documentosDe, repartirCobros } from '../../supabase/functions/_shared/cobros-reparto.ts';
let mal = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const rec = (id, monto, docs, vend) => vend.map((v) => ({ RecordID: id, Monto: monto, FechaDocumento: '2026-12-21T00:00:00', CodigoVendedor: v, CodigoCobrador: '9', ModoPago: 'Efectivo', documentos: docs.map(([d, m]) => ({ Documento: d, Monto: m })) }));
const suma = (l, v) => l.filter((x) => v == null || x.vendedora === v).reduce((s, x) => s + x.monto, 0);
let F = rec('I1', 5000, [['CR1', 1000], ['CR2', 1500], ['CR3', 2500]], ['A', 'A', 'B']), r = repartirCobros(F, { CR1: 'A', CR2: 'A', CR3: 'B' });
ok('un recibo cuenta una sola vez', suma(r) === 5000, r); ok('a cada vendedora, lo de sus facturas', suma(r, 'A') === 2500 && suma(r, 'B') === 2500, r);
ok('lista de facturas sin repetir', documentosDe(F).join() === 'CR1,CR2,CR3');
r = repartirCobros(rec('I1', 5000, [['CR1', 5000]], ['A']), { CR1: 'A' }); ok('un recibo de una factura queda igual', r.length === 1 && r[0].monto === 5000 && r[0].fecha === '2026-12-21' && r[0].recibo === 'I1' && r[0].cobradora === '9', r);
r = repartirCobros(rec('I1', 300, [['CR1', 100], ['CR2', 200]], ['A', 'A']), {}); ok('factura sin leer, una sola vendedora: es de ella', suma(r, 'A') === 300, r);
r = repartirCobros(rec('I1', 300, [['CR1', 100], ['CR2', 200]], ['A', 'B']), { CR1: 'A' }); ok('factura sin leer, varias vendedoras: no se adivina', suma(r, 'A') === 100 && suma(r, '') === 200, r);
r = repartirCobros(rec('I1', 1000, [['CR1', 900]], ['A']), { CR1: 'A' }); ok('si las partes no suman, no se pierde nada', suma(r) === 1000, r);
r = repartirCobros([...rec('I1', 100, [['CR1', 100]], ['A']), ...rec('I2', 100, [['CR1', 100]], ['A'])], { CR1: 'A' }); ok('dos abonos a la misma factura cuentan los dos', suma(r, 'A') === 200, r);
r = repartirCobros([{ Monto: 50, CodigoVendedor: 'A' }, { Monto: 50, CodigoVendedor: 'A' }], {}); ok('sin número de recibo no se juntan', suma(r, 'A') === 100, r);
ok('vacío', repartirCobros([], {}).length === 0);
console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
