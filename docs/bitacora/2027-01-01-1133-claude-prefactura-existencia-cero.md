# 01-ene-2027 · Prefactura con existencia en 0 (sin publicar)

- Pedido: «Habilitar que en prefactura permita prefacturar con existencia en 0 pero facturar no».
- Dónde se frenaba: solo en la pantalla (botón apagado en «Buscar artículo» y `_rpProblemasFactura` al guardar). `infoplus-prefactura-crear` no revisa existencia.
- Cambio: en 0 el artículo se agrega con su precio, la línea avisa «Sin existencia: no se podrá facturar» y se guarda. Archivos: `taller-app.js` (`_rpEnCero`), `taller-recepcion.js` (`frena`), `taller-prefactura.js/.css`.
- No cambia: Factura sigue bloqueada en la ventana y en el servidor (`factura-armar.ts`); con existencia mayor que 0 la cantidad no pasa de lo que hay (dueño, 23-oct-2026); lo que lleva IMEI sigue pidiendo un IMEI de la tienda.
- Pruebas: `prefactura-existencia-cero.cjs` nueva 28; `prefactura-instantanea` 16 (actualizada a la regla nueva), `prefactura-compacta` 49, `prefactura-a-facturar` 51, `prefactura-linea-referencia` 22, `prefactura-precio-minimo` 23, `factura-buscador` 227, `facturar-pantalla` 331, `factura-imei` 100. Info Plus simulado.
- No verificado: que Info Plus real acepte una prefactura en 0 (por la API salta la existencia, según la lectura del 23-dic-2026).
- Pendiente: el sí del dueño para publicar.
