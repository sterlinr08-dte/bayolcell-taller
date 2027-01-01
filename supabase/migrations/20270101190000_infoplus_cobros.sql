-- 01-ene-2027 · Dueño: «Sí, pásaselo» (que el taller guarde cada noche los cobros de ventas a crédito). SIN APLICAR: necesita su «Publícalo».
-- Copia de api/ingreso para la base de «Ventas por vendedora». La llena infoplus-cobros-sync. La pantalla no cambia.
create table public.infoplus_cobros (
  id bigint generated always as identity primary key,
  recibo text not null default '', factura text not null default '', fecha date not null,
  vendedora_ip text not null default '',   -- la que manda Info Plus cuando es una sola; la que vendió se busca al leer
  cobradora text not null default '', modo text not null default '', moneda text not null default '',
  monto numeric(14,2) not null, leido_en timestamptz not null default now());
create index infoplus_cobros_fecha on public.infoplus_cobros (fecha);
create index infoplus_cobros_recibo on public.infoplus_cobros (recibo) where recibo <> '';
create table public.infoplus_cobros_log (
  id bigint generated always as identity primary key, creado_en timestamptz not null default now(),
  ok boolean not null, desde date, hasta date, recibos int, monto numeric(14,2),
  quitados int not null default 0, monto_quitado numeric(14,2) not null default 0, error text);
alter table public.infoplus_cobros enable row level security;
alter table public.infoplus_cobros_log enable row level security;
revoke all on public.infoplus_cobros, public.infoplus_cobros_log from public, anon, authenticated;
grant select on public.infoplus_cobros, public.infoplus_cobros_log to authenticated;
grant select, insert, delete on public.infoplus_cobros to service_role;
grant select, insert on public.infoplus_cobros_log to service_role;
create policy infoplus_cobros_contab on public.infoplus_cobros for select to authenticated using ((select public.app_puede_contabilidad()));
create policy infoplus_cobros_log_contab on public.infoplus_cobros_log for select to authenticated using ((select public.app_puede_contabilidad()));

