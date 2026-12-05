# Cuentas por cobrar desde Info Plus (05-dic-2026)

**Dueño:** «Sobre la API, vamos a integrarla al taller y sacarle provecho» → eligió **1 (cuentas por cobrar)** y **4 (ventas por vendedor)**: «empieza con cuentas por cobrar».

**Sondeo** (Edge temporal `infoplus-cxc-sondeo-20261205`, solo lectura, devolvía solo agregados; **ya retirada**, responde 410 y se puede borrar):
- `api/cxc` actual trae **230 facturas de 50 clientes**, con un balance de **RD$ 1,591,561**.
- Antigüedad: 1 al día; 104 de 1–30 días; 60 de 31–60; 12 de 61–90; **53 de más de 90**.
- Campos: NombreCliente, CodigoCliente, FechaTransaccion, FechaVencimiento (igual a la de la venta), DiasVencimiento, NombreVendedor, Monto, Balance…
- **No trae número de factura, sucursal ni cobrador.** Solo hay moneda RD$.

**Hecho:**
- Edge **`infoplus-cxc`** (v1, desplegada, `verify_jwt` true):
  - solo administrador, revisado con `app_is_admin` y la sesión de quien llama;
  - hace GET de `cxc` y GET de `cliente` (para el teléfono);
  - la clave no sale del servidor;
  - sin sesión responde 401 (probado).
  - Código en `supabase/functions/infoplus-cxc/`.
- Capa **`bc-cxc.js`** (`?v=20261205-cxc1`, rama `claude/cxc-infoplus`, SIN PUBLICAR):
  - menú «Cuentas por cobrar» en ADMINISTRACIÓN, solo para admin;
  - resumen: total, clientes y lo de más de 90 días;
  - filtros: chips de antigüedad, vendedor y búsqueda por nombre, código o teléfono;
  - lista por cliente de mayor a menor; al tocarlo salen sus facturas;
  - botón Imprimir.
  - Solo lectura: no escribe a clientes ni a Info Plus. Apagar con `bc_cxc_off='1'`.

**Pruebas:** `scripts/pruebas/cxc-infoplus.cjs` → **24 PASS** a 390 y 1280 px.

**Siguiente:** publicar con el OK del dueño; después, el punto 4 (ventas por vendedor).
