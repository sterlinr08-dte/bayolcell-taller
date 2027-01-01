// Copia nocturna de cobros en una base local de mentira (PGlite). DATOS INVENTADOS; no toca Supabase ni Info Plus.
//   PGLITE=/tmp/pgl/node_modules/@electric-sql/pglite/dist/index.js node --experimental-strip-types --no-warnings scripts/pruebas/cobros-noche-sql.mjs
import fs from 'node:fs';
import { filasCobros } from '../../supabase/functions/_shared/cobros-copia.ts';
import { documentosDe, repartirCobros } from '../../supabase/functions/_shared/cobros-reparto.ts';
const { PGlite } = await import(process.env.PGLITE || '@electric-sql/pglite'), R = new URL('../../', import.meta.url), db = new PGlite();
let mal = 0; const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n, c ? '' : JSON.stringify(x)); if (!c) mal++; };
const q = async (s, a) => (await db.query(s, a)).rows, r2 = (n) => Math.round(n * 100) / 100;
await db.exec(`create role anon; create role authenticated; create role service_role; create role supabase_read_only_user; create schema muse; grant usage on schema muse to supabase_read_only_user;
  grant usage on schema public to anon, authenticated, service_role, supabase_read_only_user; grant pg_read_all_data to supabase_read_only_user; alter role supabase_read_only_user bypassrls; alter role service_role bypassrls;
  create table infoplus_ventas (id text primary key, factura_id text, fecha date, monto_venta numeric, codlocalidad int, codempleado text);
  create table vendedoras_comision (mes date primary key, pct numeric); create table tecnicos (nombre text, infoplus_codempleado text, activo boolean); create table muse.empleados (codigo text, nombre text);
  create function app_puede_contabilidad() returns boolean language sql as $$ select current_setting('prueba.conta', true) = 'si' $$;`);
await db.exec(fs.readFileSync(new URL('supabase/migrations/20270101190000_infoplus_cobros.sql', R), 'utf8'));
// 300 facturas y 200 recibos inventados, con semilla fija
let sem = 7; const az = (n) => (sem = (sem * 48271) % 2147483647) % n, dia = () => '2026-12-' + String(1 + az(31)).padStart(2, '0'), V = ['11', '22', '33'];
const ventas = []; for (let i = 0; i < 300; i++) { const t = ['CO', 'CR', 'CN'][az(3)], f = t + String(i).padStart(8, '0'), v = V[az(3)], d = dia(); for (let k = 0; k <= az(3); k++) ventas.push([f + '|' + k, f, d, 100 + az(900000) / 100, [1, 4, 7][az(3)], v]); }
ventas.filter((x) => x[0].endsWith('|0') && /^C[OR]/.test(x[1])).slice(0, 40).forEach((x) => ventas.push(['dev' + x[1], 'CN' + x[1], dia(), 50, x[4], x[5]]));
ventas.push(['COsv|0', 'COsv', '2026-12-18', 10000, 1, null]);
for (const v of ventas) await q('insert into infoplus_ventas values ($1,$2,$3,$4,$5,$6)', v);
await q(`insert into vendedoras_comision values ('2026-12-01', 1)`); await q(`insert into tecnicos values ('Persona Uno', '11', true)`); await q(`insert into muse.empleados values ('22', 'PERSONA DOS')`);
const cred = ventas.filter((x) => /^C[RN]0/.test(x[1]) && x[0].endsWith('|0')), crudo = [];
for (let i = 0; i < 200; i++) { const n = 1 + az(4), docs = [], vs = []; let m = 0; for (let k = 0; k < n; k++) { const c = cred[az(cred.length)], p = 10 + az(500000) / 100; docs.push({ Documento: az(15) ? c[1] : 'CRVIEJA' + k, Monto: r2(p) }); vs.push(c[5]); m += r2(p); }
  const base = { RecordID: az(30) ? 'RI' + i : '', Monto: r2(m + (az(10) ? 0 : 25)), FechaDocumento: dia() + 'T10:00:00', CodigoCobrador: '9', ModoPago: 'Efectivo', documentos: docs }; (base.RecordID ? vs : vs.slice(0, 1)).forEach((v) => crudo.push({ ...base, CodigoVendedor: v })); }
