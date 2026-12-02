# «Traer del almacén Taller»: cada equipo dice de qué compra vino (LISTO, sin publicar) — Claude

- **Pedido del dueño (02-dic-2026, foto de la pantalla):** «Aquí se puede poner de qué compra viene ese equipo».
- **Fuente de verdad (verificada en la base `vkhwdvjtowrhkhqavnvk`):** tabla `infoplus_seriales` (compras de Info Plus sincronizadas): `imei`, `factura`, `proveedor`, `fecha`, `costo`. Tiene 2,255 IMEI, todos con factura, proveedor y fecha (compras del 04-ene-2025 al 30-nov-2026; última sincronización 02-dic-2026). Los 6 IMEI de la foto del dueño aparecen ahí (por ejemplo `352590370787065` → compra `C00001583`, YVES BAYOL, 11/04/2025, RD$11,768.00).
- **Cambio (solo pantalla; no se tocó la base ni Info Plus):** `taller-app.js`, función `traerDelTaller()`:
  - Después de armar la lista, busca la compra de cada IMEI en `infoplus_seriales` (una consulta por cada 150 equipos).
  - Debajo de cada equipo sale: «Compra C00001583 · YVES BAYOL · 11/04/2025 · costó RD$ 11,768.00». Si no aparece: «Compra: no aparece en las compras de Info Plus».
  - El «Costo» de arriba sigue siendo el costo actual del artículo en Info Plus (con él se crea el lote); el de la compra es lo que costó ese equipo en esa compra. Pueden ser distintos. **No se cambió con qué costo se crea el lote.**
  - El buscador ahora también busca por número de compra y por proveedor. La ayuda (ⓘ) lo explica.
  - Si la consulta de compras falla, la lista sale igual, sin la compra.
  - `taller.html`: `taller-app.min.js?v=20261202-trt1`. `taller-app.min.js` regenerado con `scripts/minificar.sh`.
- **Pruebas:** `scripts/pruebas/traer-taller-compra.cjs` (nuevo) a 390 px y 1280 px: **26 PASS · 0 FAIL**. Filas de 97 px (celular) y 67 px (PC), letra de la compra 13 px, buscador 48 px, sin desborde ni errores de JS. Captura: `docs/bitacora/img/2026-12-02-traer-taller-compra-movil.png`.
- **No verificado:** con la sesión real del administrador en bayolcell.com (la prueba usa datos inventados y una base simulada).
- Rama `claude/traer-taller-compra`. Pendiente: «Publícalo».
- Idea para después (no hecha): guardar la compra dentro del equipo del lote, para verla también en la ficha.
