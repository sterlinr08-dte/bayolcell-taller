# 14-dic-2026 11:15 (RD) · Claude · Prueba de los enlaces contables de Info Plus (solo lectura)

## Pedido del dueño
- Primero **solo probar**, sin tablas ni pantallas, `transaccioncontable` de noviembre 2026 con las llaves guardadas. Decir cuántos registros trae, qué campos y si los montos se parecen a ventas y gastos reales.
- Lo mismo con `catalogocuentas`, `saldosybalances`, `cuentabanco`, `transaccionbanco`, `balancebanco`, `nomina`, `cxp` y `pagoproveedor`. Entregar una tabla.
- No conectar ni sincronizar, no cambiar funciones existentes, no publicar.
- Aparte: por qué `compras_infoplus` tiene solo 2 registros.

## Cómo se probó
- La clave de Info Plus solo existe como secreto de las Edge del taller, y ninguna función existente consulta estas rutas.
- Por eso se creó una función **nueva y temporal**, `infoplus-contable-sondeo-20261214`:
  - solo GET;
  - solo esas 9 rutas, una por llamada;
  - token de un solo uso, que no se guarda en el repo;
  - caducaba sola a las 17:30 UTC;
  - devuelve solo resúmenes: filas, campos, sumas, fechas mín./máx. y sumas por un campo. Nunca filas ni la clave.
- Se llamó directo desde la sesión, así que no quedó nada en `net._http_response`.
- **Ya está retirada**: la versión 2 responde 410. El código de la versión de prueba está en `docs/sondeos/2026-12-14-infoplus-contable-sondeo.ts`, sin el token.
- No se tocó ninguna otra función, tabla ni pantalla.

## Resultado

| Enlace | ¿Trae datos? | Registros (nov-2026) | Último mes con datos |
|---|---|---:|---|
| `transaccioncontable` | Sí | 11,270 | Dic-2026 (al 14-dic: 5,253) |
| `catalogocuentas` | Sí | 414 cuentas | No aplica (catálogo) |
| `saldosybalances` | Sí | 15 cuentas | Dic-2026 (periodo 2026-12, 16 cuentas) |
| `cuentabanco` | Sí | 4 cuentas | No aplica (catálogo) |
| `transaccionbanco` | Sí | 145 | Dic-2026 (al 14-dic: 82) |
| `balancebanco` | Sí | 4 | Dic-2026 (periodo 2026-12) |
| `nomina` | **No** | 0 | Ninguno (0 de 2020 a hoy) |
| `cxp` | Sí | 753 (no filtra por fecha) | Dic-2026 (fecha más reciente: 14-dic) |
| `pagoproveedor` | **No** | 0 | Ninguno (0 de 2020 a hoy) |

### `transaccioncontable`, noviembre 2026
- **Campos:** Empresa, CodigoEmpresa, FechaFinanciera, FechaFiscal, Moneda, CodigoMoneda, NombreCuentaContable, CodigoCuentaContable, DimensionFinanciera, CodigoDimensionFinanciera, CodigoLedgerAccount, TipoMovimiento, MontoContable, MontoTransaccion, MontoReporte, FechaTransaccion, CuentaContable, Monto, Origen, CentrodeCosto, UnidaddeNegocio.
- **Todos los montos vienen en positivo:** no hay columna de débito ni de crédito. `TipoMovimiento` es un código (13, 15, 21, 23, 24, 30 o 47), no el lado del asiento.
- **Ventas: cuadran al peso.**
  - Ventas Dpto. 1 + Dpto. 2 = RD$ 4,695,653 = facturas CO + CR de noviembre en `infoplus_ventas` (RD$ 3,869,433 + RD$ 826,220).
  - Costos de mercancías RD$ 3,525,242.84 = costo de CO + CR + CN de la copia.
  - Descuentos y devoluciones: RD$ 509,540 (las CN de la copia suman RD$ 260,240; el resto serían descuentos).
- **Gastos: no se parecen a la realidad.**
  - Solo hay «Otros gastos extraordinarios» (RD$ 59,366) y «Pérdida cambiaria» (RD$ 49,886).
  - El equilibrio de noviembre, cargado a mano, suma unos RD$ 1,002,897 entre las 4 tiendas (alquiler, nómina, luz…).
  - El catálogo **sí tiene 115 cuentas de gastos**, pero en noviembre y diciembre solo se usan esas 2. `CentrodeCosto` sigue vacío.

### Los demás enlaces
- **`catalogocuentas`:** CodCatalogo, Descarga, Descripcion, Tipo (145 «Control», 269 «Auxiliar»), Origen, Grupo (151 activos, 96 pasivos, 16 capital, 29 ingresos, 7 costos, 115 gastos), Columna606, Columna607.
- **`saldosybalances`:** los mismos campos de cuenta, más Periodo, Saldo y Balance. Una fila por cuenta y periodo. Saldo de noviembre: RD$ 16,923,664.38, sin signo.
- **`cuentabanco`:** Cuenta, Banco, Moneda (4 cuentas).
- **`transaccionbanco`:** TipoTransaccionBancaria, Fecha, CuentaBancaria, Monto, Origen, Banco, Moneda. Suma de noviembre: RD$ 980,600.
- **`balancebanco`:** 4 cuentas, periodo 2026-12, balance total RD$ 10,986,622.
- **`cxp`:** proveedor, fechas, antigüedad, tipo de transacción, Monto, Valor y Balance. No filtra por fecha: trae todo desde jul-2024. Balance total: RD$ 73,582,294.78.
- **`nomina` y `pagoproveedor`:** responden bien (HTTP 200, «OK») pero vacías. En Info Plus no se registra ni la nómina ni los pagos a proveedores. Coincide con el mapa del 30-nov.

## Aparte: `compras_infoplus` solo tiene 2 registros (causa, sin corregir)
- `infoplus-compras-sync` (v16, del 24-jun) **no escribe en `compras_infoplus`**.
  - Lee `GET /compra` y guarda el par artículo–proveedor en otra tabla, `infoplus_art_prov` (1,426 filas, fecha más reciente 23-jun-2026).
  - No tiene tarea programada: se corrió a mano en junio.
- `compras_infoplus` es otra cosa: es el **comprobante local** que guarda la pantalla de Reacondicionados al tocar «Registrar en Info Plus» (`taller-app.js`, `_ejecutarRegistroCompraIP`, después de `infoplus-compra-crear`).
  - Solo se usó con el lote 202607-0002, compra C00001947.
  - Un registro es del 23-jul (6 equipos) y el otro es su actualización del 27-jul (15 equipos).
  - Es la única compra con `infoplus_compra_pedido` en `equipos_refurbish` (15 equipos).
- Ninguna función, trigger ni tarea programada de la base escribe en `compras_infoplus`. `infoplus-compra-crear` solo envía la compra a Info Plus.
- **Además:** el 30-nov, `GET /compra` vino vacío en el mapa de la API. Aunque se programara la sincronización, hoy no traería compras.

## Pendiente / siguiente
- Para el estado de resultados hace falta el **lado** de cada monto (débito o crédito). Preguntar a Dagoberto qué significa `TipoMovimiento`, o si hay un campo de signo.
- Si se quiere sacar gastos de Info Plus, la contadora tendría que registrar los gastos en esas 115 cuentas. Hoy no lo hace.
- No se conectó ni sincronizó nada.
