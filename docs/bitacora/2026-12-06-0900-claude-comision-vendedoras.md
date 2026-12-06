# Comisión de vendedoras en la pestaña «Vendedoras» (06-dic-2026)

**Dueño:**
- «% sobre las ventas al contado y los ingresos».
- El %: «Yo lo pongo manual».
- El cobro cuenta para «la que vendió».
- Las devoluciones de contado «se restan».

**Fuente (verificada el 05-dic con noviembre):**
- `api/ingreso` trae los cobros de ventas a crédito. Cada cobro tiene `CodigoVendedor` y `CodigoCobrador`.
  - `FechaDocumento` es el día del cobro; `FechaTransaccion` es el de la factura.
  - En noviembre hubo 162 cobros.

## Qué se hizo
- **Tabla `vendedoras_comision`** (`mes`, `pct`), con RLS `app_puede_contabilidad`.
  - El primer intento con `drop policy` quedó esperando la aprobación del dueño. Se aplicó sin esa parte.
- **Edge `infoplus-ingresos`** (v1, `verify_jwt`):
  - permiso `app_puede_contabilidad`, solo lectura;
  - devuelve los cobros del rango (máximo 3 meses), filtrados por la fecha del cobro;
  - sin sesión responde 401.
- **`bc-ventas-vendedor.js` (`vv8`)**: sección «Comisión · mes».
  - Campo del % (48 px) con «Guardar», que se guarda por mes.
  - Tabla por vendedora: contado (facturas CO), devoluciones de contado (CN de una CO), ingresos (cobros), base y comisión.
  - No usa los filtros de tienda ni categoría, porque los cobros no traen tienda.
  - Si falta el %, la comisión sale «—» con el aviso «Ponga el % del mes».
  - Las ventas a crédito (CR) no cuentan al facturarse: cuentan cuando se cobran, como ingreso.
  - ⓘ `comisionVend`.

## Pruebas
- `ventas-vendedor.cjs`: **56 PASS** a 1280 y a 390 px.
  - Esther: 10,000 − 1,000 + 3,000 = 12,000. Michell: 5,000 + 2,000 = 7,000.
  - Con 2 %: 240, 140 y un total de 380.
  - El % se guarda por mes.
- Captura: `img/vendedoras-comision.png`.
- **No verificado:** los cobros reales en la pantalla (necesita una sesión real).

**Pendiente:** las devoluciones de facturas a crédito que ya se cobraron no se restan de los ingresos, porque Info Plus no las enlaza al cobro.
