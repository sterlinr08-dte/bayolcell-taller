# Tres arreglos de la prueba con usuarios simulados — rama, SIN publicar

- **Pedido del dueño:** «Sí, corrige esos tres» (prefactura que se borra, fecha de mañana, incentivo doble).
- **1. Prefactura a medias:** entrar a la pantalla llamaba siempre a `_rpInit()`. Ahora `_rpAlEntrar()` conserva lo que no se ha guardado. Empieza en blanco si no hay nada, si ya se guardó, si se carga otra prefactura u orden, o con «Nueva».
- **2. Fecha:** `toISOString()` da la hora universal; desde las 8 p. m. ya decía el día siguiente. `_fechaRD()` y `_horaRD()` en la prefactura (las dos formas de crearla) y en los tickets de incentivo (técnico y administrador).
- **3. Incentivo doble:** candado `_incGuardando` en las dos pantallas de registro. Si falla, deja intentar de nuevo.
- **Archivos:** `taller-app.js`, `taller-app.min.js` y su versión en `taller.html`. Sin cambios en la base, Info Plus ni funciones del servidor. No se corrigieron datos viejos.
- **Pruebas:** `scripts/pruebas/prefactura-a-medias.cjs` (nueva), 42 comprobaciones a 390 y 1280 px con el reloj a las 10:30 p. m.: todo OK; en la versión publicada fallan 21. Siete pruebas viejas de Prefactura: OK. `prefactura-boton-precio` y `prefactura-stock-otras` se caen igual en la versión publicada.
- **Fuera de este arreglo:** otras pantallas (gastos, compras, asientos, financiamientos) también proponen la fecha en hora universal; las notas de una orden siguen sin candado; recargar la página borra la prefactura a medias.
- **Rama:** `claude/tres-arreglos`. Espera su «Publícalo».
