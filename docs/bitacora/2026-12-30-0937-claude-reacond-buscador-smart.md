# Reacondicionados: buscador al lado de «Marcar todos» y más inteligente

**Pedido del dueño:** «Vamos a mover el buscador al lado de Marcar todos y ponerlo smart» (con captura del lote).

**Archivos:** `bc-reacond-buscar.js` y `.css` (nuevos), `taller-app.js` (regla única `_reacondCoincide`), `bc-reacond-orden.js`, `taller.html`.
**Apagar:** `window.BC_RBUS=false` o `localStorage.bc_reacond_buscar_off='1'`.

**Qué hace:**
- La lupa va justo antes de «Marcar todos» (el dueño, al ver la captura: «Ponerlo antes»); abre y cierra igual que las demás. Las fechas se quedan junto al título.
- Entiende modelo («16 pm»), GB, color, técnico, etapa, código, «#5», últimos números del IMEI, «sin color» y «sin técnico», con o sin acentos.
- Un número corto es el número completo: «12» no trae los de 128GB. Entre comillas, el modelo exacto.
- En el celular el campo abierto toma su propia línea y «Marcar todos», «Asignar» y «Pasar a» siguen a la vista.
- Al abrirla sugiere los modelos que hay, los que no tienen color y los que no tienen técnico.
- Dice cuántos hay aquí y en las otras etapas; un toque lleva a esa etapa. Si está en otro lote, dice en cuál y lleva allá.
- Lista de IMEI pegada (Excel o WhatsApp) o IMEI completo: busca en todas las etapas y dice cuáles no están. Con «Marcar todos» se marcan solo esos. Al limpiar vuelve la etapa de antes.
- Enter abre si queda uno solo. Con la pistola no abre: deja el campo listo para la próxima lectura (antes un IMEI se pegaba al otro).

**Fallas encontradas y corregidas:**
- Sin resultados, «Marcar todos» podía marcar los equipos de la búsqueda anterior.
- El reporte de costos buscaba distinto a la lista (no miraba GB ni color, y pedía las palabras seguidas).
- «IPHONE CELULAR IPHONE 11» y «CELULAR IPHONE 11» salían en dos grupos.
- Al abrir otro lote quedaba puesta la búsqueda del anterior.

**Sin cambios:** la base de datos, los permisos y lo que hacen los botones.

**Pruebas:** `reacond-buscar.cjs` (nueva: 390, 1280 y 1905 px), `reacond-orden`, `reacond-ui`, `reacond-limpio`, `reacond-costado`, `reacond-asignar-mejoras`. Datos simulados; no se probó con cuenta real, pistola real ni iPhone.

**Estado:** rama `claude/reacond-buscador-smart` (desde `main`, aparte de la ventana del técnico), sin publicar. Espera el OK del dueño. **Ojo al publicar:** la rama `claude/tecnico-dos-fallas` toca los mismos `taller-app.js`, `.min.js` y `?v=`; la segunda debe juntarse con `main`, volver a minificar y llevar un `?v=` nuevo.
