-- 05-dic-2026 · Aviso diario de meta a cada vendedora por WhatsApp, a la hora de apertura de su tienda (dueño: «Sí, hazlo así»).
-- · metas_aviso_config: una sola fila. activo=false hasta que el dueño dé el OK; mientras tanto solo se manda la PRUEBA
--   a telefono_prueba (el número del dueño). Nada sale a las vendedoras sin activo=true.
-- · metas_aviso_envios: un renglón por vendedora, tienda y día. La clave única impide mandar dos veces el mismo día
--   (se inserta ANTES de enviar; un corte o reintento no repite el mensaje). Las pruebas se guardan con prueba=true y no bloquean.
create table if not exists public.metas_aviso_config (
  id int primary key default 1 check (id = 1),
  activo boolean not null default false,
  telefono_prueba text,
  actualizado_en timestamptz not null default now()
);
insert into public.metas_aviso_config (id) values (1) on conflict do nothing;
alter table public.metas_aviso_config enable row level security;
drop policy if exists metas_aviso_config_admin on public.metas_aviso_config;
create policy metas_aviso_config_admin on public.metas_aviso_config for all to authenticated using (public.app_is_admin()) with check (public.app_is_admin());

create table if not exists public.metas_aviso_envios (
  id bigserial primary key,
  fecha date not null,
  codlocalidad int not null,
  codempleado text not null,
  prueba boolean not null default false,
  destino text,
  estado text not null default 'enviando',   -- enviando · enviado · error · dudoso · sin_telefono · mismo_numero
  detalle text,
  valores jsonb,
  creado_en timestamptz not null default now()
);
create unique index if not exists metas_aviso_envios_un_dia on public.metas_aviso_envios (fecha, codlocalidad, codempleado) where not prueba;
alter table public.metas_aviso_envios enable row level security;
drop policy if exists metas_aviso_envios_admin on public.metas_aviso_envios;
create policy metas_aviso_envios_admin on public.metas_aviso_envios for select to authenticated using (public.app_is_admin());

-- Programación (aplicada 05-dic-2026 con execute_sql; la llave anon va en el comando como en los demás cron del taller):
-- select cron.schedule('metas-vendedoras-aviso', '2,17,32,47 * * * *', $$ select net.http_post(
--   url := 'https://vkhwdvjtowrhkhqavnvk.supabase.co/functions/v1/metas-vendedoras-aviso',
--   headers := '{"Content-Type":"application/json","Authorization":"Bearer <anon>"}'::jsonb, body := '{"modo":"cron"}'::jsonb,
--   timeout_milliseconds := 60000); $$);
-- Mientras metas_aviso_config.activo = false responde «apagado» y no manda nada.
-- Vuelta atrás: select cron.unschedule('metas-vendedoras-aviso'); drop table metas_aviso_envios, metas_aviso_config;
