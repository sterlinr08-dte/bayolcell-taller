-- Matriz después de la migración. Debe imprimir 0 FALLAS.
\set ON_ERROR_STOP on
create temp table esperado(fn text, anon bool, auth bool, svc bool);
insert into esperado values
 ('raspa_ver',true,true,true),('raspa_jugar',true,true,true),('push_clave_publica',true,true,true),
 ('inv_reponer_aviso_semanal',false,false,true),('whatsapp_ligar_cliente_por_telefono',false,false,true),
 ('trg_refurb_guardia',false,false,true),('push_disparar_mensaje',false,false,true),('whatsapp_episodio_capturar_respuesta_humana',false,false,true),
 ('trg_clientes_ligar_whatsapp',false,false,true),('trg_equipo_devoluciones_guardia',false,false,true),('trg_refurb_guardia_fase3',false,false,true),
 ('trg_refurb_lotes_guardia',false,false,true),('trg_refurb_transicion',false,false,true);
insert into esperado select p.proname,false,true,true from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.prosecdef and p.proname not in (select fn from esperado);
select 'FALLA' r, e.fn, has_function_privilege('anon',p.oid,'execute') anon, has_function_privilege('authenticated',p.oid,'execute') auth
 from esperado e join pg_proc p on p.proname=e.fn
 where has_function_privilege('anon',p.oid,'execute')<>e.anon or has_function_privilege('authenticated',p.oid,'execute')<>e.auth
   or has_function_privilege('service_role',p.oid,'execute')<>e.svc;
select count(*) as funciones_anon_definer from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.prosecdef and has_function_privilege('anon',p.oid,'execute');
select count(*) as sin_search_path_de_las_8 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('_raspa_codigo','_raspa_tel','crm_conservar_ortografia_meta','crm_conservar_ortografia_metadata','crm_ortografia_config_sello','imei_alm_codigo','imei_alm_nombre','social_automatizaciones_marcar_activacion')
   and not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%');  -- esperado 0
-- Los disparadores siguen funcionando aunque anon/authenticated ya no tengan EXECUTE
set role authenticated; insert into public.prueba_trg values (1); reset role;
set role anon; insert into public.prueba_trg values (2); reset role;
select count(*) as disparos_registrados from public.registro;  -- esperado 6 (3 triggers x 2 filas)
-- anon ya no puede llamar el aviso semanal; sí el raspa
set role anon;
do $$ begin perform public.inv_reponer_aviso_semanal(); raise exception 'FALLA: anon pudo llamar el aviso'; exception when insufficient_privilege then raise notice 'OK: anon bloqueado en aviso semanal'; end $$;
do $$ begin perform public.raspa_ver('x'); raise notice 'OK: anon sigue usando raspa_ver'; end $$;
reset role;
