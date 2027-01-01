# 01-ene-2027 · Elegir una opción ya no sube la ventana

**Pedido del dueño:** «Arreglar que cuando elijo una opción la ventana sube al inicio de la ventana».

## Diagnóstico
- **Prefactura, ventana de IMEI:** al tocar un IMEI de la lista, `taller-app.js` y `taller-prefactura.js` devolvían el cursor al campo de arriba. Eso arrastra la ventana al inicio y en el teléfono abre el teclado.
- **Las dos ventanas de IMEI:** los elegidos salen encima de la lista y la empujaban hacia abajo.
- **Factura en el teléfono:** con el cursor en «Buscar», cambiar el nivel de precio movía la página 462 px.
- Los demás botones de Factura (pago, banco, billetes, cantidad) y de Prefactura se midieron y no suben la página.

## Cambio
- `taller-prefactura.js`: el cursor vuelve sin mover la ventana; en el teléfono solo si ya estaba en el campo. En PC sigue listo para el lector.
- `taller-app.js`: con la ventana de IMEI abierta no enfoca por su cuenta. `taller-app.min.js` regenerado con `scripts/minificar.sh`.
- `taller-prefactura.css`: con más de 6 IMEI, los elegidos tienen su espacio fijo (dos renglones, con desplazamiento propio).
- `taller-caja-factura.js`: la lista se queda donde estaba al elegir; repintar la cabecera y cerrar una ventana ya no mueven la página.
- Versiones: `det2`, `caja51`, `imei1`.

## Pruebas
- Nueva `scripts/pruebas/imei-no-sube.cjs` (390 y 1280 px, 40 IMEI inventados): 13 fallas antes, todo pasa después.
- Sin fallas: factura-imei, facturar-pantalla, factura-buscador, prefactura-compacta, prefactura-linea-referencia, prefactura-a-medias, prefactura-confiable, prefactura-delivery.
- No se tocó Info Plus, la base ni las funciones del servidor.

## Estado
Rama `claude/ventana-no-sube`, sin publicar. Falta verlo en el iPhone del dueño.
