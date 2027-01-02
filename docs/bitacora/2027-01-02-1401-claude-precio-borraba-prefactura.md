# Prefactura: cambiar un precio borraba la venta

**Pedido del dueño:** «haciendo una prefactura y cuando agrego un artículo y le doy click afuera se desaparece» · «se borró luego de puesto».

**Estado:** EN RAMA `claude/prefactura-precio-borraba`, PR #524, con el OK del dueño («Si», 02-ene-2027).

**Causa (error nuestro del PR #512, 01-ene-2027):** en `enganchar()` de `taller-prefactura.js` dos envoltorios guardaban la función original en la misma variable (`var origP`; `var` vale para toda la función). La de `_rpAplicarCargaPref` pisaba a la de `_rpPrecio`: al cambiar un precio y salir de la casilla se «abría» una prefactura vacía. La venta se perdía completa y sin «Deshacer». Pasaba también al agregar un artículo con otro nivel de precio y en una prefactura guardada. Publicado desde el 01-ene al mediodía.

**Cambio:** cada envoltorio usa su propio nombre (`origCarga`). Nada más.

**Archivos:** `taller-prefactura.js`, `taller.html` (versión), `scripts/pruebas/prefactura-precio-no-borra.cjs` (nueva).

**Pruebas:** la nueva en 390, 1280 y 1920: con la versión publicada fallan 12, con esta pasan todas. Pasan también precio-minimo, confiable, delivery, instantánea, a-medias, existencia-cero, dos-botones, compacta, cancelar y linea-referencia.

**No verificado:** en un iPhone real.

**Aparte:** el toque de «afuera» que cae en Cancelar va en la rama `claude/prefactura-toque-afuera`, para decidir después.

No toca base de datos, funciones, Info Plus ni WhatsApp.
