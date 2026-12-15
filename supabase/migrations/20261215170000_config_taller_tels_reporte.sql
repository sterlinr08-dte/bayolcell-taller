-- 15-dic-2026 · Reporte del despacho: el número del dueño y el de Muse quedan en el sistema (no en cada computadora).
-- Solo agrega 2 columnas de texto vacías; no toca datos. Se aplica cuando el dueño dé «Publícalo».
alter table public.config_taller add column if not exists reporte_admin_tel text;
alter table public.config_taller add column if not exists muse_tel text;
comment on column public.config_taller.reporte_admin_tel is 'WhatsApp del dueño para el reporte administrativo del despacho (con costos).';
comment on column public.config_taller.muse_tel is 'WhatsApp de Muse: recibe los reportes del despacho y los envía.';
