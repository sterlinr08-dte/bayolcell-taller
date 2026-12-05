# El código 6 de Info Plus es el dueño, no Yves (05-dic-2026)

**Dueño:** preguntó qué eran las 10 facturas de «Yves» en Ventas por vendedora y luego dijo: «Si el código 6 soy yo».

**Qué se encontró**
- Las 10 facturas son de noviembre (vista «Mes pasado»), por RD$ 75,150, casi todas de Navarrete. En diciembre hay 6.
- `api/vendedor` de Info Plus le pone al código 6 el nombre «ESTERLIN ESPINAL». La pantalla decía «Yves» porque así se había anotado el 07-nov en `CODIGOS_IP` de `conta-equilibrio.js`.

**Cambio**
- `conta-equilibrio.js`: `'6': { nombre: 'Esterlin Espinal', vende: false }`. Sigue sin meta de vendedor, igual que antes.
- `bc-ventas-vendedor.js`: `NOMBRES_IP['6'] = 'Esterlin Espinal'`.
- `meta_vendedoras_hoy` sigue excluyendo el código 6, así que no cambia nada en las metas.
- Versiones: `conta-equilibrio.js?v=20261205-pe32` y `bc-ventas-vendedor.js?v=20261205-vv4`.

**Pruebas**
- ventas-vendedor: 42 PASS.
- equilibrio-mejoras y equilibrio-demora: «Todo bien».
