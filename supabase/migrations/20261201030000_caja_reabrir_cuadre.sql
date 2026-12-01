-- 01-dic-2026 · Reabrir un cuadre cerrado (dueño: «Sí, solo el admin»). El cierre anterior queda guardado completo en
-- caja_cuadres_historial con quién lo reabrió, cuándo y por qué. Guardar en el historial y borrar el cierre van juntos
-- en una sola función (o pasan las dos cosas o ninguna). Solo el servidor la puede llamar (service_role).
create table if not exists public.caja_cuadres_historial (
  id uuid primary key default gen_random_uuid(),
  codarqueo text not null,
  cuadre jsonb not null,
  motivo text not null,
  reabierto_por_tipo text not null,
  reabierto_por_id uuid,
  reabierto_por_nombre text,
  reabierto_en timestamptz not null default now()
);
create index if not exists caja_cuadres_historial_cod on public.caja_cuadres_historial (codarqueo, reabierto_en desc);
alter table public.caja_cuadres_historial enable row level security;
revoke all on public.caja_cuadres_historial from anon, authenticated;

create or replace function public.caja_reabrir_cuadre(p_codarqueo text, p_motivo text, p_tipo text, p_id uuid, p_nombre text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare fila public.caja_cuadres%rowtype;
begin
  select * into fila from public.caja_cuadres where codarqueo = p_codarqueo for update;
  if not found then return false; end if;
  insert into public.caja_cuadres_historial (codarqueo, cuadre, motivo, reabierto_por_tipo, reabierto_por_id, reabierto_por_nombre)
  values (p_codarqueo, to_jsonb(fila), p_motivo, p_tipo, p_id, p_nombre);
  delete from public.caja_cuadres where id = fila.id;
  return true;
end $$;
revoke all on function public.caja_reabrir_cuadre(text, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.caja_reabrir_cuadre(text, text, text, uuid, text) to service_role;
