-- Taller · 04-dic-2026 (dueño: «no la ponga tan robusta»): el empleado cambia SU clave con regla simple:
-- 6+ caracteres y al menos un número, sin las más obvias. Se guarda igual que app_sync_acceso (crypt bf en auth.users),
-- así no pasa por la política de Supabase (mayúscula+minúscula+número+símbolo). También quita debe_cambiar_clave.
-- Solo cambia la clave de quien tiene la sesión puesta (auth.uid). Vuelta atrás: drop function public.app_cambiar_mi_clave(text);
create or replace function public.app_cambiar_mi_clave(p_clave text)
returns boolean
language plpgsql security definer set search_path to 'public', 'auth', 'extensions', 'pg_temp'
as $$
declare v_uid uuid := auth.uid(); v text := coalesce(p_clave, ''); v_ref uuid;
begin
  if v_uid is null then raise exception 'Se venció la sesión. Salga y entre de nuevo.'; end if;
  if length(v) < 6 then raise exception 'La contraseña debe tener al menos 6 caracteres.'; end if;
  if length(v) > 72 then raise exception 'La contraseña es demasiado larga.'; end if;
  if v !~ '[0-9]' then raise exception 'La contraseña debe tener al menos un número.'; end if;
  if v ~ '^\s|\s$' then raise exception 'La contraseña no puede empezar ni terminar con espacio.'; end if;
  if lower(v) in ('123456','1234567','12345678','123456789','000000','111111','654321','abc123','password1','bayol1','bayolcell1') or v ~ '^(.)\1+$' then
    raise exception 'Esa contraseña es muy fácil de adivinar; invente otra.';
  end if;
  update auth.users set encrypted_password = extensions.crypt(v, extensions.gen_salt('bf')), updated_at = now() where id = v_uid;
  if not found then raise exception 'No se encontró su usuario.'; end if;
  select actor_ref_id into v_ref from public.auth_actor_bindings where auth_user_id = v_uid and actor_type = 'tecnico' and coalesce(activo, true) limit 1;
  if v_ref is not null then update public.tecnicos set debe_cambiar_clave = false where id = v_ref and debe_cambiar_clave; end if;
  return true;
end $$;
revoke all on function public.app_cambiar_mi_clave(text) from public, anon;
grant execute on function public.app_cambiar_mi_clave(text) to authenticated;
