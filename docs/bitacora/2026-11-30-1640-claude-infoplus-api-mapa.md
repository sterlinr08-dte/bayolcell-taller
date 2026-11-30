# Claude: mapa completo de la API de Info Plus (30-nov-2026)

## Origen
Dagoberto mandó `documentacionapi.xlsx` dos veces.
- 4 hojas: Comercial, Finanzas, Operaciones y Adicionales. Unas 55 rutas GET en `apicliente.infoplusplatinum.com/api/<ruta>?basedatos=bayol&clave=…`.
- La 2.ª versión solo cambia la hoja Adicionales, que pasa de `la27comercial` (otra empresa, de ejemplo) a `bayol`.
- **Las direcciones del Excel traen la clave escrita. No se copió al repo.**

## Prueba
- Función temporal `infoplus-sondeo-temporal`, **solo lectura**. Ya está **desactivada** (devuelve 410); se puede borrar desde el panel.
- Fechas del 28 al 29-nov; contabilidad por tramos del 1 al 29-nov.
- No guardó nada. Las respuestas en `net._http_response` se borraron.

| Estado | Rutas |
|---|---|
| ✅ Con datos | `transaccioncontable`, `saldosybalances`, `Factura` (MontoComision **= 0**, trae codempleado/2/3 y codlocalidad), `vendedor` (45), `cobrador` (48), `cxp` (717), `cxc` (217), `balancebanco` (4 cuentas), `transaccionbanco`, `notacredito`, `DocumentosCliente`, `factura?presupuesto=true`, `ingreso?presupuesto=true`, `TransaccionInventario`, `inventario` (77 s), `inventarioactual` (117 s), `articulo`, `cliente`, `proveedor` (120), `catalogocuentas` (414), `almacen` (6), `zona`, `moneda`, `cuentabanco`, tipos de documento, `listaarticulos` (corta y listaserie) |
| ⚪ Vacías | `nomina`, `compra`, `pagoproveedor`, `documentosproveedor`, `ingreso`, `saldo`, `saldoproveedor`, `cotizacion`, `cotizacionproveedor`, `ordencompra`, `notaproveedor`, `activofijo`, `AdquisicionActivoFIjo`, `depreciacion`, `presupuesto`, `EvaluacionProveedor` |
| ❌ Error | `prefactura` («Input string was not in a correct format», también con `entregada=true`); `RecepcionCompra` («Column 'ProveedorOrden' does not belong to table») |

## Hallazgos para el punto de equilibrio
- La contabilidad de noviembre en Info Plus solo tiene estas cuentas:
  - inventario, caja, bancos, cuentas por cobrar y por pagar;
  - ventas Dpto. 1 y 2, costo de mercancías y descuentos;
  - otros gastos extraordinarios (59K), pérdida cambiaria (50K) e ingresos diversos.
- **No hay cuentas de gastos operativos** (alquiler, nómina, luz) y `CentrodeCosto` viene vacío. Los gastos del equilibrio **no se pueden sacar de Info Plus**: se siguen cargando a mano.
- `Factura.MontoComision` = 0: Info Plus no guarda las comisiones. Hay que preguntarle a Dagoberto.
- `vendedor` sí da la lista de vendedores (antes se creía que no).

## Siguiente
- Preguntas para Dagoberto:
  - ¿se pueden registrar las comisiones?
  - ¿se puede activar el centro de costo por tienda?
  - ¿por qué falla `prefactura`?
- Posibles usos:
  - usar `vendedor` para validar códigos de empleados;
  - usar `cxp` y `balancebanco` en un tablero de caja (solo lectura).
