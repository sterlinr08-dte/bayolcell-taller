-- 14-dic-2026 · El dueño eligió «opción 1»: conta_movimientos como registro único de los movimientos bancarios,
-- y que el Punto de equilibrio lea de aquí. SOLO AGREGA: no cambia ni borra nada de lo que existe.
-- Ninguna pantalla lee estas columnas todavía; lo que guarda «Registrar gasto» sigue igual (quedan en null).
alter table public.conta_movimientos
  add column if not exists cuenta_origen text,
  add column if not exists cuenta_destino text,
  add column if not exists referencia text,
  add column if not exists mes_corresponde date,
  add column if not exists renglon_equilibrio text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'conta_mov_mes_corresponde_chk') then
    alter table public.conta_movimientos
      add constraint conta_mov_mes_corresponde_chk
      check (mes_corresponde is null or extract(day from mes_corresponde) = 1);
  end if;
end $$;

comment on column public.conta_movimientos.cuenta_origen is 'Cuenta de donde salió el dinero (banco y terminación, como la muestra el banco).';
comment on column public.conta_movimientos.cuenta_destino is 'Cuenta o beneficiario que recibió el dinero (terminación enmascarada si es cuenta).';
comment on column public.conta_movimientos.referencia is 'Referencia del banco para ese movimiento. Sirve para no cargar el mismo movimiento dos veces.';
comment on column public.conta_movimientos.mes_corresponde is 'Mes al que pertenece el gasto (día 1). Null = el mes de la fecha de pago. Un gasto pagado en un mes puede ser del anterior.';
comment on column public.conta_movimientos.renglon_equilibrio is 'Renglón del Punto de equilibrio que alimenta este movimiento (concepto). Solo para tipo gasto. Aún no lo lee ninguna pantalla.';
comment on column public.conta_movimientos.tipo is 'gasto | compra | ingreso | prestamo | socio | traspaso. Solo «gasto» cuenta como gasto en reportes y en el Punto de equilibrio.';

-- Categorías nuevas con tipo propio: no salen en «Registrar gasto» (que solo lista tipo gasto) ni cuentan como gasto.
insert into public.conta_categorias (nombre, tipo, orden)
select v.nombre, v.tipo, v.orden
from (values
  ('Capital de préstamos', 'prestamo', 10),
  ('Socio (aportes y retiros)', 'socio', 10),
  ('Pase entre cuentas propias', 'traspaso', 10)
) as v(nombre, tipo, orden)
where not exists (select 1 from public.conta_categorias c where c.nombre = v.nombre);
