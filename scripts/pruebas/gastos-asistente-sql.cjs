/* Función muse.anotar_gasto (01-ene-2027), en una base local de mentira (PGlite). DATOS INVENTADOS; no toca Supabase.
 *   npm i --prefix /tmp/pgl @electric-sql/pglite && PGLITE=/tmp/pgl/node_modules/@electric-sql/pglite node scripts/pruebas/gastos-asistente-sql.cjs */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
(async () => {
  const { PGlite } = require(process.env.PGLITE || '@electric-sql/pglite'), db = new PGlite(); let mal = 0;
  const ok = (v, t, d) => { console.log((v ? 'PASS ' : 'FAIL ') + t + (v ? '' : ' ' + JSON.stringify(d))); if (!v) mal++; };
  await db.exec(`create role anon; create role authenticated; create schema muse;
    create table conta_movimientos (id uuid primary key default gen_random_uuid(), fecha date not null, tipo text not null default 'gasto', categoria text, sucursal text, monto numeric not null default 0, metodo_pago text, descripcion text, creado_en timestamptz default now(), proveedor_nombre text, cuenta_origen text, referencia text, mes_corresponde date, renglon_equilibrio text, estado text not null default 'por_confirmar', anotado_por text, comprobante text,
      constraint conta_mov_estado_chk check (estado in ('por_confirmar','confirmado')));
    create table conta_equilibrio (mes date, codlocalidad int, gastos jsonb);
    grant all on conta_movimientos to anon, authenticated;`);
  const q = async (s, a) => (await db.query(s, a)).rows, hoy = (await q(`select (now() at time zone 'America/Santo_Domingo')::date::text h`))[0].h, mes = hoy.slice(0, 7) + '-01';
  await q(`insert into conta_equilibrio values (($1::date - interval '1 month')::date, 1, '[{"concepto":"Luz (Edenorte)"},{"concepto":"Nómina de la tienda (sueldos)","clave":"nomina"},{"concepto":"TSS patronal","clave":"tss"}]'), (($1::date - interval '1 month')::date, 0, '[{"concepto":"Contadora"}]')`, [mes]);
  await db.exec(fs.readFileSync(path.join(R, 'supabase/migrations/20270101160000_gastos_anotar_asistente.sql'), 'utf8'));
  const an = async (o) => { const x = Object.assign({ f: hoy, m: 5000, t: 'santiago', r: 'luz  (edenorte)', ref: null }, o); return (await q('select muse.anotar_gasto($1,$2,$3,$4,$5) j', [x.f, x.m, x.t, x.r, x.ref]))[0].j; };
  let j = await an({ ref: 'REF-1' }); const f = (await q('select * from conta_movimientos'))[0];
  ok(j.ok && f.estado === 'por_confirmar' && f.sucursal === 'Santiago' && f.renglon_equilibrio === 'Luz (Edenorte)' && f.anotado_por === 'Duet' && f.tipo === 'gasto', 'anota por confirmar, con la tienda y el renglón como se llaman', [j, f]);
  j = await an({ ref: ' ref-1 ', m: 99 }); ok(!j.ok && j.repetido, 'la misma referencia no entra dos veces', j);
  j = await an({ ref: 'REF-2' }); ok(j.ok && /otro igual/.test(j.mensaje), 'otra referencia con el mismo monto entra y avisa', j);
  j = await an({ m: 700 }); const j2 = await an({ m: 700 }); ok(j.ok && j2.repetido, 'sin referencia, el pago idéntico no entra dos veces', [j, j2]);
  await q(`update conta_movimientos set estado='descartado' where referencia='REF-1'`); j = await an({ ref: 'REF-1' }); ok(!j.ok && /quitó/.test(j.mensaje), 'lo que el dueño quitó no vuelve', j);
  j = await an({ r: 'Lus' }); ok(!j.ok && j.renglones.length === 1, 'renglón que no existe: dice cuáles hay, sin nómina ni TSS', j);
  for (const [o, t] of [[{ r: 'Nómina de la tienda (sueldos)' }, 'nómina'], [{ r: 'TSS patronal' }, 'TSS'], [{ r: 'Préstamos' }, 'préstamos'], [{ t: 'Tienda X' }, 'tienda desconocida'], [{ m: 0 }, 'monto 0'], [{ m: -5 }, 'monto negativo'], [{ m: 'NaN' }, 'monto NaN'], [{ f: '2099-01-01' }, 'fecha futura'], [{ f: '2020-01-01' }, 'fecha vieja'], [{ t: 'Moca' }, 'renglón de otra tienda']]) { j = await an(o); ok(!j.ok, 'rechaza ' + t, j); }
  j = (await q(`select muse.anotar_gasto($1,100,'Santiago','Luz (Edenorte)',p_mes:=date '2026-12-01') j`, [hoy]))[0].j; ok(!j.ok, '2026 está cerrado', j);
  for (const rol of ['anon', 'authenticated']) { await db.exec('set role ' + rol); let e = ''; try { await an({ ref: 'X' }); } catch (x) { e = x.message; } await db.exec('reset role'); ok(/permission denied/.test(e), rol + ' no puede usar la función', e); }
  ok((await q('select * from muse.ver_gastos()')).length === 3, 'ver_gastos enseña los 3 del mes');
  await db.exec(fs.readFileSync(path.join(R, 'supabase/vuelta-atras/20270101160000_gastos_anotar_asistente.sql'), 'utf8')); ok((await q('select count(*)::int n from conta_movimientos'))[0].n === 3, 'la vuelta atrás no borra pagos');
  console.log(mal ? mal + ' FALLAS' : 'Todo bien'); process.exit(mal ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
