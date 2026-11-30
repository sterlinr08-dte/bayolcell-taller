-- 30-nov-2026 (dueño: «Solo lo que baja el IO»). YA APLICADA a mano en vkhwdvjtowrhkhqavnvk; este archivo es el registro.
-- Causa del aviso de Disk IO: la limpieza interna de pg_net recorría net._http_response (302 MB de espacio muerto,
-- autovacuum sin correr desde ago-2026): 401,366 llamadas, 565 GB leídos de disco.
-- A mano (no van en migración): VACUUM (FULL) net._http_response; DELETE de cron.job_run_details > 7 días; VACUUM (FULL) cron.job_run_details.
-- Para que no se repita (domingos, UTC):
select cron.schedule('limpieza-cron-historial-semanal', '13 8 * * 0', $$delete from cron.job_run_details where start_time < now() - interval '7 days'$$);
select cron.schedule('limpieza-pgnet-vacuum-semanal',  '23 8 * * 0', $$vacuum net._http_response$$);
-- Deshacer: select cron.unschedule('limpieza-cron-historial-semanal'); select cron.unschedule('limpieza-pgnet-vacuum-semanal');
