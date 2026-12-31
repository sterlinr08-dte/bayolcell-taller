-- 30-dic-2026 · La fecha automática usa el día de República Dominicana (dueño: «Si»). No cambia registros guardados.
set local lock_timeout = '3s';
alter table public.conta_asientos alter column fecha set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.conta_movimientos alter column fecha set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.cxp_abonos alter column fecha set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.taller_incentivos alter column fecha set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.inventario_snapshots alter column fecha set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.fin_recordatorios alter column fecha set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.fin_solicitudes alter column fecha_inicio set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.financiamientos alter column fecha_inicio set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.refurb_lotes alter column fecha_compra set default ((now() at time zone 'America/Santo_Domingo'))::date;
alter table public.equipos_refurbish alter column fecha_compra set default ((now() at time zone 'America/Santo_Domingo'))::date;
