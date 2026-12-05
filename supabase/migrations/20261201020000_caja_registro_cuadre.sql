-- 01-dic-2026 · Pasos 2 y 3 del plan de caja (dueño: «Ok, empieza el paso 2 y 3»; eligió «A · todo listo, envío apagado»
-- y «A · reparto al cerrar»).
--
-- caja_facturas + caja_factura_pagos: registro de cada factura que el taller ENVÍE a Info Plus, con sus formas de pago,
--   el banco y la referencia de cada transferencia. El índice único parcial es el BLOQUEO: una prefactura no puede tener
--   dos envíos vivos (enviando, enviada o dudosa). «dudosa» = Info Plus no contestó claro (tiempo agotado o error 5xx):
--   se queda bloqueada hasta revisarla a mano, porque la API no puede anular.
-- caja_cuadres: foto del cuadre diario al cerrarlo, con los nombres de la pestaña «Detalle» de Info Plus
--   (regla del dueño 30-nov-2026: «ese cuadre tiene que cerrar con el formato de Info Plus») y el reparto por banco.
--
-- Sin políticas: solo las funciones del servidor (service role) leen y escriben. El navegador nunca toca estas tablas.

create table if not exists public.caja_facturas (
  id uuid primary key default gen_random_uuid(),
  codprefactura text not null,
  codlocalidad integer not null,
  fecha date not null,
  estado text not null check (estado in ('enviando', 'enviada', 'dudosa', 'rechazada', 'anulada')),
  total numeric(12,2) not null check (total > 0),
  vendedor_cod text,
  cajera_tipo text,
  cajera_id uuid,
  cajera_nombre text,
  codfactura text,
  ncf text,
  respuesta jsonb,
  error text,
  creado_en timestamptz not null default now(),
  enviado_en timestamptz,
  actualizado_en timestamptz not null default now()
);
create unique index if not exists caja_facturas_bloqueo on public.caja_facturas (codprefactura)
  where estado in ('enviando', 'enviada', 'dudosa');
create index if not exists caja_facturas_dia on public.caja_facturas (codlocalidad, fecha);

create table if not exists public.caja_factura_pagos (
  id uuid primary key default gen_random_uuid(),
  factura_id uuid not null references public.caja_facturas(id) on delete cascade,
  orden smallint not null,
  forma text not null check (forma in ('efectivo', 'tarjeta', 'transferencia', 'equipo')),
  codformadepago integer not null,
  monto numeric(12,2) not null check (monto > 0),
  cuenta_ult4 text,
  banco text,
  referencia text,
  detalle text
);
create index if not exists caja_factura_pagos_factura on public.caja_factura_pagos (factura_id);
-- No es único a propósito: una misma transferencia puede pagar dos prefacturas. El envío avisa si se repite.
create index if not exists caja_factura_pagos_ref on public.caja_factura_pagos (cuenta_ult4, referencia) where forma = 'transferencia';

create table if not exists public.caja_cuadres (
  id uuid primary key default gen_random_uuid(),
  codarqueo text not null unique,
  fecha date not null,
  codlocalidad integer not null,
  tienda text not null,
  -- Dinero (pestaña «Dinero» de Info Plus)
  efectivo numeric(12,2) not null,            -- contado en billetes
  efectivo_sistema numeric(12,2) not null,    -- «venta» de Info Plus (lo que esperaba el sistema)
  transferencia numeric(12,2) not null,
  tarjeta numeric(12,2) not null,
  total_cheques numeric(12,2) not null,
  fondo_caja numeric(12,2) not null,
  promocion numeric(12,2) not null,
  total numeric(12,2) not null,
  -- Detalle (pestaña «Detalle» de Info Plus)
  factura_contado numeric(12,2) not null,
  factura_credito numeric(12,2) not null,
  cobros numeric(12,2) not null,
  total_dsv numeric(12,2) not null,
  desembolsos numeric(12,2) not null,
  total_ing_general numeric(12,2) not null,
  total_venta_general numeric(12,2) not null,
  sobrante numeric(12,2) not null,            -- negativo = faltante
  -- Depósito
  efectivo_depositar numeric(12,2) not null,
  banco_reparto jsonb not null default '[]'::jsonb,   -- [{cuenta, etiqueta, monto}] repartido por la cajera
  arqueo_info_plus jsonb not null,                    -- copia de lo leído al cerrar, para avisar si Info Plus lo cambia
  nota text,
  cerrado_por_tipo text not null,
  cerrado_por_id uuid,
  cerrado_por_nombre text,
  cerrado_en timestamptz not null default now()
);
create index if not exists caja_cuadres_dia on public.caja_cuadres (fecha desc, codlocalidad);

alter table public.caja_facturas enable row level security;
alter table public.caja_factura_pagos enable row level security;
alter table public.caja_cuadres enable row level security;
revoke all on public.caja_facturas, public.caja_factura_pagos, public.caja_cuadres from anon, authenticated;
