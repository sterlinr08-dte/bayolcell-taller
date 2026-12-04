# Contraseña de empleados más simple (04-dic-2026)

**Dueño:** «Sobre la contraseña de los empleados, no la ponga tan robusta».
- Eligió **«6+ con al menos un número»**.
- Eligió que **lo haga el sistema**, sin tocar Supabase.

**Base de datos:**
- RPC nueva `app_cambiar_mi_clave(p_clave)`, migración `20261204200000`, **YA APLICADA**.
  - Solo cambia la clave de quien tiene la sesión puesta (`auth.uid`).
  - Regla: 6 a 72 caracteres, al menos un número, sin espacios al inicio ni al final.
  - Rechaza las más obvias: 123456, 111111, todas iguales, bayol1…
  - Guarda con `crypt bf` en `auth.users`, igual que `app_sync_acceso`.
  - Quita `debe_cambiar_clave`.
  - Permisos: `authenticated`; sin acceso para anon.
- Probada en la base dentro de una transacción con `rollback`:
  - sin sesión la rechaza;
  - con la sesión de Kenifer guarda «moca26»;
  - después del `rollback` se comprobó que la clave real de Kenifer **no cambió**.
- Vuelta atrás en `supabase/vuelta-atras/`.

**Pantalla** (rama `claude/clave-simple`, SIN PUBLICAR):
- `guardarNuevaClave` usa la RPC en vez de `auth.updateUser`.
- La ayuda dice «Mínimo 6 caracteres y al menos un número. Ej.: moca26».
- Versión `?v=20261204-clave2`.
- `app_clave_cambiada` queda, pero ya no se usa.

**Pruebas:** `clave-nueva-reglas.cjs` → **22 PASS** a 390 y 1280 px.
