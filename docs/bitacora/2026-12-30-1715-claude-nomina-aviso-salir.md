# Nómina: aviso antes de salir con cambios sin guardar

**Pedido del dueño:** «Sí, ponle el aviso a la nómina».

- **Antes:** al recargar o cerrar la página, la quincena a medias se perdía sin avisar.
- **Ahora:** el navegador pregunta, como en la prefactura. Sin cambios, o después de guardar, no pregunta.
- **Botón «Salir»:** pregunta antes de cerrar la sesión, con la misma ventana que ya salía al cambiar de módulo.
- Si la sesión se cierra desde otro equipo, el cierre no se frena.
- Los botones de esa ventana ahora miden 54 y 44 px (medían unos 32).
- **Límite:** el mensaje lo escribe el navegador. En iPhone, Safari puede no mostrarlo.

**Archivos:** `taller-app.js`, `taller.html`.
**Pruebas:** `nomina-aviso-salir.cjs` (nueva) y `nomina-dias-desc.cjs`, en Chromium. No se probó con cuenta real.
**Estado:** rama `claude/nomina-aviso-salir`, sin publicar. Espera el OK del dueño.
