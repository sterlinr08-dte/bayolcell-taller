# Reacondicionados ordenado por modelo — rama, SIN publicar (29-dic-2026)

- **Pedido del dueño:** «Vamos a poner más ordenado como centralizado todo» → de dos maquetas escogió: «Dale con B».
- **Causa del desorden:** la lista heredaba `align-items:start`; cada fila se encogía a su contenido y calculaba sus propias columnas.
- **Cambio:**
  - `bc-reacond-orden.css` / `.js` (nuevos): una sola rejilla (`subgrid`) con títulos, columnas centradas y costo a la derecha; grupos por modelo con cantidad y costo total (el costo, solo administración); búsqueda y fechas junto a «Equipos del Lote»; los botones caben en una línea en PC ancha.
  - `taller-app.js`: llama a `window._reacondOrdenar` antes de paginar, porque la lista va de 10 en 10. El # de cada equipo no cambia. Se regeneró `taller-app.min.js`.
  - Las fallas pendientes salen debajo del estado; antes ocupaban el sitio del costo.
  - Con la ficha abierta o en pantalla más chica se esconden primero GB, color y días, luego técnico; todo sigue en la ficha.
  - En celular, el IMEI es el título de la fila y «Registrar salida» va en su propia línea.
- **Apagar:** `BC_RORD=false` en `taller.html` o `localStorage.bc_reacond_orden_off='1'`.
- **Pruebas:** `scripts/pruebas/reacond-orden.cjs` (nueva) a 390, 768, 1024, 1100, 1280, 1366, 1440, 1536 y 1905 px, con y sin ficha, con y sin costo, y apagada: todo OK. `reacond-costado`, `reacond-limpio`, `reacond-asignar-mejoras` y `reacond-proceso`: OK (las dos primeras se ajustaron porque el modelo pasó al título del grupo).
- **Fallos que ya estaban en `main`, iguales:** `reacond-pistola` (campo de 47 px, espera 48) y `reacond-costado-funciones` (paso «Aprobar calidad»).
- **No probado:** con cuenta y datos reales, ni en un iPhone de verdad.
- **Sin cambios** en la base, Info Plus ni funciones del servidor. Rama `claude/reacond-orden`. Espera su «Publícalo».
