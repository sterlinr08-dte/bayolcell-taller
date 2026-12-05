# Caja pasos 2 y 3: verificación con el código real y ajustes — Claude

Complementa la entrada `…-claude-caja-pasos-2-3.md`. Un revisor independiente pidió correr de verdad cada camino nuevo antes de pedir publicar. **Corrección a la entrada anterior:** la primera prueba del armado usó una copia recortada, no el archivo del repo. Ahora se repitió con el archivo exacto.

## Pruebas con el código exacto del repo (copia temporal sin permisos; ya desactivada, 410)
- **Armado compartido** (`_shared/factura-armar.ts`, el mismo contenido desplegado), con la prefactura real 120993 (RD$1,000):

  | Caso | Resultado | Formas de pago |
  |---|---|---|
  | Todo en efectivo | listo | `1:1000` |
  | 600 efectivo + 400 Popular | listo | `1:600 6:400`, banco BANCO POPULAR, ref A1B2C3 |
  | 500 efectivo + 500 equipo | listo | `1:500 7:500` |
  | Transferencia sin referencia | da su error | — |
  | Le faltan 100 | «Faltan 100.00» | — |
  | Santiago | rechazada | — |
  | Prefactura que no existe | rechazada | — |

  Lo que ve el navegador **no** trae costos ni el número completo de la cuenta.
- **Arqueo** (`infoplus-arqueo` v3, el mismo código con permisos simulados), con AN96 real:
  - `ver`: efectivo 45,500 · efectivo a depositar 45,500 · sobrante 10 · transferencias 2,200 · 4 cuentas.
  - `cerrar` rechazó, con su mensaje:
    - una suma equivocada (2,000 contra 2,200), con 422;
    - un banco falso, con 422;
    - un monto negativo, con 422;
    - un segundo cierre, con 409.
  - Un cierre válido (1,500 Popular + 700 Banreservas) guardó: Factura Contado 47,690 · Total Ing. General 47,690 · Total Venta General 47,690 · Sobrante 10 · Efectivo 45,500 / sistema 45,490 · Depositar 45,500 · Navarrete · 30-nov · reparto correcto.
  - La fila de prueba se borró en la misma llamada. `caja_cuadres`, `caja_facturas` y `caja_factura_pagos` quedaron en **0 filas**.

## Ajustes
- **Confirmación antes de cerrar** (cerrar no se puede deshacer). Muestra arqueo, tienda, fecha, efectivo a depositar y reparto, con «Después de cerrar no se puede cambiar», y los botones «Volver» y «Sí, cerrar» (54 px). `taller-arqueo.js` v arq7.
- **Quién cierra:** `ventas_cierre_caja` («Cierre de caja») ya está en la lista de permisos de `taller-app.js` y hoy no abre ninguna otra pantalla. Para que la cajera cierre, su rol necesita **los dos permisos**: «Facturar prefacturas (cajera)» y «Cierre de caja». Si no, cierra el administrador.

## Botón «Facturar» con las 4 respuestas posibles (Playwright, 1280 y 390 px, respuestas simuladas)
- **Apagado (423):** aviso informativo; la ventana sigue abierta y el botón se puede volver a usar.
- **Referencia repetida (409):** pide confirmar y reenvía con la confirmación.
- **Dudosa (504):** error, y el botón queda **bloqueado**.
- **Creada:** aviso de éxito con el número de factura y se cierra la ventana.

## Arqueo en pantalla (Playwright 1280 y 390 px)
- Reparto 1,500 + 700 = 2,200: el botón se enciende. Faltando 700, queda apagado.
- «Volver» deshace la confirmación y «Sí, cerrar» cierra.
- Casillas de 48 px con letra de 16 px, botones de 54 px, ningún control menor de 44 px y sin desplazamiento horizontal.
- Capturas: `img/2026-12-01-cuadre-cierre.png`, `img/2026-12-01-cuadre-confirmar-390.png` y `img/2026-12-01-cuadre-cerrado-390.png`.

## Sigue sin verificar
- Con una sesión real de cajera o de administrador: solo se probó sin sesión (403) y con permisos simulados.
- **No creé el secreto** `INFOPLUS_FACTURA_ENVIO`, así que el envío está apagado.
- Las funciones del servidor ya están desplegadas (arqueo v3, preparar v6, enviar v1). Las pantallas en vivo siguen funcionando igual, porque la respuesta trae los mismos campos de antes más otros nuevos. Las pantallas nuevas esperan el «Publícalo».

## Para el día que se encienda el envío (no es de este PR)
- Si la función se cae entre el bloqueo y el POST, la fila queda en «enviando» y hay que revisarla a mano.
- Las respuestas 408 y 409 de Info Plus hoy cuentan como rechazo claro. Revisarlo con Dagoberto.

## Pregunta abierta al dueño
Un cuadre cerrado no se puede corregir (banco equivocado, o Info Plus cambió algo después). ¿Quiere que el administrador pueda «reabrir» un cuadre, guardando el anterior? No se construyó sin preguntar.
