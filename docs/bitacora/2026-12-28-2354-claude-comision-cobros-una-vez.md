# «Comisión de vendedoras»: cada cobro cuenta una sola vez

**Dueño, 28-dic-2026:** «Si» a corregirlo y enseñárselo antes de publicar.

- **Causa:** Info Plus (`api/ingreso`) repite el recibo completo por cada factura que paga. El reporte sumaba el recibo entero en cada renglón, a cada vendedora.
- **Arreglo:** `_shared/cobros-reparto.ts`: un recibo cuenta una vez, repartido con los montos de `documentos`; cada parte va a la vendedora de esa factura (`infoplus_ventas.codempleado`). Lo que no se sabe de quién es sale «Sin vendedora» y sin comisión. La pantalla cuenta recibos, no renglones.
- **Comprobado con datos reales (18 al 28-dic, solo lectura):** 17 recibos, 86 facturas, todas con vendedora; el total repartido es igual a la suma de los recibos.
- **Pruebas:** `cobros-reparto.mjs` (10) y `ventas-vendedor.cjs` (56).
- **Sin publicar:** falta el OK del dueño (función `infoplus-ingresos` y `bc-ventas-vendedor.js` vv10).

**Hallazgos aparte, sin tocar**
- `CN` + 8 números (CN00000005) son **ventas a crédito de Navarrete**, no devoluciones (esas se guardan `CNCO…`/`CNCR…`). Varios reportes usan `like 'CN%'` y las restan: ventas por vendedora, metas, contribución, estado mensual y equilibrio.
- El arqueo (`arqueo-leer.ts`, `arqueo-armar.ts` y `caja_cambios_dia_cerrado`) solo conoce `CO` y `CR`. Agregar `CN` antes de encender Navarrete. No afecta el efectivo ni a Moca.
