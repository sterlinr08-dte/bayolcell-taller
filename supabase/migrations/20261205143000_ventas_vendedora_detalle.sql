-- 05-dic-2026 · «Ventas por vendedora» lee la copia de ventas de Info Plus que ya existe (infoplus_ventas, sincronizada cada hora)
-- en vez de consultar Info Plus aparte: así da los mismos números que Punto de equilibrio y las metas (una sola fuente).
-- Una fila por factura, vendedora, tienda y categoría. Las notas de crédito (factura_id 'CN…') vienen en negativo,
-- con la vendedora que Info Plus les pone (misma regla que ventas_diarias_vendedor). Solo administrador.
create or replace function public.ventas_vendedora_detalle(p_ini date, p_fin date)
returns table(factura text, fecha date, codempleado text, codlocalidad int, categoria text, venta numeric, costo numeric)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.app_is_admin() then raise exception 'Sin permiso' using errcode = '42501'; end if;
  if p_fin < p_ini or p_fin - p_ini > 93 then raise exception 'Máximo 3 meses' using errcode = '22023'; end if;
  return query
  select v.factura_id::text, min(v.fecha), coalesce(v.codempleado, '?')::text, v.codlocalidad::int, coalesce(nullif(trim(v.categoria), ''), 'Otros')::text,
    round(sum(case when v.factura_id like 'CN%' then -abs(v.monto_venta) else v.monto_venta end), 2),
    round(sum(case when v.factura_id like 'CN%' then -abs(coalesce(v.monto_costo, 0)) else coalesce(v.monto_costo, 0) end), 2)
  from infoplus_ventas v
  where v.fecha >= p_ini and v.fecha <= p_fin and v.codlocalidad is not null
  group by v.factura_id, v.codempleado, v.codlocalidad, coalesce(nullif(trim(v.categoria), ''), 'Otros');
end $$;
revoke all on function public.ventas_vendedora_detalle(date, date) from public, anon;
grant execute on function public.ventas_vendedora_detalle(date, date) to authenticated, service_role;
