# Factura: la ventana «Buscar artículo» sugiere sola

**Pedido del dueño (27-dic-2026):** «Hazme eso híper smart bien pensado». Sigue a la entrada anterior de este mismo día (factura-buscador).

**Estado:** en la rama `claude/factura-buscador`, **sin publicar**. La función de la base está escrita y **no creada**.

## Datos reales que lo justifican (Navarrete, 90 días)
- Alrededor de 1 de cada 3 facturas lleva más de un artículo.
- Lo que más se repite junto: cargador + cover, lámina + cover, templado + cover; con un celular, cargador, cover y lámina.

## Qué hace
- Al abrir sin escribir: **Va con esto** (hasta 4, según lo que ya está en la venta), **Más vendidos** (hasta 10) y **Todos**.
- Solo sugiere lo que tiene existencia en Navarrete y no está ya en la venta.
- Compatibilidad (`sirve()`): iPhone hasta el 14 lleva cargador Lightning; del 15 en adelante y las demás marcas, Tipo C. Lo que es solo de iPhone o de Android no se cruza. Por grupo nunca una pantalla o batería. Nada para celulares de teclas. Manda el equipo que hay en la venta y no sale más de dos por tipo.
- Si el cargador de siempre se agotó, propone el más vendido que sí le sirve.
- Al buscar, en empate sale primero lo que más se vende.
- Enter agrega solo si no hay duda: código exacto, resultado único o fila elegida con las flechas.
- Si el catálogo no carga, lo escrito pasa a la búsqueda directa del campo. Si la función falla o no existe, la ventana abre normal.
- El campo del lector conserva el foco cuando la cabecera se repinta.

## Base de datos
`20261227170000_factura_sugeridos.sql`: función de solo lectura sobre `infoplus_ventas`. Pide el permiso `ventas_facturar`, devuelve solo códigos (ni montos, ni costos, ni clientes) y no la puede llamar alguien sin sesión. El permiso es el mismo que usa `infoplus-factura-preparar`. La consulta completa se probó en producción en modo lectura y se revisó a mano lo que sugiere para 23 ventas; la función en sí no está creada. Si falla, la página no insiste hasta recargar.

## Pruebas
- `factura-buscador.cjs`: 161 comprobaciones a 390 y 1280, todas pasan (también con una prefactura jalada y con la cabecera repintándose al agregar, que en la primera corrida quitaba el foco al lector). ✕ 44×44, fichas de 89 a 119×44, botón de precio 131×44 y 137×44, campo 48.
- Prefactura: 0 diferencias de estilo y capturas idénticas (administrador, nivel Final, 390 y 1280).
- 13 pruebas de Factura y Prefactura pasan. `buscador-motion`, `prefactura-boton-precio` y `prefactura-stock-otras` fallan igual en `main`.
- `facturar-pantalla` carga Factura sin la ventana: prueba la búsqueda de respaldo.
- No verificado: Safari real ni sesión real de cajera.
