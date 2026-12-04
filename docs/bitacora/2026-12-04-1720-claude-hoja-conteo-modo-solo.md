# Inventario Físico no se veía para las empleadas — arreglo (04-dic-2026)

**Dueño:** «ya le asigné el inventario físico a los empleados y no se visualiza todavía».

**Causa:** las 3 empleadas con el permiso tienen el modo **«SOLO ver Atención al Cliente»** (`solo_atencion`), heredado del rol «SERVICIO AL CLIENTE + CRM REDES»: Yosmeiry, Alejandro y Michelle. Ese modo esconde todo el menú menos una lista fija. Es el mismo patrón que ya pasó con el CRM el 16-sep.

**Cambio (rama `claude/hoja-conteo-modo-solo`):** en `applyAccessControls`, los modos `solo_atencion` y `solo_movil` dejan ver «Inventario Físico» si la persona tiene `inv_hoja_imprimir`. En `solo_atencion`, además, ya no la regresa a Atención mientras está en esa pantalla. Versión `?v=20261204-hoja2`.

**Pruebas:** `hoja-conteo-imei.cjs` → **34 PASS**. Incluye: modo solo Atención con el permiso ve el botón y el resto sigue oculto; sin el permiso no lo ve.

**Después de publicar:** cada empleada debe **salir y volver a entrar**, porque los permisos se cargan al iniciar sesión.

**Nota:** en ese mismo modo la pantalla «Etiquetas» (etiquetas de precio) tampoco se ve. Se le preguntó al dueño si la quiere visible.

**Agregado (el dueño respondió «Sí, que la vean» y «Publícalo»):** en los modos `solo_atencion` y `solo_movil` también se ve «Etiquetas» si la persona tiene `imprimir_diag`. Versión `?v=20261204-hoja3`. Pruebas: hoja **36 PASS**; etiqueta de precio **24 PASS**.
