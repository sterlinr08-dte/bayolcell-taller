# Nómina: en «Días desc.» se escriben días y el monto se calcula solo

**Pedido del dueño:** «En la columna de días para descontar poner que solo ponga las cantidades de día y calcule automáticamente» (con captura).

- **Antes:** la columna se llamaba «Días desc.» pero pedía el dinero.
- **Fórmula:** sueldo mensual ÷ días laborables (23.83) × días, la misma de «Días trab.». Comprobada en la base (solo lectura): los dos descuentos ya guardados son exactamente un día.
- **Ahora:** se escriben días (acepta medio día) y el monto sale debajo. Si cambian los días laborables, se recalcula.
- **Lo que se guarda no cambia:** `nomina_lineas.dias_descontado` sigue siendo el monto; lo usan contabilidad, equilibrio, reportes y banco. Sin cambios en la base.
- **Al reabrir una quincena**, los días salen del monto. Un monto viejo que no corresponda a días se respeta hasta que se escriban días.
- **Seguro:** más de 16 días o un número negativo dice «Escriba días», y no deja guardar, imprimir ni sacar Excel, volantes o archivo BHD hasta corregirlo.
- Si el descuento pasa del quincenal dice «Pasa del quincenal» y también frena: el neto saldría negativo y el archivo del banco omite esas líneas sin avisar.
- El volante dice cuántos días. ARS y AFP se calculan igual que antes, sobre el quincenal sin restar los días descontados.

**Archivos:** `taller-app.js`, `taller.html`.
**Pruebas:** `nomina-dias-desc.cjs` (nueva: 390 y 1905 px) y `regalia-aplica`. Datos inventados; no se probó con cuenta real.
**Estado:** rama `claude/nomina-dias-desc`, sin publicar. Espera el OK del dueño.
