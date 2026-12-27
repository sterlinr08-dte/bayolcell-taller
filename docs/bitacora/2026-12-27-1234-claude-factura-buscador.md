# Factura usa la ventana «Buscar artículo» de Prefactura

**Pedido del dueño (27-dic-2026):** foto de la ventana de Prefactura en el iPhone y «Ponlo así en factura también».

**Estado:** en la rama `claude/factura-buscador`, **sin publicar**. Solo pantalla: no toca funciones del servidor, base de datos ni InfoPlus.

## Qué cambia
- Tocar el campo de Factura, F2 o escribir una letra abre la misma ventana: fichas, logos, existencia, precio en el botón, detalle e IMEI.
- Un solo código: `buscadorArticulos(v, art, fx)` en `taller-recepcion.js`. Sin `fx` es la Prefactura de siempre; Factura pasa sus reglas desde `abrirBusca()` en `taller-caja-factura.js`.
- Los estilos se ampliaron con `:is(#v-recepcion,#v-facturar)` (mismo peso) en `taller-recepcion.css`, `taller-prefactura.css` y `bc-buscador-motion.css`; el movimiento y la ✕ valen para las dos.

## Reglas de Factura que se mantienen
- Siempre almacén 7 (Navarrete) y el nivel de esa venta; en el detalle los otros niveles solo se ven.
- Todo entra por `agregar()`: lo quitado de una prefactura vuelve con el precio que traía, y el botón muestra ese precio.
- **Existencia 0 no se factura (dueño, 27-dic-2026: «Existencia en 0. No puede facturar»):** el botón sale apagado («8 en otras» o «Sin stock») y tampoco entra por el lector, el código ni el catálogo. Si la copia del taller dice 0, el lector, el código y el catálogo preguntan en vivo (`infoplus-existencia-art`, solo lectura) por si acaba de llegar. El servidor ya lo frenaba desde el 23-dic.
- Efecto: las pegas 1357 y 1451 salen en 0 en el taller (InfoPlus no las devuelve en su lista), así que no entran en una factura directa.
- El artículo se relee de la base al agregar; si tarda más de 1.5 s o falla, entra con lo que se ve.
- El lector y los números siguen entrando por el campo sin abrir la ventana. Dentro de ella, un código que no existe no agrega otro artículo con Enter.
- Con la ventana abierta, F9 y F10 no hacen nada.

## Pruebas
- Nueva `factura-buscador.cjs`: 111 comprobaciones a 390 y 1280 (cajera y administrador), todas pasan.
- Prefactura antes y después, cerrada, abierta, con detalle y buscando: estilos calculados iguales y capturas idénticas a 390 y 1280.
- Pasan 13 de Factura y Prefactura. `buscador-motion`, `prefactura-boton-precio` y `prefactura-stock-otras` fallan igual en `main` (buscan partes que ya no existen).
- No verificado: Safari real, catálogo real ni sesión de cajera.
