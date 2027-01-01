// Copia nocturna de cobros: fechas y lectura. Datos inventados. node --experimental-strip-types --no-warnings scripts/pruebas/cobros-copia.mjs
import { filasCobros, hoyRD, listaCobros, rangoCobros } from '../../supabase/functions/_shared/cobros-copia.ts';
let mal = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const falla = (f) => { try { f(); return false; } catch { return true; } };
ok('a las 9 p. m. de RD sigue siendo el mismo día', hoyRD(new Date('2027-01-02T01:00:00Z')) === '2027-01-01');
let r = rangoCobros({ dias: 40 }, '2027-01-02'); ok('40 días atrás', r.desde === '2026-11-23' && r.hasta === '2027-01-02', r);
r = rangoCobros({ desde: '2026-12-16', hasta: '2026-12-31' }, '2027-01-02'); ok('rango pedido', r.desde === '2026-12-16' && r.hasta === '2026-12-31', r);
r = rangoCobros({}, '2027-01-02'); ok('sin decir nada, 40 días', r.desde === '2026-11-23', r);
for (const [b, n] of [[{ desde: '2026-12-31', hasta: '2026-12-01' }, 'al revés'], [{ desde: '2026-02-30' }, 'fecha que no existe'], [{ desde: '2026-01-01' }, 'más de 93 días'], [{ hasta: '2027-01-03' }, 'futuro'], [{ desde: "x' or 1" }, 'texto raro']]) ok('rechaza ' + n, falla(() => rangoCobros(b, '2027-01-02')));
ok('una falla de Info Plus no es «sin cobros»', falla(() => listaCobros(true, { message: 'Input string was not…' })) && falla(() => listaCobros(false, { data: [] })) && falla(() => listaCobros(true, { status: 500, data: [] })) && falla(() => listaCobros(true, null)));
ok('lista buena', listaCobros(true, { status: 200, data: [1] }).length === 1);
const x = (id, f, v, docs, m) => ({ RecordID: id, Monto: m, FechaDocumento: f + 'T00:00:00', FechaTransaccion: '2026-10-01', CodigoVendedor: v, CodigoCobrador: '9', NombreCliente: 'CLIENTE INVENTADO', documentos: docs });
const d = [['CR1', 100], ['CR2', 200]].map(([Documento, Monto]) => ({ Documento, Monto }));
const f = filasCobros([x('I1', '2026-12-20', 'A', d, 300), x('I1', '2026-12-20', 'B', d, 300), x('I2', '2026-12-15', 'A', [], 50), x('I3', '2027-01-01', 'A', [], 50)], '2026-12-16', '2026-12-31');
ok('un recibo una vez, por la fecha del cobro', f.length === 2 && f.reduce((s, y) => s + y.monto, 0) === 300 && f.every((y) => y.recibo === 'I1' && y.fecha === '2026-12-20'), f);
ok('varias vendedoras: no se adivina; sin nombre del cliente', f.every((y) => y.vendedora === '') && !JSON.stringify(f).includes('INVENTADO'), f);
console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
