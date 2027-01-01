# Botón «Buscar artículo» igual en todo el taller (sin publicar)

**Pedido del dueño:** «Vamos hacerle mejoras visuales y gráficos a ese botón en todo el taller». Se le mostraron tres opciones sobre la pantalla real y eligió la **A (Limpio)**.

**Qué cambió**
- Blanco, borde fino sin puntos, ícono del escáner en un cuadrito gris, y debajo «Nombre, código o IMEI». Alto 56 px, ícono 40 px, letra 16 y 13.
- Sale en Prefactura, Factura, Despachos, Despacho rápido y Ajuste de inventario. El campo de las ventanas de búsqueda (Prefactura, Factura y «Precios» del chat) lleva el mismo cuadrito.
- En Factura sigue siendo un campo de escribir: el lector entra igual y el letrero se quita al escribir.
- En Prefactura el texto ya no cambia al cerrar el buscador (antes volvía a «Buscar o escanear por nombre…»).

**Archivos:** `bc-buscar.css` (nuevo), `taller-recepcion.js`, `taller-prefactura.js`, `taller-caja-factura.js`, `taller-app.js` (+ min), `taller.html`, `scripts/pruebas/boton-buscar.cjs`.
**Base de datos, funciones e Info Plus:** nada.

**Pruebas (360, 390 y 1280 px):** boton-buscar, factura-buscador, factura-imei, factura-tres-fallas, facturar-pantalla, prefactura-compacta, prefactura-delivery, prefactura-dos-botones, prefactura-existencia-cero, buscador-smart, buscador-filtros, nivel-del-cliente e imei-no-sube pasan. `buscador-motion` da 2 fallos («línea nueva entra y el total rueda») que son idénticos en lo publicado: prueba vieja por actualizar. Sin desborde ni errores.
**Quedan igual (ofrecido al dueño):** «Artículo» del Kárdex y los campos con lupa de Inventario y Piezas.
**No verificado:** iPhone real y lector físico.
**Siguiente paso:** OK del dueño para publicar.
