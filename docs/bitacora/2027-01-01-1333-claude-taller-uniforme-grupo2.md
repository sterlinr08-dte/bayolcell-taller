# 01-ene-2027 · Taller uniforme, grupo 2: inventario y compras

- **Pedido:** el estilo de Factura en todo el taller, por grupos; cada uno se enseña antes de publicar.
- **Pantallas:** Inventario, Artículos, Compras y proveedores (con el proveedor y el lote abiertos), Despachos, Inventario físico, Piezas solicitadas y Liquidación de aduana. Llevan la clase `uni` en `taller.html`.
- **Un solo naranja por pantalla:** Nueva compra, Nuevo lote, Sincronizar, Hacer despacho, Empezar a contar, Cuadrar, Guardar (liquidación). «Abrir», «Ver Lotes», «Continuar», «Cargar existencia» e «Imprimir» (liquidación) pasan a blanco.
- **Pestañas y filtros elegidos:** oscuros. En el teléfono, Compras / Proveedores ahora dicen su nombre (antes solo el icono).
- **Fuera:** franja roja del proveedor, encabezados azules del lote, barras de color de Piezas solicitadas, morado de Liquidación, dos botones verdes de «Comparar costos con Info Plus».
- **Teléfono:** los botones de Despachos van de dos en dos; «Agregar equipo» ya no sale cortado.
- **Archivos:** `taller-uniforme.css`, `taller.html`, `taller-app.js` (color del filtro de categorías del conteo) y su versión minificada.
- **Pruebas:** mismos controles que en `main` para el dueño y para un empleado con permisos, en 12 estados, a 1280 y 390; sin desborde a 360. Pasan compra-liquidar, conteo-pantalla, despacho-vendedores, despacho-navarrete, hoja-conteo-imei, serie-articulo, traer-taller-compra y costo-pieza-oculto.
- **Sin comprobar:** un iPhone real.
- **Estado:** sin publicar.
- **Último ajuste:** en Piezas solicitadas, «Entregar», «Confirmar recibida» y «Aprobar extra» van en naranja y «Solicitar pieza (sin equipo)» en blanco.
- **Revisión contra lo publicado (bd75570, servido aparte):** el estilo nuevo queda limitado a las siete pantallas; las del grupo 1 salen idénticas en 30 capturas. Mismos botones y mismos montos a la vista para el empleado con permisos en los 12 estados (esto reemplaza la comparación de arriba, que era contra esta misma rama).
- **Liquidación en el teléfono:** gastos y resumen van uno debajo del otro; los campos de cantidad e impuesto ya no salen de 30–36 px.
- **Conteo del empleado:** su filtro de categorías usa el mismo color que el del administrador.
- **Prueba `conteo-pantalla`:** una medida del instante del toque en «Contar caja» falla a veces si se corren varias a la vez; sola pasa.
