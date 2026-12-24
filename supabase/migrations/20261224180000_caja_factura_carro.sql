-- 24-dic-2026 · Pantalla Factura: también se anota si cambió la cantidad, se quitó un artículo de la prefactura o se dio descuento.
-- Solo amplía la lista de valores permitidos. No toca ninguna fila.
alter table public.caja_factura_cambios drop constraint if exists caja_factura_cambios_campo_check;
alter table public.caja_factura_cambios add constraint caja_factura_cambios_campo_check check (campo in ('precio','nivel','articulo','cantidad','quitado','descuento'));
