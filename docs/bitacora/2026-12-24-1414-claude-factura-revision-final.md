# 24-dic-2026 · Factura: revisión final antes de enseñarla (sin publicar)

Completa a la entrada «factura-pantalla-construida». Revisión del asesor y correcciones.

- Una venta directa ya no avisa «prefactura facturada» con número vacío.
- La barra de cobrar va fija, como en Prefactura. Medida a 390, 1000, 1280 y 1600 px.
- Medidas: todo lo que se toca ≥44 px, campos 48, botones de cobrar 54, sin ancho de más.
- Smart: jala, suma, repone el nivel del cliente, escanea el IMEI con su artículo, avisa el mínimo antes del servidor y no pierde lo escrito.

| Antes | Después |
|---|---|
| Facturar (menú y título) | Factura |
| Guardar e imprimir | Cobrar e imprimir · Cobrar |
| Número de prefactura | Número, cliente o artículo |
| Cambiar · Listo · Regalo | se cambia en la misma fila; regalo = precio 0 (administrador) |

**Pruebas:** pantalla 273, menú 52, cobradas y arqueo 99, Prefactura a Factura 51; servidor 153, 76 y 65. Siete pruebas más de Prefactura pasan. `raspa-y-gana`, `prefactura-stock-otras` y `prefactura-boton-precio` fallan igual en `main`.

**Para que el dueño decida:** la regla también toca a Michelle; en Prefactura todavía se puede escoger «Por mayor»; Factura no lleva descuento; la cajera puede agregar, quitar y cambiar cantidades de una jalada (cambia lo dicho el 23-dic, que solo hablaba de precio).

**No verificado:** factura real sin prefactura; factura real de una jalada con cantidades o líneas distintas, y si esa prefactura queda cerrada en Info Plus; la barra con el teclado del iPhone.

**Al publicar:** desplegar las 5 funciones que usan `factura-armar`: preparar, enviar, facturas-taller, prefacturas-pendientes y empleados.
