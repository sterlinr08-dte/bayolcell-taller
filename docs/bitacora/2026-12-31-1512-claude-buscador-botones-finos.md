# Buscar artículo: botones de precio más finos (SIN PUBLICAR)

- Dueño, con captura: «aprovecha y corriges esos botones gigantes» (skill apple-design). Rama `claude/imei-como-prefactura`.
- El naranja lleno se repetía en cada renglón. Ahora el precio es texto y el color del nivel (naranja, azul, amarillo) va en un «+» de 30 px. Solo la fila marcada lo lleva lleno.
- Se mantienen las reglas anteriores: precio y agregar son un solo botón, y el color dice el nivel. El área de tocar sigue de 44 px de alto.
- Tarjetas de precio del detalle: tono suave en vez de relleno, y 168 px de ancho en PC. El stock pierde la pastilla y las mayúsculas, y las columnas quedan alineadas.
- Es la misma ventana en Factura y Prefactura. Solo `taller-recepcion.css` (`g18`).
- `taller-tactil.css` fuerza `min-width` y la letra de los botones con `!important`: por eso aquí se usa `width` y la letra va en el texto de adentro.
- Pruebas: `factura-buscador` y `factura-imei` pasan. `prefactura-boton-precio`, `buscador-motion` y `prefactura-stock-otras` ya fallaban igual sin este cambio: están desactualizadas.
