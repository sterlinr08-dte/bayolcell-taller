# La ventana de artículos sale del botón «Buscar artículo» (SIN PUBLICAR)

**Pedido del dueño (01-ene-2027):** una animación al tocar «Buscar artículo» y abrirse la ventana, en Prefactura, Factura y las demás.

- `bcMov.abre(ventana, campo, fondo)` en `bc-movimientos.js`: el botón tocado se convierte en el campo de buscar y la ventana crece desde ahí (340 ms). Sin deformar letras: se usa recorte y desplazamiento, no escala.
- La llaman `taller-recepcion.js` (Prefactura y Factura), `abrirBuscadorArticulos` (Despachos, Ajuste, Kárdex y las demás) y `crm-consulta-precio.js`.
- Se puede escribir desde el primer instante. Con F2, el lector o escribiendo abre como antes. Sin movimiento con «reducir movimiento» y en PC sencilla (modo ligero). Se apaga con `bc_mov_off='1'`.
- **Pruebas:** nueva `buscar-abre.cjs` (390 y 1280 px): empieza encima del botón, el foco está dentro, termina en su sitio sin restos. Pasan también boton-buscar, factura-buscador, prefactura-existencia-cero y buscador-smart.
- **Sin probar:** iPhone real.
