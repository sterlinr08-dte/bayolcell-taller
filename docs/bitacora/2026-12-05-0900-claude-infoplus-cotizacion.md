# Info Plus: ¿factura desde el taller a través de cotización? (05-dic-2026)

**Dueño:** «Que se pueda crear factura desde el taller a través de cotización; confirma si la API así funciona».

**Revisado:** solo lectura de la ayuda pública `https://api.infoplusplatinum.com/Help` (API móvil). No se llamó a ninguna ruta con datos.

| Ruta | Qué dice la ayuda |
|---|---|
| `POST api/Cotizacion` (y `?puntodeventa`, `?offline`) | Existe. Campos: codcotizacion, codcliente, nombre, codempleado, codlocalidad, codnivelprecio, total, impuesto, descuento, credito, fecha, hora, comentario, `detallesCotizacion`, `seriales` (IMEI). **Sin NCF.** |
| `GET api/Cotizacion?buscaruno&codcotizacion` | Leer una cotización. |
| `POST api/Factura` | El modelo trae **`codcotizacion`** y también `codprefactura`, `ncf`, `formasPago`, `seriales` y `detallesFactura`. |

**Conclusión:**
- La API **sí tiene** las dos piezas: crear la cotización y una factura que la referencia (`codcotizacion`).
- **No está documentado** si `POST Factura` con `codcotizacion` copia las líneas solo o hay que mandarlas igual. Ninguna ruta tiene descripción.
- **Crear la factura es el mismo `POST Factura`**:
  - gasta un NCF real;
  - necesita un usuario de Info Plus con sesión.
- La cotización **no resuelve** con qué usuario se factura. Solo deja el documento previo sin gastar NCF, igual que la prefactura que ya se usa.
- No verificado: el comportamiento real. Probarlo gasta un NCF; hace falta preguntarle a Dagoberto o hacer una prueba aprobada por el dueño.
