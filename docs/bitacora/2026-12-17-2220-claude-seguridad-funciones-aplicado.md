# Seguridad de funciones — APLICADO en producción (17-dic-2026, 10:20 p. m. RD)

Continúa a `2026-12-17-2230-claude-seguridad-funciones.md`. El nombre de aquella entrada salió con una hora adelantada; la hora real de RD de la preparación es ~9:55 p. m. Esta es la aplicación.

- **Autorización del dueño:** «Publícalo» y luego, en esta sesión, «Hazlo / Tú» (que lo aplicara la IA en lugar de pegarlo él).
- **Aplicado con el conector** (`apply_migration`) en 4 partes, una por llamada y sin correr en paralelo: search_path (8), funciones de sistema (10), anon parte 1 (13) y anon parte 2 (13). El conector no retuvo ninguna parte.
- **Verificación en el catálogo:**
  - SECURITY DEFINER abiertas a anon: solo `push_clave_publica`, `raspa_jugar` y `raspa_ver` (antes 38).
  - `authenticated` conserva el permiso en las de pantallas; `service_role` lo conserva en las de push, cupo de IA y aviso semanal.
  - search_path fijo en las 8 funciones.
- **Prueba en vivo con la clave pública:**
  - `raspa_ver` responde 200 (`no_existe` con un token falso) y la página `raspa.html` responde 200.
  - `push_clave_publica` responde 200.
  - `inv_reponer_aviso_semanal` responde 401 (permiso denegado). `imei_historial` sin sesión responde 401.
- **Prueba como empleado** (transacción con `rollback`): `app_actor_es_tecnico_activo()` = true; ve 336 órdenes y 256 clientes. Las políticas de RLS siguen funcionando.
- **Para deshacer:** `scripts/qa-seguridad-funciones/deshacer.sql`.
- **Pendiente del dueño:** confirmar que el registro de cuentas nuevas (sign-up) está apagado.
