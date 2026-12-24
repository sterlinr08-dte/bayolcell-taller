# Arqueo, independiente en la barra lateral (SIN PUBLICAR)

**Pedido del dueño:** «Sí, prepáralo en la barra lateral».

- Opción «Arqueo» debajo de Facturar, con pantalla propia `v-arqueo`. Se quitó el botón de Mi trabajo.
- La ven los mismos que antes: administrador, «Cierre de caja» o «Facturar prefacturas», también en los modos de una sola pantalla.
- Al salir y volver se conserva el arqueo abierto y se actualiza la lista. Si no carga, sale «Reintentar».
- El ícono anterior no existía en la letra de íconos del taller (salía vacío); ahora son monedas.
- Archivos: `taller.html`, `taller-app.js`/`min` (`arq1`), `taller-arqueo.js` (`arq9`). Sin cambios en el servidor ni en la base.

**Etapas acordadas:** el arqueo se sigue haciendo en Info Plus; el taller lo muestra y cierra el cuadre. Contar billetes desde el taller queda para después de probar las facturas. La ayuda pública de la API tiene `POST api/Arqueo`; **nunca se ha probado**.

**Pruebas:** arqueo en el menú 51 (nueva; 390, 1280 y 1600), cuadre por banco 12, Facturar en el menú 36, interfaz 29.
**No comprobado:** con una sesión real.