-- Cambia la copia del rango completo y lo anota, todo o nada. Si Info Plus vino vacío o le faltan cobros que ya estaban
-- (más del 10 %, o un día con 3 o más que queda en cero), no toca nada. Un recibo que cambió de fecha no queda dos veces.
create function public.infoplus_cobros_guardar(p_desde date, p_hasta date, p_filas jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare v_antes int; v_ahora int; v_monto numeric; v_quit int; v_mquit numeric; v_dia date;
begin
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 93 then raise exception 'Rango no válido'; end if;
  perform pg_advisory_xact_lock(hashtext('infoplus_cobros'));
  create temp table _cobros on commit drop as
    select coalesce(f.recibo, '') recibo, coalesce(f.factura, '') factura, f.fecha, coalesce(f.vendedora, '') vendedora, coalesce(f.cobradora, '') cobradora,
      coalesce(f.modo, '') modo, coalesce(f.moneda, '') moneda, f.monto
    from jsonb_to_recordset(p_filas) f(recibo text, factura text, fecha date, vendedora text, cobradora text, modo text, moneda text, monto numeric);
  if exists (select 1 from _cobros c where c.fecha is null or c.monto is null or c.fecha < p_desde or c.fecha > p_hasta) then raise exception 'Cobros fuera del rango'; end if;
  -- Un cobro = su número de recibo; los que vienen sin número cuentan uno por uno.
  select count(distinct c.recibo) filter (where c.recibo <> '') + count(*) filter (where c.recibo = ''), coalesce(sum(c.monto), 0) into v_ahora, v_monto from _cobros c;
  if v_ahora = 0 then raise exception 'Info Plus vino sin cobros'; end if;
  select count(distinct k.recibo) filter (where k.recibo <> '') + count(*) filter (where k.recibo = '') into v_antes from public.infoplus_cobros k where k.fecha between p_desde and p_hasta;
  select count(distinct k.recibo), coalesce(sum(k.monto), 0) into v_quit, v_mquit from public.infoplus_cobros k
   where k.fecha between p_desde and p_hasta and k.recibo <> '' and not exists (select 1 from _cobros c where c.recibo = k.recibo);
  v_quit := v_quit + greatest(0, (select count(*) from public.infoplus_cobros k where k.fecha between p_desde and p_hasta and k.recibo = '') - (select count(*) from _cobros c where c.recibo = ''));
  if v_quit > 3 and v_quit > v_antes * 0.1 then raise exception 'Faltan % de % cobros que ya estaban', v_quit, v_antes; end if;
  select k.fecha into v_dia from public.infoplus_cobros k where k.fecha between p_desde and p_hasta and not exists (select 1 from _cobros c where c.fecha = k.fecha)
   group by k.fecha having count(distinct k.recibo) filter (where k.recibo <> '') + count(*) filter (where k.recibo = '') >= 3 order by 1 limit 1;
  if v_dia is not null then raise exception 'El % quedó sin cobros y tenía', v_dia; end if;
  delete from public.infoplus_cobros k where k.fecha between p_desde and p_hasta or (k.recibo <> '' and k.recibo in (select c.recibo from _cobros c));
  insert into public.infoplus_cobros (recibo, factura, fecha, vendedora_ip, cobradora, modo, moneda, monto)
    select c.recibo, c.factura, c.fecha, c.vendedora, c.cobradora, c.modo, c.moneda, c.monto from _cobros c;
  insert into public.infoplus_cobros_log (ok, desde, hasta, recibos, monto, quitados, monto_quitado) values (true, p_desde, p_hasta, v_ahora, v_monto, v_quit, v_mquit);
  drop table _cobros;
  return jsonb_build_object('ok', true, 'desde', p_desde, 'hasta', p_hasta, 'recibos', v_ahora, 'monto', v_monto, 'quitados', v_quit);
end $$;
revoke all on function public.infoplus_cobros_guardar(date, date, jsonb) from public, anon, authenticated;
grant execute on function public.infoplus_cobros_guardar(date, date, jsonb) to service_role;

-- La misma cuenta de la pantalla: contado (CO) − devoluciones de contado (CNCO) + cobros, a la vendedora que VENDIÓ.
-- Si falta un día por leer, los cobros y la base salen vacíos, nunca en RD$ 0. Un día vale si se leyó cuando ya había terminado.
-- «leido_en» es la lectura buena más vieja que sostiene el período; si las lecturas de noche están fallando, lo dice.
create function muse.ver_vendedoras(p_desde date, p_hasta date)
returns table (codigo text, vendedora text, contado numeric, devoluciones numeric, cobros numeric, recibos int, base numeric, pct numeric, comision numeric, leido_en timestamptz, situacion text)
language plpgsql stable set search_path = '' as $$
#variable_conflict use_column
declare v_faltan int; v_pct numeric; v_leido timestamptz; v_sit text;
begin
  if p_desde is null or p_hasta is null or p_hasta < p_desde or p_hasta - p_desde > 93 then raise exception 'Máximo 3 meses'; end if;
  select count(*) filter (where u.en is null), min(u.en) into v_faltan, v_leido from generate_series(p_desde, p_hasta, interval '1 day') d
   left join lateral (select max(l.creado_en) en from public.infoplus_cobros_log l where l.ok and d::date between l.desde and l.hasta
     and (l.creado_en at time zone 'America/Santo_Domingo')::date > d::date) u on true;
  v_sit := case when v_faltan > 0 then 'Faltan ' || v_faltan || ' días por leer'
    when v_leido < now() - interval '30 hours' and p_hasta > (now() at time zone 'America/Santo_Domingo')::date - 39 then 'Copia vieja: la lectura de noche está fallando' else 'Completo' end;
  select c.pct into v_pct from public.vendedoras_comision c where c.mes = date_trunc('month', p_desde)::date;
  return query
  with ven as (
    select coalesce(v.codempleado, '?') c,
      sum(case when v.factura_id like 'CO%' then v.monto_venta else 0 end) contado,
      sum(case when v.factura_id like 'CNCO%' then abs(v.monto_venta) else 0 end) dev
    from public.infoplus_ventas v where v.fecha between p_desde and p_hasta and v.codlocalidad is not null and (v.factura_id like 'CO%' or v.factura_id like 'CNCO%') group by 1),
  due as (select v.factura_id f, max(v.codempleado) c from public.infoplus_ventas v
    where v.factura_id in (select k.factura from public.infoplus_cobros k where k.fecha between p_desde and p_hasta) and v.codempleado <> '' group by 1),
  cob as (select coalesce(d.c, k.vendedora_ip) c, sum(k.monto) monto, count(distinct k.recibo)::int n
    from public.infoplus_cobros k left join due d on d.f = k.factura where k.fecha between p_desde and p_hasta group by 1),
  jun as (select coalesce(a.c, b.c) c, coalesce(a.contado, 0) contado, coalesce(a.dev, 0) dev, coalesce(b.monto, 0) monto, coalesce(b.n, 0) n from ven a full join cob b on a.c = b.c),
  tod as (select 0 o, j.c, j.contado, j.dev, j.monto, j.n, case when j.c <> '' then (j.contado - j.dev + j.monto) * v_pct / 100 end com from jun j
    union all select 1, null, coalesce(sum(j.contado), 0), coalesce(sum(j.dev), 0), coalesce(sum(j.monto), 0),
      (select count(distinct k.recibo) from public.infoplus_cobros k where k.fecha between p_desde and p_hasta)::int, sum(case when j.c <> '' then (j.contado - j.dev + j.monto) * v_pct / 100 end) from jun j)
  select t.c,
    case when t.o = 1 then 'TOTAL' when t.c = '' then 'Sin vendedora' else coalesce(
      (select e.nombre from public.tecnicos e where e.infoplus_codempleado::text = t.c order by e.activo desc nulls last limit 1),
      (select e.nombre from muse.empleados e where e.codigo = t.c), 'Código ' || t.c) end,
    round(t.contado, 2), round(t.dev, 2),
    case when v_faltan = 0 then round(t.monto, 2) end, case when v_faltan = 0 then t.n end,
    case when v_faltan = 0 then round(t.contado - t.dev + t.monto, 2) end, v_pct,
    case when v_faltan = 0 then round(t.com, 2) end, v_leido, v_sit
  from tod t order by t.o, t.contado - t.dev + t.monto desc;
end $$;
revoke all on function muse.ver_vendedoras(date, date) from public;
grant execute on function muse.ver_vendedoras(date, date) to supabase_read_only_user;
