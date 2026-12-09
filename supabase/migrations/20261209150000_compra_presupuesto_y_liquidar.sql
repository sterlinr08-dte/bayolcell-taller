-- 09-dic-2026 · Dueño: «D. Compra con presupuesto» y «F. Liquidar lo parado» (Estadísticas, solo el dueño).
-- SOLO LECTURA: leen las copias infoplus_ventas e infoplus_articulos. No cambian nada en Info Plus.
-- Decisiones del dueño (09-dic): prioridad = lo que más se vende; cobertura 30 días; piso de la oferta = el costo exacto;
-- en liquidar NO entran las piezas de reparación.
-- No reemplazan stats_reposicion ni stats_sin_rotacion (siguen igual en la pantalla de hoy).

-- D. Lo que falta en cada tienda (ventas de ESA tienda contra SU almacén) + lo que sobra en las demás para pasarlo.
-- El reparto del presupuesto se hace en la pantalla (por unidades, sin pasarse del presupuesto).
create or replace function public.stats_compra_presupuesto(p_dias integer default 30, p_cobertura integer default 30)
returns json language sql stable security definer set search_path to 'public' as $$
  with tiendas(loc, alm) as (values (1,'1'), (4,'4'), (7,'7')),
  v as (
    select producto_id, codlocalidad as loc, sum(cantidad) as vendidos
    from infoplus_ventas
    where fecha >= current_date - p_dias and producto_id is not null
      and coalesce(upper(categoria),'') <> 'TALLER' and codlocalidad in (1,4,7)
    group by 1, 2
  ),
  n as (
    select v.producto_id, v.loc, v.vendidos, a.descripcion, coalesce(a.costo,0) as costo,
      coalesce((a.existencias->>t.alm)::numeric, 0) as stock,
      ceil(v.vendidos::numeric / nullif(p_dias,0) * p_cobertura) as necesita
    from v join tiendas t on t.loc = v.loc join infoplus_articulos a on a.codigo = v.producto_id
  ),
  falta as (
    select *, greatest(0, necesita - stock) as faltan from n where necesita - stock > 0
  ),
  -- Sobrante por almacén de venta (1, 4, 7) y el 2do Nivel (5, sin ventas propias): existencia − lo que esa tienda necesita.
  sobra as (
    select a.codigo, e.key as alm,
      e.value::numeric - coalesce((select n2.necesita from n n2 where n2.producto_id = a.codigo and n2.loc::text = e.key), 0) as sobrante
    from infoplus_articulos a, jsonb_each_text(coalesce(a.existencias,'{}'::jsonb)) e
    where e.key in ('1','4','5','7') and a.codigo in (select producto_id from falta)
  )
  select case when auth.uid() is distinct from '07931139-ec81-4fb5-a016-0aecaf885664'::uuid
    then json_build_object('error','no_autorizado')
    else json_build_object(
      'dias', p_dias, 'cobertura', p_cobertura,
      'items', (select coalesce(json_agg(x order by x.vendidos desc, x.producto_id), '[]'::json) from (
        select f.producto_id, f.descripcion, f.loc, f.vendidos, f.stock, f.necesita, f.faltan, f.costo,
          (select coalesce(json_object_agg(s.alm, s.sobrante), '{}'::json) from sobra s
             where s.codigo = f.producto_id and s.sobrante > 0 and s.alm <> f.loc::text) as sobra_en
        from falta f) x)
    ) end;
$$;

-- F. Mercancía de venta sin venderse en p_dias, en los almacenes de venta (1 Santiago, 4 Moca, 5 2do Nivel, 7 Navarrete).
-- Fuera: Garantía (3), Taller (6) y las piezas de reparación. Oferta sugerida según el tiempo parado, nunca debajo del costo.
create or replace function public.stats_liquidar_parado(p_dias integer default 90, p_lim integer default 300)
returns json language sql stable security definer set search_path to 'public' as $$
  with cat as (
    select producto_id, mode() within group (order by categoria) as cat, max(fecha) as ultima_venta
    from infoplus_ventas where producto_id is not null group by 1
  ),
  base as (
    select a.codigo, a.descripcion, coalesce(a.costo,0) as costo,
      coalesce(nullif(a.niveles->>'1','')::numeric, a.precio, 0) as precio,
      nullif(a.niveles_min->>'1','')::numeric as minimo,
      (select coalesce(sum(e.value::numeric),0) from jsonb_each_text(coalesce(a.existencias,'{}'::jsonb)) e
         where e.key in ('1','4','5','7') and e.value::numeric > 0) as stock,
      (select coalesce(json_object_agg(e.key, e.value::numeric), '{}'::json) from jsonb_each_text(coalesce(a.existencias,'{}'::jsonb)) e
         where e.key in ('1','4','5','7') and e.value::numeric > 0) as donde,
      c.ultima_venta, c.cat,
      split_part(upper(trim(coalesce(a.descripcion,''))), ' ', 1) as palabra
    from infoplus_articulos a left join cat c on c.producto_id = a.codigo
  ),
  parado as (
    select b.*, case when b.ultima_venta is null then null else current_date - b.ultima_venta end as dias_parado
    from base b
    where b.stock > 0
      and (b.ultima_venta is null or b.ultima_venta < current_date - p_dias)
      and b.palabra not in ('PANTALLA','PANTALLAS','PANT','TAPA','FLEX','BATERIA','HOUSING','TOUCH','PLOG','MARCO','BISEL',
                            'MICA','LENTE','CAMARA','CRISTAL','BOTON','TORNILLOS','KIT','LAMINA')
      and not (coalesce(b.cat,'') in ('PIEZAS','TALLER') and b.palabra <> 'CELULAR')
  ),
  oferta as (
    select p.*,
      case when p.dias_parado is null or p.dias_parado >= 365 then 30 when p.dias_parado >= 180 then 20 else 10 end as desc_pct
    from parado p
  ),
  calc as (
    select o.*,
      case when o.costo <= 0 or o.precio <= 0 then null
           else greatest(ceil(o.costo), floor(o.precio * (100 - o.desc_pct) / 100.0 / 5) * 5) end as precio_oferta
    from oferta o
  )
  select case when auth.uid() is distinct from '07931139-ec81-4fb5-a016-0aecaf885664'::uuid
    then json_build_object('error','no_autorizado')
    else json_build_object(
      'dias', p_dias,
      'total', (select count(*) from calc),
      'valor_costo', (select coalesce(round(sum(stock * costo)),0) from calc),
      'sin_costo', (select count(*) from calc where costo <= 0 or precio <= 0),
      'items', (select coalesce(json_agg(x), '[]'::json) from (
        select codigo, descripcion, costo, precio, minimo, stock, donde, ultima_venta, dias_parado, desc_pct, precio_oferta,
          (precio_oferta is not null and precio_oferta >= precio) as ya_al_costo
        from calc order by stock * costo desc limit p_lim) x)
    ) end;
$$;

-- Permisos: los de siempre (authenticated/anon ejecutan); el candado es el dueño dentro de la función (is distinct from: sin sesión = no_autorizado).
