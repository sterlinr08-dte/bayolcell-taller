# Cambiar contraseña: decir por qué no se guarda (03-dic-2026)

**Pedido del dueño:** «Estoy cambiando la contraseña a la empleada de Moca y cuando la pongo me dice clave incorrecta» → eligió la **opción A**.

**Diagnóstico (registros de acceso de Supabase `vkhwdvjtowrhkhqavnvk`, 03-dic):**
- Kenifer entró con la clave temporal (15:58 y 16:02 UTC) y el sistema le pidió una nueva.
- `PUT /user` respondió **422**: Supabase exige minúscula, mayúscula, número y símbolo, y rechaza claves conocidas.
- `guardarNuevaClave()` ignoraba ese error (supabase-js lo devuelve, no lo lanza) y decía «✅ actualizada». La clave seguía siendo la temporal, y por eso después salía «clave incorrecta» (16:02:54 y 16:03:09).
- Además, el empleado no podía quitar su marca `debe_cambiar_clave`, porque la tabla `tecnicos` solo la puede editar el admin. Por eso el sistema le volvía a pedir el cambio en cada entrada.

**Cambio (rama `claude/clave-nueva-reglas`, sin publicar):**
- `taller-app.js`:
  - `guardarNuevaClave` revisa las reglas antes de enviar (8+, mayúscula, minúscula, número, símbolo) y lee el error de `updateUser`;
  - si hay rechazo, lo muestra en español dentro de la ventana y **no** la cierra;
  - si la clave se guarda, llama a `app_clave_cambiada()`;
  - tiene candado contra doble toque.
- `taller.html`: debajo del campo, las reglas a la vista; un cuadro de aviso (`#cc_error`); campos de 48 px con letra de 16 px; versión `?v=20261203-clave1`.
- **Migración `20261203170000_app_clave_cambiada.sql` (YA APLICADA, solo agrega):**
  - quita `debe_cambiar_clave` solo a la persona con la sesión puesta;
  - sin sesión devuelve `false`;
  - vuelta atrás en `supabase/vuelta-atras/`.
- La clave que pone el admin (`app_sync_acceso`) no cambió.

**Pruebas:** `scripts/pruebas/clave-nueva-reglas.cjs` → **20 PASS** a 390 y 1280 px.
- Avisa antes de enviar si a la clave le falta algo.
- Avisa si las claves no coinciden.
- El rechazo de Supabase sale en español y la ventana no se cierra.
- No sale el «✅» falso.
- Si la clave se acepta, la ventana se cierra y se quita la marca.
- Campos de 48 px con letra de 16 px y botón Guardar de 54 px, sin desborde.

Captura: `img/clave-nueva-error-movil.png`.

**Pendiente:**
- Publicar con el OK del dueño.
- Mientras tanto: Kenifer y Omir entran con la clave temporal y ponen una clave como `Moca2026!`.
