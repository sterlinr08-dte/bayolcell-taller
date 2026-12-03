-- Taller · 03-dic-2026 (dueño, opción A): al cambiar su propia clave, el empleado no podía quitar la marca
-- «debe_cambiar_clave» (solo el admin puede escribir en tecnicos), así que el sistema se la volvía a pedir.
-- Esta función quita la marca SOLO de la persona que tiene la sesión puesta. No toca la clave ni nada más.
-- Vuelta atrás: drop function public.app_clave_cambiada();
create or replace function public.app_clave_cambiada()
returns boolean
language plpgsql security definer set search_path to 'public', 'pg_temp'
as $$
declare v_ref uuid;
begin
  if auth.uid() is null then return false; end if;
  select actor_ref_id into v_ref from public.auth_actor_bindings
   where auth_user_id = auth.uid() and actor_type = 'tecnico' and coalesce(activo, true)
   limit 1;
  if v_ref is null then return false; end if;
  update public.tecnicos set debe_cambiar_clave = false where id = v_ref and debe_cambiar_clave;
  return true;
end $$;
revoke all on function public.app_clave_cambiada() from public, anon;
grant execute on function public.app_clave_cambiada() to authenticated;
