-- 24-dic-2026 · Auditoría de Facturar y Arqueo (dueño: «Pásalas todas»). SIN APLICAR hasta su «Publícalo».
-- Va junto con 20261201030000_caja_reabrir_cuadre.sql (reabrir un cuadre), que tampoco está aplicada.
-- Orden al publicar: primero estas dos migraciones, después las funciones (infoplus-factura-enviar ya guarda `ticket`).

-- 1) Foto del ticket, para reimprimir y para resolver una factura en duda. Sin costos.
alter table public.caja_facturas add column if not exists ticket jsonb;

-- 2) Facturas con fecha atrasada. Info Plus no da la hora en que se hizo una factura, pero numera seguido para todas las
--    tiendas: si las 20 facturas vecinas en número son de un día posterior, esa factura se hizo después y se le puso
--    fecha vieja. `hecha` es la fecha del medio de esas vecinas (aproximada). Se piden al menos 6 con número menor y fecha
--    posterior, para no marcar las últimas del día ni por culpa de una sola factura con fecha adelantada.
--    Comprobado el 24-dic-2026: CO00101495, CO00101531 y CO00101574 (Navarrete, 21-dic). Solo facturas de contado (CO).
create or replace function public.caja_facturas_atrasadas(p_desde date, p_hasta date, p_loc integer default null)
returns table (factura text, codlocalidad integer, fecha date, monto numeric, hecha date)
language sql stable security definer set search_path = public
as $$
  with f as (
    select v.factura_id, v.codlocalidad, max(v.fecha) fecha, sum(v.monto_venta) monto, substring(v.factura_id from '^CO0*([0-9]+)$')::bigint num
    from public.infoplus_ventas v where v.fecha >= p_desde - 10 and v.factura_id ~ '^CO[0-9]+$' group by 1, 2
  ), o as (
    select f.*, row_number() over (order by num) rn, max(f.fecha) over (order by num rows between unbounded preceding and 1 preceding) previa from f
  ), c as (
    select * from o where o.previa > o.fecha and o.fecha between p_desde and p_hasta and (p_loc is null or o.codlocalidad = p_loc)
  ), r as (
    select c.*, (select percentile_disc(0.5) within group (order by y.fecha) from o y where y.rn between c.rn - 10 and c.rn + 10 and y.rn <> c.rn) hecha,
      (select count(*) from o y where y.num < c.num and y.fecha > c.fecha) menores from c
  )
  select r.factura_id, r.codlocalidad, r.fecha, r.monto, r.hecha from r where r.hecha > r.fecha and r.menores >= 6 order by r.fecha desc, r.num;
$$;
revoke all on function public.caja_facturas_atrasadas(date, date, integer) from public, anon, authenticated;
grant execute on function public.caja_facturas_atrasadas(date, date, integer) to service_role;
