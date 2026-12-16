-- 16-dic-2026 · Reporte del despacho: el número del dueño queda en el sistema (no en cada computadora).
-- Solo agrega 1 columna de texto vacía; no toca datos. Se aplica cuando el dueño dé «Publícalo».
alter table public.config_taller add column if not exists reporte_admin_tel text;
comment on column public.config_taller.reporte_admin_tel is 'WhatsApp del dueño para el reporte administrativo del despacho (con costos).';
