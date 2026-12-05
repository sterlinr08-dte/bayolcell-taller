# Ventas por vendedora: lista de facturas al tocar la vendedora (05-dic-2026)

**Dueño:** preguntó qué eran las 10 facturas del código 6. Luego, a «¿Agrego la lista de facturas al tocar una vendedora?», respondió «Sí, agrégala».

**Qué hace**
- En el detalle de cada vendedora, debajo de «Por categoría», «Por sucursal» y «Promedio», sale la tabla «Facturas · N».
- Columnas: factura, fecha, tienda, qué (categorías), venta y ganancia.
- Orden: de la más nueva a la más vieja.
- Devoluciones en rojo, con la palabra «devolución» y montos en negativo («−RD$ 500»). No cuentan en N.
- Respeta los filtros de sucursal y categoría.
- Se desliza dentro de su caja (420 px de alto).
- Ajuste de CSS: `.vv-det > td`, para que la tabla interna no herede la alineación del detalle.

**Versión:** `bc-ventas-vendedor.js?v=20261205-vv5`.

**Pruebas:** `ventas-vendedor.cjs` 46 PASS (antes 42). Se agregaron la lista de Esther con la devolución arriba y el conteo «Facturas · 2».
