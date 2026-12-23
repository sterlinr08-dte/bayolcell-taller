# Ficha del empleado: código de Info Plus obligatorio y «Cobra en caja»

- **Pedido:** «Sí, empieza con la ficha del empleado» (opción A: a todos menos los técnicos).
- **Archivos:** `taller-empleado-infoplus.js` (nuevo), `taller.html`, `taller-app.js` y su `.min`, `bc-permisos-listas.js`, `taller-caja-factura.js`, `_shared/factura-cajero.ts`, `_shared/factura-armar.ts`.
- **Función nueva:** `infoplus-empleados`. Solo lectura, solo administradores, devuelve código y nombre. Sin desplegar.
- **Cambio frente a lo propuesto:** «Cajera» no es un tipo aparte, es el interruptor «Cobra en caja». Un tipo nuevo le quitaba Prefactura y Yosmeiry hace las dos cosas.
- **Un solo dato:** «Cobra en caja» y «Permisos de esta persona» guardan lo mismo y ahora se mueven juntos. Los permisos se guardan con la ficha, después de revisarla; antes quedaban guardados aunque la ficha no pasara.
- **Se quitó:** el aviso «Info Plus nunca ha usado el código», que saltaría con toda cajera que no vende, y el «Guardar igual» con un código repetido.
- **Efecto a saber:** Michelle es de Santiago, así que con esto no puede cobrar prefacturas de Navarrete.
- **Pruebas:** ficha 64 a 390 y 1280 px (campos de 48 px con letra de 16; botones de 44), pantalla Facturar 107, servidor completo, Prefactura a Facturar, sesión. Todo con datos inventados.
- **No verificado:** la lista real de Info Plus en esta pantalla (la ruta respondió 37 empleados el 30-nov) ni la ficha con una sesión real.
- **Base de datos:** sin migraciones ni cambios de datos.
- **Estado:** rama `claude/facturar-cajero`, sin publicar.
