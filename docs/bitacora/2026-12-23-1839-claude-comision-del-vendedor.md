# Comisión a nombre de quien vende

- **Pedido del dueño:** «La comisión tiene que ser a nombre de quien vende, no de quien cobra». «Quien cobra es cajera, pero quienes comisionan son los vendedores».
- **Revisión (solo lectura):** `infoplus-ventas-sync`, `infoplus-ingresos`, `bc-ventas-vendedor.js` y las funciones `contribucion_vendedor`, `meta_vendedoras_hoy`, `ventas_vendedora_detalle` y `ventas_diarias_vendedor` usan al vendedor. Ninguna lee `codempleado3`.
- **Cambio:** `factura-armar.ts` frena una prefactura sin vendedor. Completa la entrada `2026-12-23-1850` (cajero), cuya hora quedó adelantada.
- **Regla:** en `REGLAMENTOS.md`, «Quién comisiona».
- **Pruebas:** `facturar-servidor.mjs`, con tres casos nuevos.
- **Estado:** rama `claude/facturar-cajero`, sin publicar ni desplegar. El envío sigue apagado.
- **Pendiente:** con la primera factura real, comprobar que la API de consulta devuelva al vendedor en `codempleado`.
