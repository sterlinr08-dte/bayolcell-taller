-- 11-dic-2026 · Dueño: meta por vendedora «por ganancia» (Punto de equilibrio, conta-equilibrio.js).
-- SOLO LECTURA. Venta y costo por tienda y vendedora en un rango, con las devoluciones (CN) en negativo en venta Y costo
-- (misma convención que ventas_diarias_vendedor y estado_mensual_cat). Mismo permiso: app_puede_contabilidad().
-- No reemplaza ventas_diarias_vendedor.
create or replace function public.contribucion_vendedor(p_ini date, p_fin date)
returns table(codlocalidad integer, codempleado text, venta numeric, costo numeric)
language plpgsql stable security definer set search_path to 'public' as $function$
begin
  if not public.app_puede_contabilidad() then raise exception 'Sin permiso de Contabilidad' using errcode = '42501'; end if;
  return query
  select v.codlocalidad::int, coalesce(v.codempleado, '?')::text,
    round(sum(case when v.factura_id like 'CN%' then -v.monto_venta else v.monto_venta end), 2)::numeric,
    round(sum(case when v.factura_id like 'CN%' then -coalesce(v.monto_costo, 0) else coalesce(v.monto_costo, 0) end), 2)::numeric
  from infoplus_ventas v
  where v.fecha >= p_ini and v.fecha < p_fin and v.codlocalidad is not null
  group by 1, 2
  order by 1, 2;
end $function$;

revoke all on function public.contribucion_vendedor(date, date) from public, anon;
grant execute on function public.contribucion_vendedor(date, date) to authenticated;
