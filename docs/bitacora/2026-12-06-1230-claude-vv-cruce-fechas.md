# Ventas por vendedora: cruce de fechas entre consultas (06-dic-2026)

**Dueño:** si se elige noviembre y enseguida diciembre, diciembre carga primero. Cuando termina la consulta vieja de noviembre, reemplaza las cifras y las facturas, pero el encabezado sigue diciendo diciembre, y el impreso sale mal. Pidió:
- que cada consulta guarde sus fechas;
- que solo la más reciente actualice los datos, el error y el «Cargando»;
- que «Imprimir» esté apagado hasta que las cifras sean del período;
- que el encabezado del impreso salga del mismo resultado que las cifras.
- No cambiar los cálculos ni el detalle de facturas.

**Causa:** en `cargar()`, al llegar la respuesta se guardaba `armar(..., st.desde, st.hasta)`, es decir, con las fechas de la pantalla **en ese momento** y no con las de la consulta. Además, cualquier respuesta, aunque fuera vieja, ponía `st.datos`, `st.error` y `st.cargando`.

**Arreglo** (`bc-ventas-vendedor.js?v=20261206-vv9`):
- Cada consulta guarda `desde`/`hasta` al empezar y lleva un número de turno.
- Al volver, si ya no es la más reciente, no toca nada: ni datos, ni error, ni «Cargando».
- Los datos se arman con las fechas propias de la consulta (`D.desde`/`D.hasta`), y de ahí salen el encabezado de la pantalla y el del impreso.
- `cifrasAlDia()`: hay datos, no hay otra consulta en camino y `D` es del período elegido. Si no se cumple, «Imprimir» queda apagado, y `imprimir()` también lo revisa por dentro.
- La comisión usa el mismo turno, y el botón «Reintentar» de la comisión se arregló para no pasarle el evento como turno.
- Cálculos y detalle de facturas sin cambios.

**Pruebas**
- Nueva `scripts/pruebas/vv-cruce-fechas.cjs`: noviembre lento (1.8 s, RD$9,000) y diciembre rápido (RD$2,000), en PC y celular, más el caso en que noviembre falla. **32 PASS.**
  - Al terminar las dos consultas, la pantalla y el impreso siguen en diciembre con RD$2,000.
  - Sin error ni «Cargando».
  - «Imprimir» queda apagado mientras carga y encendido al final.
- **Con la versión publicada (vv8) la misma prueba falla** (7 FAIL en PC: pantalla, impreso e «Imprimir»). Así se confirma que la prueba reproduce el error.
- `ventas-vendedor.cjs`: 56 PASS (sin cambios en cálculos).

## Adición (misma entrega, antes de unir)
- El asesor pidió probar también el **orden contrario**: noviembre contesta rápido mientras diciembre sigue cargando.
  Se agregaron 2 casos («diciembre lento» con noviembre bien y con noviembre fallando), en PC y celular.
  A mitad de camino se comprueba: sin 9,000, sin «No se pudo cargar», sigue «Cargando» e «Imprimir» apagado.
- Resultado con el arreglo: **64 PASS · 0 FAIL** (`vv-cruce-fechas.cjs`) y **56 PASS** (`ventas-vendedor.cjs`).
- Con la versión publicada (vv8): el caso de PC da 7 FAIL y la prueba se detiene por tiempo (`TimeoutError`), así que no llega al celular.
  Corriendo solo los casos nuevos (`SOLO_LENTO=12`): **22 PASS · 10 FAIL**. La prueba reproduce el error en los dos órdenes.
- Aviso de Imprimir acortado a «Cargando el período».
- Mientras carga un período nuevo, se ven las cifras del anterior con sus propias fechas e «Imprimir» apagado (medio segundo aprox.). No es el error.
