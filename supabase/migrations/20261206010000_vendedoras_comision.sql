-- 05/06-dic-2026 · Comisión de vendedoras (dueño: «% sobre las ventas al contado y los ingresos»; «Yo lo pongo manual»;
-- el cobro cuenta para «la que vendió»; las devoluciones de contado «se restan»). Aplicada con apply_migration.
create table if not exists public.vendedoras_comision (
  mes date primary key check (extract(day from mes) = 1),
  pct numeric(6,3) not null check (pct >= 0 and pct <= 100),
  actualizado_por uuid default auth.uid(),
  actualizado_en timestamptz not null default now()
);
alter table public.vendedoras_comision enable row level security;
create policy vendedoras_comision_contab on public.vendedoras_comision for all to authenticated using (public.app_puede_contabilidad()) with check (public.app_puede_contabilidad());
grant select, insert, update on public.vendedoras_comision to authenticated;
-- Vuelta atrás: drop table public.vendedoras_comision;
