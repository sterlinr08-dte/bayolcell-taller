-- 26-dic-2026 · Conteo de billetes de la caja, guardado solo en el taller (dueño: «En el taller no necesito que se guarde en Infoplus»).
-- APLICADA el 26-dic-2026 («Si»). Cada conteo es una fila nueva: contar otra vez no borra el anterior. Lo único que se agrega después es el motivo.
-- Sin políticas: solo la función infoplus-arqueo (service role) lee y escribe.
create table if not exists public.caja_conteos (
  id uuid primary key default gen_random_uuid(),
  clave text not null unique,                 -- nace en la pantalla: repetir el envío no duplica el conteo
  fecha date not null,                        -- día de RD, lo pone el servidor
  codlocalidad integer not null check (codlocalidad in (1, 4, 7)),
  billetes jsonb not null,                    -- [{den, cant}]
  total numeric(12,2) not null check (total > 0),
  motivo text,
  motivo_por text,
  contado_por_tipo text not null,
  contado_por_id uuid,
  contado_por_nombre text,
  creado_en timestamptz not null default now()
);
create index if not exists caja_conteos_dia on public.caja_conteos (fecha desc, codlocalidad, creado_en desc);
alter table public.caja_conteos enable row level security;
revoke all on public.caja_conteos from anon, authenticated;
