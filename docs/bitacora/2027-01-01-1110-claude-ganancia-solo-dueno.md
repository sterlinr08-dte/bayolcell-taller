# 01-ene-2027 · Costo y ganancia del buscador: solo la cuenta del dueño (sin publicar)

- Pedido: «Lo puedes dejar pero solamente yo lo puedo visualizar, los empleados no» (captura de «Buscar artículo» con «+650 · 17%»).
- Qué es: ganancia = precio − costo; el % es sobre el precio de venta.
- Antes lo veía todo administrador. Ahora pide `esDueno()` en la ventana «Buscar artículo» (`taller-recepcion.js`, la misma de Factura y Prefactura) y en el costo de «Catálogo completo» (`_abCard` en `taller-app.js`).
- Los precios, la existencia y los permisos de nivel no cambian.
- Pruebas: `factura-buscador.cjs` 227 de 227 (empleado, otro administrador y dueño); Prefactura revisada con las tres cuentas; `prefactura-compacta.cjs` pasa.
- Pendiente: el sí del dueño para publicar.
