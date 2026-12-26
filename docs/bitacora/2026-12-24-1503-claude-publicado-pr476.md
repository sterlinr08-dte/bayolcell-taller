# Publicado el PR #476: pantalla Factura nueva (`caja30`, `sube2`)

- **OK del dueño:** «Sí, publícalo», 24-dic-2026, a la pregunta que nombraba la base de datos, las funciones y la pantalla.
- **Commit en `main`:** `df3d1ab`. Pruebas de GitHub 3 de 3. En vivo: los dos archivos iguales a los de `main`.
- **Base de datos:** `caja_factura_carro` aplicada y comprobada en el catálogo (acepta cantidad, quitado y descuento). No tocó datos.
- **Funciones:** `infoplus-factura-preparar` v15, `infoplus-factura-enviar` v13, `infoplus-facturas-taller` v5. Sin permiso contestan 403. En la v5 falta la palabra «ya» en un comentario de `factura-armar.ts`; el código es igual.
- **No se volvieron a desplegar** `infoplus-prefacturas-pendientes` ni `infoplus-empleados`: lo que usan de `factura-armar.ts` no cambió. Al dueño se le habló de cinco funciones y fueron tres.
- **Envío:** `INFOPLUS_FACTURA_ENVIO` no se tocó; solo envía la cuenta del dueño. No se hizo ninguna factura.
- **Sin comprobar con facturas reales:** venta directa, prefactura traída y cambiada (y si cierra en Info Plus), descuento. Tampoco la barra con el teclado del iPhone.
- **Sigue:** 3 facturas de prueba en Navarrete (3 NCF), cada una con aviso y su sí. Después, avisar en «Anular» si la factura ya está en un arqueo.
