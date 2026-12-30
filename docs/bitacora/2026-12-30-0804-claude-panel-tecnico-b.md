# Panel de reparación del técnico: opción B construida

**Pedido del dueño:** «B» (maqueta `2026-12-30-0745-claude-maqueta-panel-tecnico.md`), para enseñársela antes de publicar.

**Archivos:** `taller-panel-tecnico.js` y `.css` (nuevos, capa aparte), gancho en `abrirPanelProceso` (`taller-app.js`), `taller.html`.
**Apagar:** `window.BC_PTEC=false` o `localStorage.bc_panel_tecnico_off='1'`; vuelve la ventana anterior.

**Qué hace:**
- Botón de abajo según lo que toca: Recibir equipo, Recibí la batería, Faltan N fallas, Espera la pieza, Enviar a revisión; para administración, Aprobar, Entregar o Aprobar la pieza. Con el equipo reasignado, fuera del taller, listo o despachado también cambia.
- Un toque marca la falla y sale «Nota» y «Deshacer» por 8 segundos. Solo escribe si la falla sigue como se ve en pantalla.
- La pieza sale en la fila de su falla: por nombre igual o por tipo («Cambiar batería» y «Batería iPhone 11»), solo si no hay otra falla de ese tipo. Las demás van en «Otras piezas». Solo cambia la vista. Motivo: en los datos reales casi todas las piezas vienen de Info Plus con nombre largo.
- «Pedir pieza» no sale en pulir, brillar, subir, verificar ni avisos; queda en los tres puntos de la falla.
- Lo poco usado va en los tres puntos. Costos y devoluciones, plegados; el costo lo ve solo administración (antes el técnico veía el monto de cada pieza).
- Si no cargan las piezas o las fallas, dice «No se pudo cargar» y «Reintentar».
- El aviso emergente sale arriba mientras la ventana está abierta: tapaba el botón principal.

**En `taller-app.js`:** las acciones esperan a que la ventana se redibuje (`await abrirPanelProceso`), para que un segundo toque no repita la acción.

**Diferencias a propósito:** «Aprobar» solo sale a quien puede aprobar (antes el técnico veía el botón y daba error). Un equipo despachado no se devuelve a reparación desde aquí; en Listo solo administración puede devolverlo.

**Sin cambios:** permisos, validaciones, historial, inventario, Info Plus y base de datos.

**Segunda revisión (corregido antes de entregar):** dos fallas marcadas muy seguidas y «Enviar» enseguida ya no dice que quedan fallas; «Pedir pieza» sigue en los tres puntos aunque la falla tenga pieza de Info Plus o externa; una pieza externa de administración no frena el envío.

**Pruebas:** `tecnico-panel.cjs` (nueva: 300, 390 y 1280 px), `tecnico-revision`, `reacond-proceso`, `-pistola-tecnico`, `-ui`, `-costado`, `-asignar-mejoras`, `-limpio`, `-fase2`. Datos simulados; no se probó con una cuenta real ni en Safari de iPhone (aquí solo hay Chromium; `MOTOR=webkit` queda listo). `reacond-flujo-completo` pasa hasta 7b, como antes.

**Estado:** rama `claude/tecnico-dos-fallas`, sin publicar (incluye los dos arreglos anteriores). Espera el OK del dueño.
