-- Vuelta atrás de 20261214161157_conta_movimientos_estado_confirmacion.sql
-- OJO: borra lo que se haya escrito en esas 3 columnas (incluido qué pagos estaban confirmados). Antes de correrla,
-- publicar conta-equilibrio.js sin la lectura de pagos registrados (o dejar puesto el apagador bc_pe_mov_off),
-- porque la pantalla pide estado y anotado_por.
alter table public.conta_movimientos drop constraint if exists conta_mov_estado_chk;
alter table public.conta_movimientos
  drop column if exists estado,
  drop column if exists anotado_por,
  drop column if exists comprobante;
