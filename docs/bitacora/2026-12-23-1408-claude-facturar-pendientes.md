# Pantalla «Facturar»: pendientes, bloqueo y devuelta (rama, SIN PUBLICAR)

**Dueño (23-dic-2026):** «Sí, empieza la pantalla en una rama». Antes: «sí se puede» bloquear una prefactura ya facturada; la cajera no modifica precio, solo con permiso; no recibe pagos con tarjeta desde septiembre.

## Qué se comprobó en Info Plus (solo lectura)
- `Prefactura` de la API de consulta ya responde (en noviembre fallaba): trae `CantidadOrden` y `CantidadFacturada`. Con `entregada=` sigue fallando.
- Acierta en 122310 y 122381 (facturadas) y en 121132 (pendiente). **Falla en 122311**, facturada con otro precio, otro nivel y un regalo: sale 0. Por eso un 0 no prueba que esté pendiente.
- Ninguna ruta da el número de factura de una prefactura. `Factura.codprefactura` viene vacío en la API móvil.
- Vendedor = `codempleado2`; cajera = `codempleado3` (solo API de consulta). Formas de pago confirmadas con la tabla que mandó el dueño: 1 efectivo, 2 cheque, 3 tarjeta, 6 transferencia, 7 intercambio de equipo, 11 nota de crédito.
- La API de consulta ya trae `formasPago` en factura, `documentos` en ingreso y `CodigoFactura`/`CodigoLocalidad` en cxc.
- Funciones temporales `infoplus-rutas-sondeo-20261223`, `infoplus-factura-sondeo-20261223` e `infoplus-prefactura-sondeo-20261223`: retiradas (410). Se pueden borrar.

## Cambios
- `_shared/prefactura-estado.ts` (nuevo): facturada / en parte → bloquea; venta parecida (misma tienda, artículos y desde esa fecha) o sin poder comprobar → la cajera confirma. Nunca se da por pendiente sin leerla.
- `_shared/factura-armar.ts`: usa esa revisión, acepta empezar sin forma de pago y propone el IMEI guardado si hoy está en la tienda.
- `infoplus-factura-enviar`: repite la revisión antes de enviar. **Sigue apagado (423 antes de leer o escribir nada).**
- `infoplus-prefacturas-pendientes` (nueva, solo lectura): Navarrete, 15 días, hasta 20.
- `taller-caja-factura.js` (`caja7`): lista de pendientes, bloqueo, recibido y devuelta, resultado con NCF. Sin «Tarjeta» en pantalla.

## Qué hace solo
| Antes | Ahora |
|---|---|
| Escribir el número | Tocarla en la lista, o escribirlo |
| Mirar en Info Plus si ya se facturó | Lo revisa y bloquea |
| Calcular la devuelta | La calcula |
| Escanear siempre el IMEI | Viene puesto si el taller lo guardó |

## Pruebas
- `scripts/pruebas/facturar-servidor.mjs`: 28 bien. `scripts/pruebas/facturar-pantalla.cjs`: 70 bien a 390 y 1280 px. Info Plus simulado.
- **No probado:** con datos reales, en un iPhone ni con la sesión de una cajera.

## Pendiente
- Desplegar las funciones y publicar (con el «Publícalo» del dueño). Orden: primero funciones, luego pantalla. La pantalla publicada hoy sigue funcionando con las funciones nuevas (probado simulado).
- Cambio de precio, nivel y artículos con permiso: segunda entrega. Hoy nadie puede cambiarlos en esta pantalla.
- `preciooriginal`: el taller manda el precio y las facturas reales traen 0; preguntar a Dagoberto.
- Dagoberto: por qué 122311 sale en 0, número de factura en `Prefactura`, cajero y arqueo de una factura hecha por la API.
