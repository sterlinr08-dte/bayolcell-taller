# Primera factura real desde el taller: Info Plus la rechazó (rama, SIN PUBLICAR)

**Dueño:** prefactura 122422, Navarrete, DELIVERY RD$ 100.00 en efectivo, 24-dic 1:59 a. m.

- Info Plus contestó HTTP 200 con `Status: 400` y «syntax error at or near ","». Quedó «dudosa», sin número ni NCF.
- En Info Plus Web la prefactura tiene «Factura» vacío. **No verificado:** que no quedara una factura a medias.
- El segundo toque dijo «Ya se facturó o se está facturando»: lo frenó el bloqueo. No se envió dos veces.

**Causa probable (sin confirmar).** Mandamos `codempleado: null`. En las facturas reales `codempleado` y `codempleado2` traen al vendedor (MEMORIA, 30-nov: CO00100143 y CO00100217). Un campo vacío sin comillas en su SQL da ese error. Otros campos vacíos también podrían causarlo.

**Cambios.** `_shared/factura-armar.ts`: `codempleado` = vendedor. `taller-caja-factura.js` (`caja23`): en duda, el botón queda apagado y dice «No la facture otra vez · Búsquela en Hechas».

**Pruebas.** Todo bien en Facturar (servidor y pantalla), auditoría (servidor y pantalla), menú y Prefactura a Facturar.

**Falta.** Con el sí del dueño, leer una factura real para comparar todos los campos y buscar si la 122422 dejó algo. Después publicar, y liberar la 122422 desde «Hechas» o usar una prefactura nueva.
