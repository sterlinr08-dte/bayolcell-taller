-- 05-dic-2026 · Dueño: «establecer las metas y enviarle diario a cada vendedor cómo va en su meta por WhatsApp»
-- → «Usar las que ya hay» (Punto de equilibrio) y aviso a la apertura de su tienda.
-- Calcula, para HOY, el avance de la meta de la quincena de cada vendedora con la MISMA regla de conta-equilibrio.js
-- (periodosMeta / vendedoresTienda / quincenaVista), sin crear metas nuevas:
--   · meta del mes de la tienda = conta_equilibrio.variables.meta (mes en curso, por codlocalidad);
--   · meta de la quincena = meta del mes × días hábiles de la quincena ÷ días hábiles del mes
--     (día hábil = no domingo; Navarrete (7) abre domingos);
--   · meta de la vendedora = meta de la quincena × su % (variables.vend_pct; si no hay, su parte de lo vendido el mes anterior
--     en esa tienda; si tampoco, de este mes);
--   · vendido = infoplus_ventas con la suma de ventas_diarias_vendedor (notas de crédito CN restadas) en esa tienda y quincena, hasta ayer;
--   · necesita hoy = (meta − vendido) ÷ días hábiles que quedan en la quincena (hoy incluido).
-- Códigos que no llevan meta (dueño, 07-nov-2026): 750 y 249 (Loribel), 6 (Yves).
-- Teléfono: tecnicos.telefono del empleado enlazado por infoplus_codempleado (activo primero).
create or replace function public.meta_vendedoras_hoy(p_hoy date default (now() at time zone 'America/Santo_Domingo')::date)
returns table(codlocalidad int, codempleado text, nombre text, telefono text, quincena text, meta numeric, vendido numeric,
              avance numeric, ayer numeric, quedan int, necesita_hoy numeric)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_mes date := date_trunc('month', p_hoy)::date;
  v_ult int := extract(day from (v_mes + interval '1 month - 1 day'))::int;
  v_q1 boolean := extract(day from p_hoy) <= 15;
  v_ini date; v_fin date; t record;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or public.app_is_admin()) then
    raise exception 'Sin permiso' using errcode = '42501';
  end if;
  v_ini := case when v_q1 then v_mes else v_mes + 15 end;
  v_fin := case when v_q1 then v_mes + 14 else v_mes + v_ult - 1 end;
  for t in select x.cod, x.dom from (values (1, false), (4, false), (7, true)) as x(cod, dom) loop
    return query
    with eq as (
      select (e.variables->>'meta')::numeric as meta_mes, e.variables->'vend_pct' as vp
      from conta_equilibrio e where e.mes = v_mes and e.codlocalidad = t.cod limit 1
    ),
    dias as (
      select d::date as d, (extract(dow from d) <> 0 or t.dom) as habil
      from generate_series(v_mes, v_mes + v_ult - 1, interval '1 day') d
    ),
    dd as (
      select count(*) filter (where habil) as mes_h,
             count(*) filter (where habil and d between v_ini and v_fin) as q_h,
             count(*) filter (where habil and d between greatest(v_ini, p_hoy) and v_fin) as quedan_h
      from dias
    ),
    diario as (
      -- Misma suma que ventas_diarias_vendedor (que exige permiso de Contabilidad y no sirve con service_role).
      select v.fecha, v.codempleado as emp, sum(case when v.factura_id like 'CN%' then -v.monto_venta else v.monto_venta end) as venta
      from infoplus_ventas v
      where v.fecha >= (v_mes - interval '1 month')::date and v.fecha < p_hoy and v.codlocalidad = t.cod
        and v.codempleado is not null and v.codempleado not in ('750', '249', '6')
      group by 1, 2
    ),
    emps as (
      select emp,
             sum(case when fecha < v_mes then venta else 0 end) as ant,
             sum(case when fecha >= v_mes then venta else 0 end) as act
      from diario group by emp
    ),
    lista as (
      select coalesce(e.emp, k.key) as emp, coalesce(e.ant, 0) as ant, coalesce(e.act, 0) as act, (k.value)::text as vp_txt
      from emps e full join (select key, value from eq, jsonb_each_text(coalesce(eq.vp, '{}'::jsonb))) k on k.key = e.emp
      where coalesce(e.emp, k.key) not in ('750', '249', '6')
    ),
    tot as (select sum(greatest(ant, 0)) ta, sum(greatest(act, 0)) tc, count(*) n from lista),
    pct as (
      select l.emp,
        case when (select vp from eq) is not null then coalesce(nullif(l.vp_txt, '')::numeric, 0)
             when tot.ta > 0 then greatest(l.ant, 0) / tot.ta * 100
             when tot.tc > 0 then greatest(l.act, 0) / tot.tc * 100
             else 100.0 / nullif(tot.n, 0) end as p,
        ((select vp from eq) is not null and l.vp_txt is not null) as guardado, l.ant, l.act
      from lista l, tot
    )
    select z.cod, z.emp, z.nom, z.tel, z.q, z.mt, z.vd, round(z.vd / nullif(z.mt, 0), 4), z.ay, z.qd,
           round(greatest(z.mt - z.vd, 0) / nullif(z.qd, 0), 2)
    from (
      select t.cod, p.emp,
        (select tc.nombre::text from tecnicos tc where tc.infoplus_codempleado = p.emp order by tc.activo desc nulls last limit 1) as nom,
        (select nullif(tc.telefono, '')::text from tecnicos tc where tc.infoplus_codempleado = p.emp order by tc.activo desc nulls last limit 1) as tel,
        case when v_q1 then '1 al 15' else '16 al ' || v_ult end as q,
        round(eq.meta_mes * dd.q_h / nullif(dd.mes_h, 0) * p.p / 100, 2) as mt,
        coalesce((select sum(dr.venta) from diario dr where dr.emp = p.emp and dr.fecha between v_ini and least(v_fin, p_hoy - 1)), 0) as vd,
        coalesce((select sum(dr.venta) from diario dr where dr.emp = p.emp and dr.fecha = p_hoy - 1), 0) as ay,
        dd.quedan_h::int as qd
      from pct p, eq, dd
      where eq.meta_mes > 0 and p.p > 0
        and (case when eq.vp is not null then (p.guardado or p.act > 0) else (p.ant > 0 or p.act > 0) end)
    ) z;
  end loop;
end $$;
revoke all on function public.meta_vendedoras_hoy(date) from public, anon;
grant execute on function public.meta_vendedoras_hoy(date) to authenticated, service_role;
