# Facturar: correcciones de la auditoría

- **Dueño:** «Manda las correcciones» (desde el chat del proyecto). No es un «Publícalo».
- **Descuento** (`_shared/factura-armar.ts`): líneas menos descuento tiene que dar el total. Antes una prefactura con descuento nunca dejaba facturar. Si el por ciento y los pesos no coinciden, o el total no cuadra, sigue frenada. Pantalla y ticket dicen el descuento.
- **Regalo** (`_shared/factura-cambios.ts`): agregar un artículo en RD$ 0 es solo de administrador. Es lo más cerrado; falta que el dueño decida si alguien más puede regalar y qué.
- **Notas:** MEMORIA y REGLAMENTOS al día con los PR #464 y #465. Se trae la bitácora de la publicación de #465.
- **Muse:** el PDF diario de cierre lo hace Muse. Lo nuevo va ahí, solo para el dueño.
- **Datos (solo lectura):** 0 de 100 prefacturas de Navarrete hechas en el taller llevan descuento; en Santiago, 4 de 16. Una de esas 4 no da el neto con lo guardado en el taller: seguiría frenada.
- **Sin cambiar:** permisos, empleados, comentario de la prefactura y `preciooriginal`.
- **Total en el celular:** se partía en dos renglones desde el #465, por el texto de la caja. Ya va en uno.
- **Pruebas, con datos inventados:** servidor 102, pantalla 115 a 390 y 1280 px.
- **No comprobado:** que Info Plus tome el descuento igual en una factura hecha por la API; una prefactura real con descuento en esta pantalla.
- **Estado:** rama `claude/facturar-correcciones`. Sin publicar ni desplegar.
