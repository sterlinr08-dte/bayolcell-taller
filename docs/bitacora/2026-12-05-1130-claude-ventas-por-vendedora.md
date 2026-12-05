# Ventas por vendedora desde Info Plus (05-dic-2026)

**Pedidos del dueño**
- «La 1 y la 4, empieza con cuentas por cobrar». Cuentas por cobrar ya está publicada (PR #435), y ahora sigue la 4.
- «Esther es la vendedora y Yeilin la cajera; quien comisiona es la vendedora, no la cajera.»
- «En el taller concéntrame más en las ventanas de PC, la móvil no es tan importante.» Quedó anotado en MEMORIA §2.
- Eligió «Venta + ganancia» y que la pantalla abra en «Este mes».

## Qué manda Info Plus (verificado con un sondeo temporal, ya retirado con 410)
- `api/factura?fechainicial&fechafinal` viene **por renglón**: `FacturaID`, `FechaFactura`, `codempleado` (la vendedora), `codempleado3` (la cajera), `codlocalidad` (el mismo código de `api/almacen`: 1 Santiago, 4 Moca, 7 Navarrete), `CategoriaProducto`, `PrecioVenta`, `CantidadProducto` y `MontoCostos`.
  - `MontoCostos` es el costo del renglón completo, no el unitario: 3 × 1,100 trae costo 2,347.
  - Las facturas CO y CR son ventas.
  - Del 1 al 4 de diciembre hubo 512 renglones (unos RD$ 598 mil).
  - En noviembre hubo 2,822 renglones y la consulta tardó 0.9 s.
- `api/notacredito` trae las devoluciones con `CodigoFactura` (la factura original), `MontoItem` y `MargeBrutoItem`. **No salen restadas de `api/factura`**: la factura original sigue apareciendo completa.
- `api/vendedor` trae el código y el nombre.

## Qué se hizo
- **Edge `infoplus-ventas`** (versión 1, `verify_jwt` activo y solo administrador por `app_is_admin`):
  - recibe `{desde, hasta}`, con un máximo de 92 días;
  - devuelve los renglones compactos, los nombres de las vendedoras y de las sucursales, y las devoluciones;
  - cada devolución lleva la vendedora de su factura original; si esa factura es de antes del período, busca su día (máximo 10 días);
  - es solo lectura y la clave de Info Plus nunca sale del servidor;
  - sin sesión responde 401 (probado).
- **Capa `bc-ventas-vendedor.js`**, con el menú «Ventas por vendedora» en Administración y solo para el administrador. Pensada para PC:
  - botones Hoy / Esta semana / Este mes / Mes pasado, y fechas a mano;
  - filtros de sucursal y categoría;
  - tarjetas de venta neta, ganancia (% de margen), promedio por factura y devoluciones;
  - una tabla por vendedora con facturas, venta, devoluciones, venta neta, costo, ganancia, margen, promedio y % del total;
  - al tocar una vendedora se ve su venta por categoría y por sucursal;
  - botón Imprimir, la ⓘ `AYUDAS.ventasVend` y la frase «Info Plus no respondió · Reintentar» cuando falla.
  - Se apaga con `bc_ventas_off='1'`.
- Al filtrar por categoría no se restan las devoluciones, porque no traen categoría; la tarjeta lo dice.

## Pendiente
- **Comisión:** Info Plus manda `MontoComision` = 0. Si el dueño dice el % (por categoría o fijo), se agrega una columna «Comisión» con la venta neta.

## Pruebas
- `scripts/pruebas/ventas-vendedor.cjs`: **36 PASS** a 1280 y a 390 px:
  - cuentas de la venta neta, la ganancia y el margen;
  - la cajera no aparece como vendedora;
  - filtros, períodos y fechas, con el tope de 3 meses;
  - detalle e impresión;
  - mensaje de error sin RD$ 0;
  - el menú se oculta si no es administrador;
  - toques ≥ 44 px y campos de 48 px / 16 px, y la página no se desborda.
- Captura de PC: `docs/bitacora/img/ventas-vendedora-pc.png`.
- **No verificado** con los datos reales en la pantalla: se ve al publicar.

**Versión:** `bc-ventas-vendedor.js?v=20261205-vv1`. Sin publicar.
