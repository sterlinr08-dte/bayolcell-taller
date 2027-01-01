-- Quita la copia nocturna de cobros (los cobros siguen en Info Plus y la pantalla no la usa).
select cron.unschedule('infoplus-cobros-noche') where exists (select 1 from cron.job where jobname = 'infoplus-cobros-noche');
drop function if exists muse.ver_vendedoras(date, date);
drop function if exists public.infoplus_cobros_guardar(date, date, jsonb);
drop table if exists public.infoplus_cobros;
drop table if exists public.infoplus_cobros_log;
