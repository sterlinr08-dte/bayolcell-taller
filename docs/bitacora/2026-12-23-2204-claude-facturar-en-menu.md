# Facturar, independiente en la barra lateral (SIN PUBLICAR)

**Pedido del dueño:** «no debe estar en mi trabajo, tiene que estar independiente en la barra lateral como prefactura».

- Opción «Facturar» debajo de Prefactura, en la barra lateral. Sale con el permiso `ventas_facturar` o administrador, también en los modos «solo mi trabajo», «solo atención» y «solo móvil».
- Pantalla propia `v-facturar` (antes, ventana encima). Se quitó el botón de Mi trabajo. El de Arqueo sigue ahí.
- Una factura a medias se conserva al salir y volver. Desde Prefactura abre la misma pantalla.
- En PC las columnas se ajustan al ancho que deja la barra.
- Archivos: `taller.html`, `taller-app.js`/`min` (`fac2`), `taller-caja-factura.js` (`caja20`). Sin cambios en el servidor ni en la base.

**Pruebas:** menú 36 (nueva, 390, 1280 y 1600), pantalla 145, Prefactura a Facturar 48, menú del iPhone 17.
**No comprobado:** con una sesión real.
