import re
# Genera 00_base.sql: roles + copias vacías de las funciones con la MISMA firma y los MISMOS permisos de producción (18-dic-2026).
F = [  # nombre, argumentos, retorno, security definer, acl de prod
("_raspa_codigo","","text",0,"P S"),("_raspa_tel","p text","text",0,"P S"),
("crm_conservar_ortografia_meta","","trigger",0,"U A N S"),("crm_conservar_ortografia_metadata","","trigger",0,"U A N S"),
("crm_ortografia_config_sello","","trigger",0,"U A N S"),("imei_alm_codigo","p text","integer",0,"U A N S"),
("imei_alm_nombre","p integer","text",0,"U A N S"),("social_automatizaciones_marcar_activacion","","trigger",0,"U A N S"),
("raspa_jugar","p_token text, p_telefono text","jsonb",1,"A N S"),("raspa_ver","p_token text","jsonb",1,"A N S"),
("push_clave_publica","","text",1,"U A N S"),
("whatsapp_ligar_cliente_por_telefono","p_cliente uuid DEFAULT NULL::uuid","integer",1,"N S"),
]
U = "U A N S"
for n,a,r in [("ajustar_stock_pieza","p_pieza_id uuid, p_delta integer","jsonb"),("app_actor_es_tecnico_activo","","boolean"),
 ("app_clave_cambiada","","boolean"),("contribucion_vendedor","p_ini date, p_fin date","TABLE(codlocalidad integer, codempleado text, venta numeric, costo numeric)"),
 ("facturas_por_tienda","p_ini date, p_fin date","TABLE(codlocalidad integer, facturas bigint)"),("fin_solicitud_visible","p_sucursal uuid, p_enviado_por uuid","boolean"),
 ("ia_reservar_cupo","p_servicio text, p_tope integer, p_techo_global integer","boolean"),("imei_historial","p_imei text","jsonb"),
 ("inv_reponer","p_dias integer DEFAULT 60","jsonb"),("inv_reponer_aviso_semanal","","void"),("inv_reponer_resumen","","jsonb"),
 ("push_destinatarios","p_mensaje_id uuid","TABLE(sus_id uuid, endpoint text, p256dh text, auth text, titulo text, cuerpo text, hilo_id uuid)"),
 ("push_destinatarios_admin","","TABLE(sus_id uuid, endpoint text, p256dh text, auth text)"),("push_desuscribir","p_endpoint text","boolean"),
 ("push_disparar_mensaje","","trigger"),("push_resultado","p_sus_id uuid, p_ok boolean, p_error text DEFAULT NULL::text, p_baja boolean DEFAULT false","void"),
 ("push_suscribir","p_endpoint text, p_p256dh text, p_auth text, p_equipo text DEFAULT NULL::text","boolean"),("push_token_valido","p_token text","boolean"),
 ("reacond_crear_lote","p_lote jsonb, p_equipos jsonb","jsonb"),
 ("reacond_guardar_evaluacion","p_equipo uuid, p_notas text, p_fallas jsonb, p_piezas jsonb, p_marcar_evaluado boolean, p_tareas text[], p_catalogo text[], p_creado_por uuid DEFAULT NULL::uuid","jsonb"),
 ("reacond_ip_liberar","p_pieza uuid","jsonb"),("reacond_ip_reservar","p_pieza uuid, p_ref text","jsonb"),
 ("reacond_registrar_devolucion","p_equipo uuid, p_motivo text, p_problemas text, p_cliente text, p_diagnostico text, p_tecnico uuid, p_usuario text","jsonb"),
 ("stats_compra_presupuesto","p_dias integer DEFAULT 30, p_cobertura integer DEFAULT 30","json"),("stats_liquidar_parado","p_dias integer DEFAULT 90, p_lim integer DEFAULT 300","json"),
 ("trg_clientes_ligar_whatsapp","","trigger"),("trg_equipo_devoluciones_guardia","","trigger"),("trg_refurb_guardia","","trigger"),
 ("trg_refurb_guardia_fase3","","trigger"),("trg_refurb_lotes_guardia","","trigger"),("trg_refurb_transicion","","trigger"),
 ("web_visitas_por_dia","p_dias integer DEFAULT 14","json"),("web_visitas_resumen","","json"),
 ("whatsapp_episodio_capturar_respuesta_humana","","trigger"),("whatsapp_hilo_para_telefono","p_linea uuid, p_telefono text, p_cliente uuid DEFAULT NULL::uuid","json")]:
    F.append((n,a,r,1,U))
rol={"U":"public","A":"anon","N":"authenticated","S":"service_role","P":None}
o=["drop schema if exists public cascade; create schema public; grant usage on schema public to public;",
"do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;",
"do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;",
"do $$ begin create role service_role nologin; exception when duplicate_object then null; end $$;",
"create table public.registro(fn text, quien text);",
"create table public.prueba_trg(id int); grant insert, select on public.prueba_trg to anon, authenticated;",
"grant insert on public.registro to public;"]
for n,a,r,sd,acl in F:
    if r=="trigger": body="begin insert into public.registro values (tg_name, current_user); return new; end"
    elif r.startswith("TABLE"): body="begin return; end"
    elif r=="void": body="begin return; end"
    else: body="begin return null; end"
    o.append(f"create function public.{n}({a}) returns {r} language plpgsql {'security definer' if sd else ''} as $f${body}$f$;")
    sig=f"public.{n}("+re.sub(r" DEFAULT [^,]+","",a)+")"
    o.append(f"revoke execute on function {sig} from public;")
    g=[rol[x] for x in acl.split() if rol[x]]
    if g: o.append(f"grant execute on function {sig} to {', '.join(g)};")
for n in ["trg_refurb_guardia","push_disparar_mensaje","crm_conservar_ortografia_meta"]:
    o.append(f"create trigger t_{n} before insert on public.prueba_trg for each row execute function public.{n}();")
open("00_base.sql","w").write("\n".join(o)+"\n")
# Lista de lo que debe quedar público para anon
import json; json.dump([f[0] for f in F],open("funciones.json","w"))
