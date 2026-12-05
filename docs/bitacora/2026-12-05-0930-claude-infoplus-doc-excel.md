# Info Plus: documento «documentacionapi.xlsx» que mandó el dueño (05-dic-2026)

- Es la documentación de la API **`apicliente`** de Dagoberto, la de reportes. Tiene 4 hojas: Comercial, Finanza, Operaciones y Adicionales.
- **Todas las rutas son de lectura (GET)**, con `basedatos` y `clave`.
- «COTIZACION» aparece como **leer** «pedidos de venta» (`api/cotizacion?fechainicial&fechafinal`). No hay forma de **crear** cotizaciones ni facturas.
- No cambia la conclusión de la bitácora 2026-12-05-0900: crear una cotización o una factura solo existe en la API móvil (`api.infoplusplatinum.com`, `POST Cotizacion` / `POST Factura`), con usuario y sesión.
- ⚠️ El Excel trae la **clave de la API escrita en los enlaces**. No se copió a ningún lado. Se le recomendó al dueño no reenviar ese archivo.