const guardar = (d, h, f) => q('select infoplus_cobros_guardar($1,$2,$3::jsonb) j', [d, h, JSON.stringify(f)]).then((x) => x[0].j), ver = (d, h) => q('select * from muse.ver_vendedoras($1,$2)', [d, h]);
let t = await ver('2026-12-16', '2026-12-31'); ok('sin leer: lo dice y no enseña ceros', t.every((x) => x.cobros === null && x.base === null && x.comision === null && /Faltan 16 días/.test(x.situacion)) && t.some((x) => x.contado > 0), t);
await guardar('2026-12-01', '2026-12-31', filasCobros(crudo, '2026-12-01', '2026-12-31'));
await guardar('2026-12-01', '2026-12-31', filasCobros(crudo, '2026-12-01', '2026-12-31'));
// La cuenta de la pantalla: infoplus-ingresos v7 + calcularComision() de bc-ventas-vendedor.js
function pantalla(d, h) {
  const den = crudo.filter((x) => x.FechaDocumento.slice(0, 10) >= d && x.FechaDocumento.slice(0, 10) <= h), vende = {}, pid = new Set(documentosDe(den)); ventas.forEach((v) => { if (pid.has(v[1])) vende[v[1]] = v[5]; });
  const por = {}, f = (v) => por[v] || (por[v] = { con: 0, dev: 0, cob: 0, rec: {} });
  ventas.filter((v) => v[2] >= d && v[2] <= h).forEach((v) => { if (/^CO/.test(v[1])) f(v[5] ?? '?').con += v[3]; if (/^CNCO/.test(v[1])) f(v[5] ?? '?').dev += v[3]; });
  repartirCobros(den, vende).forEach((c) => { const x = f(c.vendedora); x.cob += c.monto; x.rec[c.recibo] = 1; }); return por;
}
for (const [d, h] of [['2026-12-16', '2026-12-31'], ['2026-12-01', '2026-12-15'], ['2026-12-01', '2026-12-31'], ['2026-12-20', '2026-12-20']]) {
  const p = pantalla(d, h); t = await ver(d, h); const por = Object.fromEntries(t.filter((x) => x.vendedora !== 'TOTAL').map((x) => [x.codigo, x]));
  const T = t[t.length - 1], com = Object.entries(p).reduce((s, [k, x]) => s + (k ? (x.con - x.dev + x.cob) / 100 : 0), 0); ok('   y el total de la comisión', Math.abs(+T.comision - com) < 0.006, [T, com]);
  ok(`igual que la pantalla, ${d.slice(8)} al ${h.slice(8)}`, Object.keys(p).length === Object.keys(por).length && Object.entries(p).every(([k, x]) => por[k] && +por[k].contado === r2(x.con) && +por[k].devoluciones === r2(x.dev) && +por[k].cobros === r2(x.cob) && por[k].recibos === Object.keys(x.rec).length && +por[k].base === r2(x.con - x.dev + x.cob)), [p, por]);
}
t = await ver('2026-12-01', '2026-12-31'); const tot = t[t.length - 1], sum = (k) => r2(t.slice(0, -1).reduce((s, x) => s + +x[k], 0));
const vistos = new Set(), real = r2(crudo.reduce((s, x, i) => { const k = x.RecordID || 'sin' + i; if (vistos.has(k)) return s; vistos.add(k); return s + x.Monto; }, 0));
ok('dos lecturas no suman doble: el total son los recibos, una vez', tot.vendedora === 'TOTAL' && +tot.cobros === real && sum('cobros') === real, [tot, real]);
ok('nombres: empleado del taller, luego Info Plus, luego el código', t.some((x) => x.vendedora === 'Persona Uno') && t.some((x) => x.vendedora === 'PERSONA DOS') && t.some((x) => x.vendedora === 'Código 33'));
ok('1 % de la base, y «Sin vendedora» no comisiona', t.slice(0, -1).every((x) => (x.codigo === '' ? x.comision === null : Math.abs(+x.comision - +x.base / 100) < 0.0051)), t);
const n0 = (await q('select count(*)::int n, sum(monto) m from infoplus_cobros'))[0], igual = async () => JSON.stringify((await q('select count(*)::int n, sum(monto) m from infoplus_cobros'))[0]) === JSON.stringify(n0);
for (const [f, n] of [[[], 'vacío'], [filasCobros(crudo.slice(0, 40), '2026-12-01', '2026-12-31'), 'con muchos menos recibos'], [[{ recibo: 'X', factura: '', fecha: '2026-11-01', monto: 1 }], 'con una fecha de fuera'], [[{ recibo: 'X', factura: '', fecha: '2026-12-02', monto: null }], 'sin monto']]) { let e = ''; try { await guardar('2026-12-01', '2026-12-31', f); } catch (x) { e = x.message; } ok('si viene ' + n + ', no toca la copia', !!e && await igual(), e); }
const todos = filasCobros(crudo, '2026-12-01', '2026-12-31'), sinDia = todos.filter((x) => x.fecha !== '2026-12-30'); let eD = ''; try { await guardar('2026-12-01', '2026-12-31', sinDia); } catch (x) { eD = x.message; } ok('si un día entero desaparece, no toca la copia', /2026-12-30/.test(eD) && await igual(), eD);
ok('solo se anotan las lecturas buenas', (await q('select count(*)::int n from infoplus_cobros_log where ok'))[0].n === 2);
const hoy = (await q(`select (now() at time zone 'America/Santo_Domingo')::date::text h`))[0].h; await q(`insert into infoplus_cobros_log (ok, desde, hasta) values (true, $1, $1)`, [hoy]);
t = await ver(hoy, hoy); ok('el día de hoy no está completo', t.every((x) => x.cobros === null && /Faltan 1/.test(x.situacion)), t);
await q(`insert into infoplus_cobros_log (ok, desde, hasta) values (false, '2026-11-20', '2026-11-30')`); t = await ver('2026-11-25', '2026-12-05'); ok('una lectura fallida no cuenta como leída', /Faltan 6/.test(t[0].situacion), t);
const como = async (rol, f) => { await db.exec('set role ' + rol); try { return await f(); } catch (e) { return e.message; } finally { await db.exec('reset role'); } };
for (const r of ['anon', 'authenticated']) { ok(r + ' no puede guardar ni usar la consulta', /permission denied/.test(await como(r, () => guardar('2026-12-01', '2026-12-31', []))) && /permission denied/.test(await como(r, () => ver('2026-12-01', '2026-12-31')))); }
ok('anon no lee la copia', /permission denied/.test(await como('anon', () => q('select * from infoplus_cobros'))));
ok('un usuario sin permiso de contabilidad no ve cobros', (await como('authenticated', () => q('select * from infoplus_cobros'))).length === 0);
await q(`set prueba.conta = 'si'`); ok('con permiso de contabilidad, sí', (await como('authenticated', () => q('select * from infoplus_cobros'))).length === n0.n);
ok('el lector de solo lectura puede consultarla', (await como('supabase_read_only_user', () => ver('2026-12-16', '2026-12-31'))).length > 2);
const g = await como('service_role', () => guardar('2026-12-01', '2026-12-31', filasCobros(crudo, '2026-12-01', '2026-12-31'))); ok('la función del servidor sí guarda', g.ok === true, g);
await db.exec(`create schema cron; create table cron.job (jobname text, c text, s text); create function cron.schedule(a text, b text, c text) returns int language sql as $$ insert into cron.job values (a, c, b); select 1 $$; create function cron.unschedule(a text) returns boolean language sql as $$ delete from cron.job where jobname = a; select true $$;`);
await db.exec(fs.readFileSync(new URL('supabase/migrations/20270101190500_infoplus_cobros_noche.sql', R), 'utf8')); const j = await q('select * from cron.job'); ok('una sola lectura, de madrugada', j.length === 1 && j[0].s === '57 6 * * *', j);
await db.exec(fs.readFileSync(new URL('supabase/vuelta-atras/20270101190000_infoplus_cobros.sql', R), 'utf8')); ok('la vuelta atrás quita todo y deja las ventas', (await q('select count(*)::int n from cron.job'))[0].n === 0 && (await q(`select to_regclass('public.infoplus_cobros') t`))[0].t === null && (await q('select count(*)::int n from infoplus_ventas'))[0].n === ventas.length);
// Recibos que cambian: base nueva
await db.exec(fs.readFileSync(new URL('supabase/migrations/20270101190000_infoplus_cobros.sql', R), 'utf8')); const u = (recibo, fecha, monto, factura = 'CR9', vendedora = '11') => ({ recibo, fecha, monto, factura, vendedora }), lista = (n, f) => Array.from({ length: n }, (_, i) => u('B' + f + i, f, 1000));
await guardar('2026-10-01', '2026-11-20', [u('Z', '2026-11-15', 5000), ...lista(3, '2026-11-10')]); await guardar('2026-11-22', '2026-12-31', [u('Z', '2026-12-20', 5000)]);
ok('un recibo que cambia de fecha no queda dos veces', (await q(`select count(*)::int n, min(fecha)::text f from infoplus_cobros where recibo = 'Z'`))[0].f === '2026-12-20' && (await q(`select count(*)::int n from infoplus_cobros where recibo = 'Z'`))[0].n === 1);
await guardar('2026-11-22', '2026-12-31', [u('Z', '2026-12-20', 5000), u('Y', '2026-12-21', 70)]); const l0 = await guardar('2026-11-22', '2026-12-31', [u('Z', '2026-12-20', 5000)]), lg = (await q('select * from infoplus_cobros_log order by id desc limit 1'))[0];
ok('un recibo anulado sale de la copia y queda anotado', l0.quitados === 1 && lg.quitados === 1 && +lg.monto_quitado === 70, lg);
await q('delete from infoplus_cobros'); await guardar('2026-12-01', '2026-12-31', [...lista(80, '2026-12-05'), ...lista(20, '2026-12-30')]); let e8 = ''; try { await guardar('2026-12-01', '2026-12-31', lista(80, '2026-12-05')); } catch (x) { e8 = x.message; } ok('si faltan 20 de 100, frena', /Faltan 20 de 100/.test(e8), e8);
await q('delete from infoplus_cobros'); await guardar('2026-12-01', '2026-12-31', Array.from({ length: 50 }, () => u('', '2026-12-05', 1000))); let es = ''; try { await guardar('2026-12-01', '2026-12-31', [u('', '2026-12-05', 1000)]); } catch (x) { es = x.message; } ok('los cobros sin número también cuentan en el freno', /Faltan 49 de 50/.test(es), es);
await q('delete from infoplus_cobros'); await guardar('2026-12-01', '2026-12-31', [u('D', '2026-12-05', 100, 'A1', '11'), u('D', '2026-12-05', 200, 'A2', '22')]); t = await ver('2026-12-05', '2026-12-05'); ok('un recibo de dos vendedoras cuenta uno en el total', t[t.length - 1].recibos === 1 && +t[t.length - 1].cobros === 300, t);
const ayer = (await q(`select ($1::date - 5)::text a`, [hoy]))[0].a; await q('delete from infoplus_cobros_log'); await q(`insert into infoplus_cobros_log (ok, desde, hasta, creado_en) values (true, $1::date - 30, $1, now() - interval '3 days'), (false, $1::date - 30, $1, now())`, [ayer]); t = await ver(ayer, ayer); ok('si la lectura de noche lleva días fallando, lo dice', t.every((x) => /Copia vieja/.test(x.situacion) && x.leido_en), t);
console.log(mal ? mal + ' FALLOS' : 'TODO BIEN'); process.exit(mal ? 1 : 0);
