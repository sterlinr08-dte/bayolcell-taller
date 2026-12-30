# Factura en PC: «Forma de pago» sin espacios largos

**Pedido del dueño:** «En la forma de pago en la Pc corregir los espacios largos».

**Causa:** cada dato ocupaba todo el ancho de la columna (unos 640 px), con el nombre a la izquierda y el valor lejos, a la derecha.

**Cambio** (`taller-caja-factura.js`, `?v=20261230-caja43`; solo cuando la hoja mide 760 px o más):
- Efectivo: «Recibido» y los billetes en la misma fila; «Devuelta» pegada a su monto.
- Transferencia y depósito: la referencia y «Confirmado en el banco» en la misma fila.
- Pago dividido: monto, zafacón y recibido en la misma fila.
- «Dividir pago» y «Pago completo» juntos.
- El aviso «Falta banco, referencia…» ya no repite palabras con dos pagos por banco (también en el celular).

**Sin cambios:** cálculos, envío a Info Plus y diseño del celular.

**Pruebas:** `facturar-pantalla`, `facturar-menu`, `factura-buscador` y `factura-tres-fallas` pasan. Capturas a 1905, 1366, 900 y 390 px con efectivo, transferencia, depósito, equipo y pago dividido; todo lo que se toca mide 44 px o más. No se probó con una cuenta real.

**Estado:** en la rama `claude/factura-pago-pc`, sin publicar. Espera el OK del dueño.
