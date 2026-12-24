# Facturar: correcciones de la auditoría

- **Dueño:** «Manda las correcciones» (desde el chat del proyecto). No es un «Publícalo».
- **Descuento** (`_shared/factura-armar.ts`): líneas menos descuento tiene que dar el total. Antes una prefactura con descuento nunca dejaba facturar. Si el por ciento y los pesos no coinciden, o el total no cuadra, sigue frenada. Pantalla y ticket dicen el descuento.
- **Regalo** (`_shared/factura-cambios.ts`): agregar un artículo en RD$ 0 es solo de administrador. Es lo más cerrado; falta que el dueño decida si alguien más puede regalar y qué.
- **Notas:** MEMORIA y REGLAMENTOS al día con los PR #464 y #465. Se trae la bitácora de la publicación de #465.
- **Muse:** el PDF diario de cierre lo hace Muse. Lo nuevo va ahí, solo para el dueño.
- **Datos (solo lectura):** 0 de 100 prefacturas de Navarrete hechas en el taller llevan descuento; en Santiago, 4 de 16. Una de esas 4 no da el neto con lo guardado en el taller: seguiría frenada.
- **Sin cambiar:** permisos, empleados, comentario de la prefactura y `preciooriginal`.
- **Total en el celular:** se partía en dos renglones desde el #465, por el texto de la caja. Ya va en uno.
- **Pruebas, con datos inventados:** servidor 103, pantalla 115, Prefactura a Facturar 45 a 390 y 1280 px.
- **No comprobado:** que Info Plus tome el descuento igual en una factura hecha por la API; una prefactura real con descuento en esta pantalla.
- **Estado:** rama `claude/facturar-correcciones`. Sin publicar ni desplegar.

## Microcopy

El dueño agregó «Y MICROCOPY». Mensajes de Facturar acortados según `DESIGN.md`; los frenos no cambian.

| Antes | Después |
|---|---|
| Necesita el permiso «Facturar prefacturas (cajera)» · No tiene permiso para facturar prefacturas (cajera) | No tiene permiso para facturar |
| El envío real a Info Plus todavía está apagado. Falta la confirmación de Dagoberto… | Envío apagado. Facture en Info Plus |
| La prefactura N es de otra tienda. Por ahora solo se factura Navarrete | Es de otra tienda. Solo se factura Navarrete |
| Es una venta a crédito. En esta etapa solo se factura de contado | Es a crédito. Factúrela en Info Plus |
| El IMEI (completo) no está en Navarrete como uno de los equipos de esta prefactura (puede estar vendido…) | El IMEI ···1234 no está en Navarrete o es de otro modelo |
| La suma de las líneas (300) no es igual al total de la prefactura (270)… | Los artículos suman RD$ 300.00 y el total es RD$ 270.00. Revísela en Info Plus |
| Info Plus no lleva en inventario X | X está fuera de inventario |
| No se pudo leer la lista de cuentas de banco de Info Plus | No se pudieron leer los bancos |
| Faltan 50.00 por cobrar · Los pagos pasan del total por 50.00 | Faltan RD$ 50.00 por cobrar · Los pagos pasan por RD$ 50.00 |
| Info Plus no contestó a tiempo. NO la vuelva a facturar: revise en Info Plus… | Info Plus no contestó. No la facture otra vez. Revísela en Info Plus |
| Info Plus contestó algo que no se entiende. NO la vuelva a facturar… | Respuesta no clara. No la facture otra vez. Revísela en Info Plus |
| La referencia R (banco) ya se usó… Si es la misma transferencia pagando dos prefacturas, confirme | La referencia R de banco ya se usó en la prefactura N |
| No hay conexión · No hay conexión con el sistema · No se pudo conectar | Sin conexión. Intente de nuevo |
| Al enviar, si se corta: No se pudo conectar. Intente de nuevo | No se confirmó. Revísela en Info Plus |

El último evita que la cajera repita una factura que sí pudo entrar. El candado del servidor sigue igual.
