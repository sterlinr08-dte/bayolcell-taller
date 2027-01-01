# Factura: un solo total grande y naranja solo para cobrar (SIN PUBLICAR)

- Dueño: «Mándaselo a Claude Code», respuesta a una propuesta visual para «Buscar artículo» y Factura basada en un reel de diseño. «Buscar artículo» ya salió en el PR #501. Rama `claude/factura-un-total`.
- **Un solo total:** se oculta el del cuadro de Artículos/Subtotal/Descuento y crece el de la barra de cobrar (34 px en PC, hasta 28 px en el celular). Probado con un total de siete cifras a 360, 390, 920, 1024 y 1280 px: no choca con nada.
- **Naranja solo para cobrar.** Pasan a neutro: íconos rápidos, «Cambiar» del cliente, botón Prefactura, «Dividir pago», el negro del nivel y el crema de la franja y de la tabla. Verde y ámbar quedan como estados.
- **Espacios** entre bloques a 8 y 16 px, y esquinas de Forma de pago encajadas (20, 12 y 8 px). Íconos: ya eran una sola familia.
- El crema venía de la hoja de Prefactura (24-dic-2026). Prefactura no se tocó: quedan distintas hasta que el dueño decida.
- El nivel elegido ahora es blanco. Los colores de nivel del buscador (naranja, azul, amarillo) no se cambiaron: chocan con la regla de un solo acento y los decide el dueño.
- No cambian textos, cálculos, precios, permisos ni envío. Solo estilos de `taller-caja-factura.js` (`caja48`).
- Pruebas simuladas: todas las de Factura pasan. Botones de 44 px o más a 390 y 1280. Falta verla en el iPhone.
