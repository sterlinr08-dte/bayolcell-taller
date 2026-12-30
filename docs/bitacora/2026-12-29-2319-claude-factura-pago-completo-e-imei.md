# Factura: «Pago completo» y el IMEI corto — rama, SIN publicar (30-dic-2026)

- **Pedido del dueño:** «Si enséñame» a corregir los dos avisos de Factura que encontraron los usuarios simulados.
- **1. «Pago completo»:** solo miraba si los montos sumaban el total. Ahora sale cuando además se recibió el efectivo completo y el banco tiene cuenta, referencia y confirmación (la misma regla del servidor: referencia de 4 o más). Si falta algo que ya se dice en la pantalla, no se repite. Efectivo sin escribir lo recibido: «Falta lo recibido»; antes los botones salían apagados sin explicación.
- **2. IMEI:** «IMEI incompleto: 5 de 15 dígitos», «Escanee o escriba el IMEI» o «Ese IMEI ya está puesto», debajo del campo. Se quita al escribir.
- **Archivos:** `taller-caja-factura.js` (`caja42`) y `taller.html`. No cambia qué se puede cobrar, ni el servidor, ni Info Plus.
- **Pruebas:** `facturar-pantalla.cjs`, 327 comprobaciones a 390 y 1280 px: todo OK, con las nuevas de estos dos casos. No se probó con cuenta real.
- **Rama:** `claude/factura-avisos`. Espera su «Publícalo».
