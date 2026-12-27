-- 27-dic-2026 (dueño: «hazme eso híper smart»). Lo que más se vende en una tienda y qué se lleva junto, para la ventana «Buscar artículo»
-- de Factura. Solo devuelve CÓDIGOS: ni montos, ni costos, ni clientes. Lee infoplus_ventas (90 días) y no escribe nada.
create or replace function public.factura_sugeridos(p_tienda integer default 7)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $$
declare r jsonb;
begin
  if not public.app_actor_tiene_permiso('ventas_facturar') then raise exception 'Sin permiso' using errcode = '42501'; end if;
  with v as (
    select distinct x.factura_id f, x.producto_id p, upper(split_part(trim(a.descripcion), ' ', 1)) g
    from infoplus_ventas x join infoplus_articulos a on a.codigo::text = x.producto_id
    where x.codlocalidad = p_tienda and x.fecha >= current_date - 90 and x.factura_id not like 'CN%'
      and x.producto_id not in ('1121', '1161', '1186', '1187')
  ), top as (select p, count(*) n from v group by p order by n desc, p limit 80),
  par as (select x.p a, y.p b, count(*) n from v x join v y on y.f = x.f and y.p <> x.p and y.g <> 'CELULAR' group by 1, 2 having count(*) >= 2),
  pg as (select x.g a, y.p b, count(distinct x.f) n from v x join v y on y.f = x.f and y.g <> x.g and y.g <> 'CELULAR' group by 1, 2 having count(distinct x.f) >= 3),
  pr as (select a, jsonb_agg(b order by n desc, b) l from (select *, row_number() over (partition by a order by n desc, b) k from par) q where k <= 8 group by a),
  gr as (select a, jsonb_agg(b order by n desc, b) l from (select *, row_number() over (partition by a order by n desc, b) k from pg) q where k <= 8 group by a)
  select jsonb_build_object('top', (select coalesce(jsonb_agg(p order by n desc, p), '[]') from top),
    'con', (select coalesce(jsonb_object_agg(a, l), '{}') from pr), 'grupo', (select coalesce(jsonb_object_agg(a, l), '{}') from gr)) into r;
  return r;
end $$;
revoke all on function public.factura_sugeridos(integer) from public, anon;
grant execute on function public.factura_sugeridos(integer) to authenticated;
