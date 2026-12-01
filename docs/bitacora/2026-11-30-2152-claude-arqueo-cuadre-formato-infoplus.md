# Arqueo: el cuadre cierra con el formato de Info Plus — Claude

**Pedido del dueño:** «Recuerda ese cuadra tiene que cerrar con el formato de infoplus». **Regla permanente:** el cuadre del arqueo en el taller usa los mismos nombres y las mismas cuentas que la pestaña «Detalle» del Arqueo de Caja de Info Plus.

**Qué da la API** (sondeo temporal de solo lectura, ya desactivado):
- `Arqueo?codarqueo=` trae `fcon`, `fcre`, `ingreso`, `dsv`, `desembolso`, `permuta`, `fide`, `recarga`, `renta`, `completivo`, `devtarjeta`, `tarjetadealer` y otros.
- `detallearqueo` viene vacío. **No trae** la lista de facturas ni la de anuladas: eso solo se ve en Info Plus.

**Cuentas, comprobadas con la captura de AN96:**
- Total Ing. General = Factura Contado + Cobros − Total DSV = **47,690** ✅
- Total Venta General = Contado + Crédito = **47,690** ✅
- Sobrante = Total recibido − Total Ing. General = **10** ✅
- Desembolsos = 0 ✅
- AR1981: 105,200 + 24,900 − 20,000 = 110,100, igual al recibido, así que cuadra.
- **No verificado:** si Info Plus resta los desembolsos en el Total Ing. General (en los arqueos revisados es 0).

**Cambio** (`taller-arqueo.js`, v arq5):
- La pestaña «Ventas y cuadre» pasa a llamarse **«Detalle (cuadre)»**, con las filas de Info Plus: Factura Contado, Factura Crédito, Cobros, Total DSV y Desembolsos.
- Debajo, 4 cuadros como la columna derecha de Info Plus: Total Ing. General, Total Venta General, Sobrante/Faltante y Desembolsos. Cierra con la franja «Cuadra con Info Plus» o «Sobrante/Faltante».
- En el ticket, la sección 3 es «Detalle (como Info Plus)» con las mismas cifras. Se quitó la sección «Ventas del día», que quedaba repetida.

**Pruebas:** Playwright a 1440 y 390 px en las 3 pestañas. Ningún botón mide menos de 44 px y no hay desplazamiento horizontal. Captura: `img/2026-11-30-arqueo-cuadre-infoplus.png` (datos de ejemplo del caso AN96).

Rama `claude/arqueo-cuadre-infoplus`. Sin publicar.
