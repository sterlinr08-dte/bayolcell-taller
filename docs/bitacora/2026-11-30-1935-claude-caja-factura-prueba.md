# 2026-11-30 19:35 — Pantalla «Facturar» de la cajera, versión de prueba (sin publicar)

## Pedido
El dueño eligió la opción A, «la cajera cobra lo que ya está», empezando por Navarrete. Decidió además:
- la cajera **escribe o escanea el número** de la prefactura;
- la cajera **escanea el IMEI** de cada equipo.

Respondió «Sí, empieza» a la versión de prueba.

## Qué se hizo
- **Edge Function `infoplus-factura-preparar`** (v1, desplegada).
  - Revisa en el servidor el permiso `ventas_cobrar` o administrador. Sin permiso responde 403 (probado).
  - Lee la prefactura en la API móvil de Info Plus (`PreFactura?buscaruno`).
  - Valida: Navarrete (localidad 7), venta de contado, e IMEI en el almacén de la tienda y del artículo correcto (con `infoplus-imei-almacen`).
  - Arma el `FacturaModel` y lo **devuelve sin enviarlo**. **No tiene ningún POST a `Factura`.**
  - Usa el costo de `infoplus_articulos`. Un artículo lleva IMEI si tiene series en `infoplus_seriales`.
  - Vendedor en `codempleado2`. Info Plus pone el NCF. Formas de pago: 1 efectivo, 3 tarjeta, 6 transferencia.
- **`taller-caja-factura.js`** y su enlace en `taller.html` (`?v=20261130-caja1`).
  - Botón **«Facturar»** en Mi Trabajo, solo para quien tiene «Cobrar pagos».
  - Ventana con: número de prefactura, resumen (vendedor, cliente, **por mayor o cliente final**, líneas y total), IMEI, forma de pago y vista previa.
  - El botón «Facturar … (prueba)» solo avisa que no se envió nada.
  - Para apagarla: `localStorage.bc_caja_off='1'`.

## Pruebas
| Prueba | Resultado |
|---|---|
| Lógica con prefacturas reales (copia temporal, solo lectura) | 120993 (Navarrete, por mayor, RD$1,000) lista. 120942 (Navarrete, transferencia) lista, forma 6. 120889 (iPhone 14) pide 1 IMEI del artículo 2874. 120991 (Santiago) rechazada: «solo Navarrete». 999999: no encontrada. |
| Permiso | Sin sesión de usuario: 403. |
| Pantalla con Playwright, a 390 px y 1280 px, con datos de ejemplo | Ningún control mide menos de 44 px. Campos de 48 px con letra de 16 px. Botón principal de 54 px. Sin desplazamiento de lado. Capturas en `docs/bitacora/img/2026-11-30-caja-factura-*.png`. |
| Con una cajera real dentro del taller | **No verificado.** Falta probarlo después de publicar. |

## Pendiente para la factura real (no se activa sin el OK del dueño)
- Usuario de Info Plus de la cajera de Navarrete. Si se usa el del dueño, todas las facturas salen con él de cajero.
- Candado contra doble factura (tabla única por prefactura) y registro de quién facturó.
- Confirmar con Dagoberto qué es la serie R02 y las formas de pago 6 y 7.
- Primera factura real: una venta que el dueño apruebe; luego revisarla en Info Plus.

## Estado
- Rama `claude/caja-factura-prueba`, **sin publicar**.
- La Edge Function ya está desplegada, pero no la llama nada hasta que se publique la pantalla.
- `infoplus-sondeo-temporal` quedó apagada (410).
