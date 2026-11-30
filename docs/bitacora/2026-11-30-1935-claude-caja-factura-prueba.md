# 2026-11-30 19:35 — Pantalla «Facturar» de la cajera, versión de prueba (sin publicar)

## Pedido
El dueño eligió la opción A, «la cajera cobra lo que ya está», empezando por Navarrete. Decidió además:
- la cajera **escribe o escanea el número** de la prefactura;
- la cajera **escanea el IMEI** de cada equipo.

Respondió «Sí, empieza» a la versión de prueba.

## Qué se hizo
- **Edge Function `infoplus-factura-preparar`** (v2, desplegada).
  - Revisa en el servidor el permiso `ventas_cobrar` o administrador. Sin permiso responde 403 (probado).
  - Lee la prefactura en la API móvil de Info Plus (`PreFactura?buscaruno`).
  - Valida que sea de Navarrete (localidad 7) y de contado. Si es de otra tienda, responde sin mostrar líneas ni cliente.
  - Valida cada IMEI con `listaserie` de Info Plus (`codalmacen=7` y el artículo): el equipo tiene que estar **hoy** en Navarrete y ser del artículo de la línea. Un equipo ya vendido no pasa.
  - Un artículo lleva IMEI si Info Plus tiene series de él, en las compras o en `listaserie` de cualquier almacén.
  - Si la suma de las líneas no da el total, es un error y no deja facturar.
  - Al navegador no le manda los costos: solo descripción, cantidad, precio y si lleva IMEI.
  - Muestra un **aviso fijo**: la cajera debe confirmar que la prefactura no se facturó ya. `buscaruno` devuelve también prefacturas ya facturadas (la 120942 de Navarrete coincide con CO00100204), y `PreFactura?codCliente&facturado=` devuelve los datos del cliente, no prefacturas.
  - Arma el `FacturaModel` y lo **devuelve sin enviarlo**. **No tiene ningún POST a `Factura`.**
  - Arma la factura completa en el servidor, con el costo de `infoplus_articulos`, el vendedor en `codempleado2` y `cobrada: false`, como en las facturas leídas. Info Plus pone el NCF. Formas de pago: 1 efectivo, 3 tarjeta, 6 transferencia.
- **`taller-caja-factura.js`** y su enlace en `taller.html` (`?v=20261130-caja1`).
  - Botón **«Facturar»** en Mi Trabajo, solo para quien tiene «Cobrar pagos».
  - Ventana con: número de prefactura, resumen (vendedor, cliente, **por mayor o cliente final**, líneas y total), IMEI, forma de pago y vista previa.
  - El botón «Facturar … (prueba)» solo avisa que no se envió nada.
  - Para apagarla: `localStorage.bc_caja_off='1'`.

## Pruebas
| Prueba | Resultado |
|---|---|
| Copia temporal con la misma lógica, sin la revisión de permiso; solo lectura | IMEI **vendido** 352048888808691 en la 120889: **rechazado**. Un IMEI real que hoy está en Navarrete (artículo 2874): aceptado y lista. Sin IMEI: pide 1 IMEI. Santiago (120991): rechazada sin mostrar datos. Accesorio (120993) con transferencia: lista, forma 6. |
| La función real | Desplegada (v2). Sin sesión de usuario responde 403. **Su camino real (con una cajera) nunca se ha ejecutado:** la primera vez será cuando alguien la use. |
| Pantalla con Playwright, a 390 px y 1280 px, con **datos de ejemplo inventados** | Ningún control mide menos de 44 px. Campos de 48 px con letra de 16 px. Botón principal de 54 px. Sin desplazamiento de lado. Capturas en `docs/bitacora/img/2026-11-30-caja-factura-*.png`. |
| Quién ve el botón | Todos los que tienen «Cobrar pagos»: Alejandro, Kenifer, Michelle, Omir y Yosmeiry (rol «Servicio al cliente»), más los administradores. Es decir, **también los vendedores**. |

## Pendiente para la factura real (no se activa sin el OK del dueño)
- Usuario de Info Plus de la cajera de Navarrete. Si se usa el del dueño, todas las facturas salen con él de cajero.
- Candado contra doble factura (tabla única por prefactura) y registro de quién facturó.
- Saber distinguir en Info Plus una prefactura ya facturada (preguntar a Dagoberto).
- Decidir si el botón lo ven solo las cajeras (un permiso nuevo) o todos los que cobran.
- Confirmar con Dagoberto qué es la serie R02 y las formas de pago 6 y 7.
- Primera factura real: una venta que el dueño apruebe; luego revisarla en Info Plus.

## Estado
- Rama `claude/caja-factura-prueba`, **sin publicar**.
- La Edge Function ya está desplegada, pero no la llama nada hasta que se publique la pantalla.
- `infoplus-sondeo-temporal` quedó apagada (410).
