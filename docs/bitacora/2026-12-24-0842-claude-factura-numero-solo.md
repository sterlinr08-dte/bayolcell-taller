# Facturar: el taller busca el número solo y los rechazos no quedan bloqueados (SIN PUBLICAR)

- **Dueño:** «Si te autorizo» (leer Info Plus y preparar las dos correcciones, sin publicar), 24-dic-2026. Mandó fotos de la CO00101585 y de la CO00101582.
- **Rama:** `claude/factura-numero-solo`. Nada desplegado.

## Lectura en Info Plus (solo lectura; el sondeo temporal quedó apagado, 410)
- **122424 → CO00101585**, NCF R0200099479. Vendedor y cajero 6, comentario «Facturado desde el taller · Prueba 3», efectivo 300.00. Los campos que no dependen de la venta son iguales a los de la CO00101581.
- **Prefactura 122424:** `CantidadFacturada` 1 (quedó facturada). 122422 y 122423 siguen en 0.
- **Numeración:** CO00101583 y CO00101584 no existen. Lo más probable es que los gastaran los dos intentos fallidos. **NCF sin hueco:** 477, 478, 479.
- «Contado» sin marcar es normal: la CO00101582 también sale así.
- La CO00101582 ya está en el arqueo AN118 y su botón de anular se ve apagado.

## Cambios
- `_shared/factura-respuesta.ts` (nuevo): decide por el `Status` de la respuesta, nunca por el texto.
- `infoplus-factura-enviar`: si dice «creada», primero lo anota y después busca el número por tienda, día, hora con segundos, comentario y total. Guarda número y NCF. Si no lo encuentra o hay dos iguales, no adivina: «Factura creada. Búsquela en Hechas.» y sigue bloqueada.
- Con un error dentro de un 200: «rechazada» solo si se comprueba que no quedó factura y que la prefactura sigue sin facturar. Si no se puede comprobar, sigue «en duda».
- `infoplus-facturas-taller`: al confirmar guarda también el NCF; si Info Plus dijo «creada», no se puede liberar ni hay que esperar 2 minutos.
- Pantalla `caja24`. Sin migraciones: la hora y el comentario enviados van en `caja_facturas.ticket`.
- El simulador de las pruebas ahora contesta lo mismo que Info Plus contestó de verdad.

## Pruebas (Info Plus simulado)
Servidor 151 y 61; pantalla 159, 69, 36 y 48. Todas pasan.

## Pendiente
- Con el «Publícalo»: desplegar las dos funciones y unir el PR. Después el dueño confirma la 122424 en Hechas (así guarda el NCF) y luego la anula.
- **Sin verificar:** la búsqueda automática con una factura real.
- **Antes de publicar:** ensayo de solo lectura de la búsqueda con la CO00101585 (y con la hora cambiada, que no debe hallar nada). No se guardó cómo contesta exactamente Info Plus un número que no existe. Pide aviso y sí del dueño.
- Una factura «creada» sin número que se anule en Info Plus antes de confirmarla en Hechas queda sin salida en pantalla: confirmar primero, anular después.
- La búsqueda tiene un tope de 12 s por intento.

## Ensayo con Info Plus real (solo lectura) y OK del dueño
- Dueño: «Si siempre estás autorizada», a la pregunta de hacer el ensayo y, si salía bien, publicar las dos correcciones.
- Con la hora 08:30:08 encontró CO00101585 · R0200099479 en 1.2 s; con 08:30:09 no encontró nada.
- Un número que no existe contesta HTTP 200 con `{Status:400, "Factura no válida", Data:[]}`. El código acepta solo esa respuesta como «no existe»; cualquier otra es una falla y queda en duda. Servidor: 153 y 61 pruebas.
