# 2026-11-30 21:11 — Facturar: banco y referencia en las transferencias, y pago dividido (sin publicar)

## Pedido
- El dueño: «Las transferencias vamos a ordenarlas bien». Se refería al pago por transferencia al facturar.
- Pidió la **distribución por banco en el cuadre** y aprobó el plan en 3 pasos:
  1. ahora: banco, referencia y pago dividido en «Facturar»;
  2. y 3. con la factura real: guardar y cuadre del día por banco.

## Diagnóstico (lectura de 160 facturas, ver MEMORIA)
- Hoy las transferencias van con la forma 6, **sin banco ni referencia**.
- Los pagos mixtos son frecuentes.
- La forma 7 es el intercambio de equipo.
- Info Plus tiene 4 cuentas: Popular …0755, Banreservas …9868, BHD …0011 y Ahorros …0029.

## Cambios
- **Edge `infoplus-factura-preparar` v4:**
  - acepta `pagos`: una o varias formas (efectivo 1, tarjeta 3, transferencia 6, equipo 7) que deben sumar el total;
  - cada transferencia exige una cuenta de la lista `cuentabanco` de Info Plus (validada en el servidor; el número completo no sale al navegador) y una referencia de 4 caracteres o más;
  - el equipo recibido exige una descripción;
  - máximo 2 transferencias;
  - arma `formasPago` con los montos por código, `efectivo`, `banco`, `cuenta` y `autorizacion` (referencia) de la primera transferencia, `banco2` y `monto2` de la segunda, y el comentario «Transf. Popular ···0755 ref …».
  - **No verificado** cómo usa Info Plus `monto`, `banco`, `cuenta` y `autorizacion` al crear: se confirmará con la primera factura aprobada.
  - Sigue sin ningún POST a `Factura`.
- **`taller-caja-factura.js` (`?v=20261201-caja4`), en el panel «Cobro»:**
  - cada pago tiene forma (Efectivo, Transf., Tarjeta, Equipo) y monto;
  - la transferencia muestra 4 botones de banco y el campo de referencia;
  - el equipo muestra el campo «Equipo recibido»;
  - «Dividir pago» agrega otra forma con lo que falta;
  - la línea «Falta RD$…» se vuelve «Pago completo»;
  - Alt+1 a Alt+4 cambian la forma del primer pago.
- **Ojo:** la pantalla que está en vivo (caja2) manda solo la forma. Con la Edge v4, si allí se elige «Transferencia», sale el error «elija a qué banco». Solo afecta la vista previa en vivo hasta publicar esta versión.

## Pruebas (Playwright, datos de ejemplo inventados)
- Recorrido a 1440 y 390 px: efectivo 15,000 + transferencia 4,000 a Popular con referencia → «Pago completo» y «Facturar» activo.
- Ningún botón mide menos de 44 px y no hay desplazamiento de lado.
- Capturas: `img/2026-11-30-caja-pagos-1440.png` y `img/2026-11-30-caja-pagos-390.png`.

## Siguiente
- Publicar con el OK del dueño (va junto con la versión de PC, PR #403).
- Pasos 2 y 3 cuando se active la factura real.
