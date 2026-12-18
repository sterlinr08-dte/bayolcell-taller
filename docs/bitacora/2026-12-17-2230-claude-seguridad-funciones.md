# Seguridad de funciones de la base del taller — preparado, SIN aplicar (17-dic-2026, 10:30 p. m. RD)

**Pedido del dueño:** «Sí, seguridad» y luego «Sí, que empiece», dichos en otra sesión: revisar las funciones abiertas, cerrar lo que no deba ser público y corregir el `search_path`. Todo en una rama, sin tocar la base real y sin publicar hasta su «Publícalo».

## Lo primero que debe revisar el dueño
- **No verifiqué si el registro público de Supabase (sign-up) está apagado.** Si está encendido, cualquiera puede crear una cuenta, entrar como `authenticated` y leer costos y cuentas por cobrar de cada cliente. Se revisa en Authentication → Sign In / Providers. Hoy solo hay 11 cuentas, todas `@bayolcell.app`.

## Diagnóstico (solo lectura en vkhwdvjtowrhkhqavnvk)
- **38 funciones SECURITY DEFINER se podían llamar sin sesión** (rol `anon`). Todas tenían además permiso a PUBLIC (`=X/postgres`), así que hay que quitar las dos cosas.
- **8 son disparadores** (`returns trigger`): no se pueden llamar por `/rest/v1/rpc`.
- **26 tienen guarda por dentro** (`app_is_admin`, permisos, `auth.uid()` o `auth.role()='service_role'`): sin sesión devuelven «sin permiso». Igual se cierran, como defensa extra.
- **1 peligrosa de verdad: `inv_reponer_aviso_semanal`.** No tenía guarda: cualquiera sin sesión podía mandar el aviso push «Qué reponer» a los administradores las veces que quisiera. Solo la usa el cron `inv-reponer-lunes`, que corre como `postgres`.
- **3 públicas a propósito:** `raspa_ver` y `raspa_jugar` (página `raspa.html`) y `push_clave_publica` (clave pública VAPID). Quedan igual.
- **Funciones para usuarios con sesión:** `whatsapp_ligar_cliente_por_telefono(null)` religaba en bloque todos los chats sin revisar permisos. Solo la usa el disparador `trg_clientes_ligar_whatsapp`, así que se le quita también a `authenticated`. Las que tocan dinero, stock, permisos o clientes (`fin_aprobar_solicitud`, `guardar_asiento_contable`, `set_taller_existencia`, `reconciliar_taller_consumo`, `raspa_activar/canjear`, `crm_eliminar_hilo`, `app_sync_acceso`, `reacond_*`) tienen guarda antes de escribir. Leí el inicio de cada una; `reacond_guardar_evaluacion` y el resto de las `authenticated` se revisaron por patrón y por el inicio del cuerpo, no línea por línea.
- **8 funciones sin `search_path` fijo.** Ninguna usa extensiones, así que se les pone `public, pg_temp`.

## Archivos
- `supabase/migrations/20261218090000_seguridad_funciones_anon.sql`: 36 `revoke` y 8 `alter function … set search_path`. No cambia el cuerpo de ninguna función ni borra nada.
- `scripts/qa-seguridad-funciones/`: `generar_base.py` (copias vacías con las mismas firmas y permisos de producción), `20_pruebas.sql`, `correr.sh` y `deshacer.sql` (devuelve los permisos exactos de antes).

## Pruebas (Postgres 16 local, no producción)
- Matriz de permisos: 0 fallas. Funciones SECURITY DEFINER abiertas sin sesión: 3, antes 38. Funciones sin `search_path`: 0 de las 8.
- Los disparadores siguen funcionando: 6 de 6 disparos al insertar como `authenticated` y como `anon` sin permiso EXECUTE.
- Sin sesión ya no se puede llamar `inv_reponer_aviso_semanal`; `raspa_ver` sigue funcionando.
- `deshacer.sql` deja los permisos exactamente como antes. Se comparó función por función.

## Por qué no se rompen las pantallas (inventario de quién llama cada función)
- **Formulario público** (`solicitud.html`): solo usa la Edge Function `whatsapp-flow-financiamiento`, que no cambia.
- **Raspa y gana:** `raspa_ver` y `raspa_jugar` siguen públicas.
- **Búsqueda de quién llama (nombres como texto, en todo el html, js y ts):** `taller-app.js`, `taller-app-movil.js`, `conta-equilibrio.js`, `taller-reponer.js` y `bc-compra-liquidar.js` llaman con sesión. `push-enviar` y `ortografia.ts` (las 4 copias) usan service_role. Ninguna página pública llama a las funciones que se cierran.
- **Funciones que usan los ayudantes cerrados:** las 13 son SECURITY DEFINER y corren como `postgres`, así que no les afecta. Las 7 políticas `{public}`/`{anon}` (incluida `storage`) no usan ninguna función cerrada.
- **Pantallas del taller:** llaman con sesión (`authenticated`), que conserva su permiso. Las 89 políticas RLS que usan `app_actor_es_tecnico_activo` son todas `TO authenticated`.
- **Edge Functions:** `push-enviar` usa service_role, que se conserva. `infoplus-kardex` llama con el token del usuario y, si falla, responde 403 como antes.
- **Cron:** corre como postgres, que es el dueño de las funciones.

## Riesgos y pendientes (solo informe, no se tocan)
- **Las funciones nuevas nacen abiertas a anon:** los permisos por defecto (`pg_default_acl`) de `postgres` y `supabase_admin` en `public` dan EXECUTE a anon. Esta migración no lo cambia; cada función nueva debe cerrarse a mano.
- **Cualquier empleado con sesión puede leer costos y ventas:** `buscar_infoplus`, `infoplus_cxc_por_cliente`, `infoplus_valor_inventario`, `inventario_valor_total`, `stats_inventario*`. Ver el punto del sign-up al principio.
- **`stats_compra_presupuesto` y `stats_liquidar_parado`** revisan el usuario al final, después de hacer el cálculo pesado. Además dependen de un usuario fijo.
- **Funciones que reciben la identidad como parámetro** (`p_usuario`, `p_creado_por`, `p_tecnico`): sirven para la auditoría pero se pueden falsear. Cambiarlo rompe el frontend, así que queda para otro paso.
- **`raspa_ver` responde «no_existe»** a un token que no existe. El token es un UUID de 36 caracteres (verificado), así que no se puede adivinar probando.
- **Dos funciones llevan escrita la llave anon (pública):** riesgo bajo.
- **`pg_trgm` está en `public`:** no se mueve, porque puede romper índices y búsquedas.
- **24 tablas con RLS y sin políticas:** quedan cerradas; es solo informativo.

## Estado
- Rama `claude/seguridad-funciones-taller`. **No aplicado en producción. No publicado.**
- **Cómo se aplica, con el «Publícalo» del dueño:** el conector de Supabase retiene los `revoke`, así que el dueño pega el archivo de la migración en el SQL Editor de Supabase. Después la IA verifica `proacl` en el catálogo y prueba el raspa y una pantalla del taller. Si algo falla, el dueño pega `deshacer.sql`.
