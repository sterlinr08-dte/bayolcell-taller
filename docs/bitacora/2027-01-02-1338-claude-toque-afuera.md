# Prefactura: al tocar «afuera» se borraba la venta

**Pedido del dueño:** «haciendo una prefactura y cuando agrego un artículo y le doy click afuera se desaparece» · «se borró luego de puesto».

**Estado:** EN RAMA `claude/prefactura-toque-afuera`. SIN PUBLICAR.

**Causa principal (reproducida; error nuestro del PR #512, 01-ene-2027):** en `enganchar()` de `taller-prefactura.js` dos envoltorios guardaban la función original en la misma variable (`var origP`). La de `_rpAplicarCargaPref` pisaba a la de `_rpPrecio`: al cambiar un precio y salir de la casilla se «abría» una prefactura vacía. Se perdía la venta completa, sin «Deshacer», con el dueño, con un empleado y en una prefactura guardada. Afectó desde el 01-ene al mediodía.

**Causa secundaria (reproducida):** las ventanas se cierran solas y el toque de «afuera» cae en la venta. Debajo de «Buscar artículo» queda Cancelar, que la vacía. El segundo toque de un doble toque caía en Recarga, en Cancelar o volvía a abrir la ventana.

**Cambio (Prefactura y Factura):**
- Cada envoltorio guarda su función con su propio nombre (`origCarga`).
- Si Cancelar es lo primero que se toca en los 6 segundos después de una ventana (artículos, IMEI, cliente, catálogo), el botón pregunta «¿Cancelar?» por 4 segundos, aunque la pantalla se repinte; un doble toque no responde la pregunta. En los demás casos cancela a la primera, con su Deshacer.
- El segundo toque de un doble toque no pasa de la ventana a la venta. Se mide con la hora del toque, para que sirva en una PC lenta.
- Guardar y Cobrar no responden en el primer 0.6 s después de una ventana. Más tarde responden como siempre: un toque de «afuera» que caiga en Guardar sí guarda.
- Mientras se guarda no entra otro artículo: antes se perdía al limpiar. Dice «Guardando…».
- Quitar Delivery, Activación o Recarga con su botón ahora deja «Deshacer», como la basurita.

**Archivos:** `taller-prefactura.js`, `taller-caja-factura.js`, `taller-recepcion.js`, `bc-movimientos.js`, `taller.html` (versiones), `scripts/pruebas/toque-afuera.cjs` (nueva), `scripts/pruebas/prefactura-delivery.cjs`.

**Pruebas:** la nueva en 390, 820, 1280, 1366 y 1920; con la versión publicada fallan los 15 casos del precio y con esta pasan. Pasan también las de Prefactura y Factura que tocan estas pantallas (cancelar, buscar-abre, a-medias, confiable, existencia-cero, dos-botones, instantánea, delivery, precio-minimo, linea-referencia, compacta, a-facturar, imei-no-sube, factura-imei, factura-buscador, tres-fallas, cobrar-impresora, facturar-pantalla).

**No verificado:** en un iPhone real.
**Pendiente conocido:** recargar la página con una prefactura nueva sin guardar la pierde sin avisar.

No toca base de datos, funciones, Info Plus ni WhatsApp.
