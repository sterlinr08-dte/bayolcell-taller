-- 23-dic-2026 · Quién cambió precio, nivel o artículos al facturar desde el taller (dueño: «solo con permisos»).
-- SOLO AGREGA una tabla. La escribe únicamente infoplus-factura-enviar (service_role). Nadie la edita desde el navegador.
create table if not exists public.caja_factura_cambios (
  id uuid primary key default gen_random_uuid(),
  factura_id uuid not null references public.caja_facturas(id) on delete restrict,
  campo text not null check (campo in ('precio','nivel','articulo')),
  codarticulo text, antes numeric, despues numeric not null, cantidad numeric,
  actor_tipo text, actor_id uuid, actor_nombre text,
  creado_en timestamptz not null default now()
);
create index if not exists caja_factura_cambios_factura on public.caja_factura_cambios (factura_id);
alter table public.caja_factura_cambios enable row level security;
revoke all on public.caja_factura_cambios from anon, authenticated;
grant select, insert on public.caja_factura_cambios to service_role;
