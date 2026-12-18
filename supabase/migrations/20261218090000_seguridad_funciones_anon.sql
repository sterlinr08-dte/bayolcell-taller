-- Seguridad de funciones SECURITY DEFINER (17-dic-2026). Bitácora: 2026-12-17-2230-claude-seguridad-funciones.md
-- Antes: 38 funciones ejecutables por anon (y por PUBLIC). Después: solo 3 públicas a propósito
-- (raspa_ver, raspa_jugar: página del raspa y gana; push_clave_publica: clave pública VAPID).
-- No cambia el cuerpo de ninguna función ni borra nada. Las de empleados conservan su permiso a authenticated.
-- Los disparadores (triggers) siguen funcionando: PostgreSQL no revisa EXECUTE al dispararlos.

-- A) Solo con sesión (empleados) o servicio: se quita anon y PUBLIC; authenticated y service_role ya tienen permiso explícito.
revoke execute on function public.ajustar_stock_pieza(uuid, integer) from public, anon;
revoke execute on function public.app_actor_es_tecnico_activo() from public, anon;
revoke execute on function public.app_clave_cambiada() from public, anon;
revoke execute on function public.contribucion_vendedor(date, date) from public, anon;
revoke execute on function public.facturas_por_tienda(date, date) from public, anon;
revoke execute on function public.fin_solicitud_visible(uuid, uuid) from public, anon;
revoke execute on function public.ia_reservar_cupo(text, integer, integer) from public, anon;
revoke execute on function public.imei_historial(text) from public, anon;
revoke execute on function public.inv_reponer(integer) from public, anon;
revoke execute on function public.inv_reponer_resumen() from public, anon;
revoke execute on function public.push_destinatarios(uuid) from public, anon;
revoke execute on function public.push_destinatarios_admin() from public, anon;
revoke execute on function public.push_desuscribir(text) from public, anon;
revoke execute on function public.push_resultado(uuid, boolean, text, boolean) from public, anon;
revoke execute on function public.push_suscribir(text, text, text, text) from public, anon;
revoke execute on function public.push_token_valido(text) from public, anon;
revoke execute on function public.reacond_crear_lote(jsonb, jsonb) from public, anon;
revoke execute on function public.reacond_guardar_evaluacion(uuid, text, jsonb, jsonb, boolean, text[], text[], uuid) from public, anon;
revoke execute on function public.reacond_ip_liberar(uuid) from public, anon;
revoke execute on function public.reacond_ip_reservar(uuid, text) from public, anon;
revoke execute on function public.reacond_registrar_devolucion(uuid, text, text, text, text, uuid, text) from public, anon;
revoke execute on function public.stats_compra_presupuesto(integer, integer) from public, anon;
revoke execute on function public.stats_liquidar_parado(integer, integer) from public, anon;
revoke execute on function public.web_visitas_por_dia(integer) from public, anon;
revoke execute on function public.web_visitas_resumen() from public, anon;
revoke execute on function public.whatsapp_hilo_para_telefono(uuid, text, uuid) from public, anon;

-- B) Solo el sistema (cron o disparadores): nadie las llama por /rest/v1/rpc.
--    inv_reponer_aviso_semanal: hoy cualquiera sin sesión podía mandar el aviso push a los administradores.
revoke execute on function public.inv_reponer_aviso_semanal() from public, anon, authenticated;
revoke execute on function public.trg_clientes_ligar_whatsapp() from public, anon, authenticated;
revoke execute on function public.trg_equipo_devoluciones_guardia() from public, anon, authenticated;
revoke execute on function public.trg_refurb_guardia() from public, anon, authenticated;
revoke execute on function public.trg_refurb_guardia_fase3() from public, anon, authenticated;
revoke execute on function public.trg_refurb_lotes_guardia() from public, anon, authenticated;
revoke execute on function public.trg_refurb_transicion() from public, anon, authenticated;
revoke execute on function public.push_disparar_mensaje() from public, anon, authenticated;
revoke execute on function public.whatsapp_episodio_capturar_respuesta_humana() from public, anon, authenticated;
--    Solo la usa el disparador trg_clientes_ligar_whatsapp; con (null) religaba todos los chats.
revoke execute on function public.whatsapp_ligar_cliente_por_telefono(uuid) from public, anon, authenticated;

-- C) search_path fijo en las 8 funciones que no lo tenían (no llaman nada fuera de public/pg_catalog/auth calificado).
alter function public._raspa_codigo() set search_path = public, pg_temp;
alter function public._raspa_tel(text) set search_path = public, pg_temp;
alter function public.crm_conservar_ortografia_meta() set search_path = public, pg_temp;
alter function public.crm_conservar_ortografia_metadata() set search_path = public, pg_temp;
alter function public.crm_ortografia_config_sello() set search_path = public, pg_temp;
alter function public.imei_alm_codigo(text) set search_path = public, pg_temp;
alter function public.imei_alm_nombre(integer) set search_path = public, pg_temp;
alter function public.social_automatizaciones_marcar_activacion() set search_path = public, pg_temp;
