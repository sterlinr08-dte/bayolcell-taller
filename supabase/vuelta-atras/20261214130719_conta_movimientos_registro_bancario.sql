-- Vuelta atrás de 20261214130719_conta_movimientos_registro_bancario.sql
-- OJO: borra lo que se haya escrito en esas 5 columnas. Antes de correrla, publicar conta-equilibrio.js sin la lectura
-- de pagos registrados (o dejar puesto el apagador bc_pe_mov_off), porque la pantalla pide mes_corresponde y renglon_equilibrio.
-- Las 3 categorías solo se borran si ningún movimiento las usa.
alter table public.conta_movimientos drop constraint if exists conta_mov_mes_corresponde_chk;
alter table public.conta_movimientos
  drop column if exists cuenta_origen,
  drop column if exists cuenta_destino,
  drop column if exists referencia,
  drop column if exists mes_corresponde,
  drop column if exists renglon_equilibrio;
comment on column public.conta_movimientos.tipo is null;
delete from public.conta_categorias c
where c.nombre in ('Capital de préstamos', 'Socio (aportes y retiros)', 'Pase entre cuentas propias')
  and c.tipo in ('prestamo', 'socio', 'traspaso')
  and not exists (select 1 from public.conta_movimientos m where m.categoria = c.nombre);
