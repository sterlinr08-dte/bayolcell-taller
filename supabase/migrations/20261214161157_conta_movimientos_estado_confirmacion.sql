-- Aditivo: estado de confirmación, quién lo anotó y comprobante en conta_movimientos.
-- No cambia ni borra nada de lo que existe. La tabla está vacía al aplicar.
alter table public.conta_movimientos
  add column if not exists estado text not null default 'por_confirmar',
  add column if not exists anotado_por text,
  add column if not exists comprobante text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'conta_mov_estado_chk' and conrelid = 'public.conta_movimientos'::regclass) then
    alter table public.conta_movimientos
      add constraint conta_mov_estado_chk check (estado in ('por_confirmar', 'confirmado'));
  end if;
end $$;

comment on column public.conta_movimientos.estado is
  'por_confirmar o confirmado. Todo entra como por_confirmar. El punto de equilibrio suma solo lo confirmado.';
comment on column public.conta_movimientos.anotado_por is
  'Quién anotó el movimiento, en texto (por ejemplo el nombre de la persona o del asistente). Informativo.';
comment on column public.conta_movimientos.comprobante is
  'Ruta de la foto o PDF de la factura dentro del almacén privado conta-comprobantes. No es un enlace público.';
