# Botón «Cancelar» con «Deshacer» en Factura y Prefactura

- **Dueño:** «Agrega un botón en factura y prefactura antes de cobrar poner CANCELAR para deshacer algo que estaba haciendo» y «Ponlo smart».
- **Cómo funciona:** sale solo cuando hay algo empezado, al lado de los botones de cobrar o guardar. Un toque limpia la pantalla, sin pregunta, y el mismo
  botón dice «Deshacer» por 10 segundos o hasta que se empiece otra. Deshacer devuelve artículos, cliente, descuento, IMEI y pago.
- **Solo limpia la pantalla.** No anula ni manda nada a Info Plus: la prefactura guardada sigue por cobrar y la barra lo dice.
- **Mientras una factura se envía o queda en duda, no sale** (ya pudo gastar su NCF). Mientras una prefactura se guarda, está apagado.
- En Prefactura se conservan la tienda y el vendedor escogidos. En el celular su barra queda en dos filas, como la de Factura.
- **Archivos:** `taller-caja-factura.js` (`caja49`), `taller-prefactura.js` y `.css`, `bc-prefactura-pro.css` (`can1`), `taller.html`. Prueba nueva: `scripts/pruebas/cancelar.cjs`.
- **Pruebas:** 360, 390, 1280 y 1440 px con datos inventados. Falta verlo en el iPhone.
- **Estado:** en la rama `claude/boton-cancelar`, SIN PUBLICAR.
