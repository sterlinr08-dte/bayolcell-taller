# Etiquetas de precio desde Info Plus (módulo 2 de Moca) — 04-dic-2026

**Pedido del dueño:** «Sí, sigue con el módulo 2».
- La etiqueta lleva modelo, GB, IMEI y precio.
- Datos de Info Plus.
- Impresora 2connect 2C-LP47B.

**Cambio (rama `claude/etiqueta-precio-infoplus`, SIN PUBLICAR).** Capa nueva `bc-etiqueta-precio.js` (`?v=20261204-ep1`). No toca `taller-app.js`.
- En «Etiquetas» agrega el botón «Etiquetas de precio (Info Plus)».
- La ventana lista los celulares del almacén, uno por IMEI, con `infoplus-imei-almacen` en modo `almacen_todo` y el `precio` normal de `infoplus_articulos`.
  - El modelo sale sin «CELULAR».
  - Los GB se sacan de la descripción y se pueden corregir antes de imprimir.
  - Si el artículo no tiene precio, no se puede marcar.
- El admin elige el almacén; los demás ven el de su sucursal.
- Tamaños: 2.25×1.25" (el de Moca, por defecto), 2×1", 3×2" y 50×30 mm. El tamaño se recuerda en el equipo.
- Hay buscador, «Marcar todos», «Imprimir 1 de prueba» e «Imprimir N etiquetas» (54 px).
- Imprime por QZ como imagen si está conectado; si no, por el navegador, con `@page` del tamaño de la etiqueta.
- Solo lectura. Apagar con `localStorage bc_eprecio_off='1'`.

**Pruebas:** `scripts/pruebas/etiqueta-precio.cjs` → **24 PASS** a 390 y 1280 px.

Capturas: `img/etiqueta-precio.png` y `img/etiqueta-precio-ventana-movil.png`.

**No verificado:**
- La impresión real en la 2connect.
- Los IMEI reales de Info Plus.
- Si `precio` es el precio al público que espera el dueño.

**Pendiente:** publicar con su OK; después el módulo 3 (etiqueta de estante con ubicación, repuestos de Info Plus).
