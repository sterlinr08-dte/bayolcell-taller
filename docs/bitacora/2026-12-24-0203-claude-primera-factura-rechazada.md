# Primera factura real desde el taller: Info Plus la rechazó (rama, SIN PUBLICAR)

**Dueño:** prefactura 122422, Navarrete, DELIVERY RD$ 100.00 en efectivo, 24-dic 1:59 a. m.

- Info Plus contestó HTTP 200 con `Status: 400` y «syntax error at or near ","». Quedó «dudosa», sin número ni NCF.
- En Info Plus Web la prefactura tiene «Factura» vacío. **No verificado:** que no quedara una factura a medias.
- El segundo toque dijo «Ya se facturó o se está facturando»: lo frenó el bloqueo. No se envió dos veces.

**Causa probable (sin confirmar).** Mandamos `codempleado: null`. En las facturas reales `codempleado` y `codempleado2` traen al vendedor (MEMORIA, 30-nov: CO00100143 y CO00100217). Un campo vacío sin comillas en su SQL da ese error. Otros campos vacíos también podrían causarlo.

**Cambios.** `_shared/factura-armar.ts`: `codempleado` = vendedor. `taller-caja-factura.js` (`caja23`): en duda, el botón queda apagado y dice «No la facture otra vez · Búsquela en Hechas».

**Pruebas.** Todo bien en Facturar (servidor y pantalla), auditoría (servidor y pantalla), menú y Prefactura a Facturar.

**Lectura en Info Plus (con el sí del dueño, solo GET; función temporal retirada, 410).**
- **La 122422 no dejó factura:** hoy no hay ninguna en Navarrete, la última es la CO00101582 (del 23) y la CO00101583 a la 85 no existen. `CantidadFacturada` 0.
- La CO00101581 trae llenos campos que no mandábamos: `promocion` «0», `excencionitbi`, `boletos`, `rnc`, `cedula`, `direccion`, `telefono` y otros, y en las líneas `inicio`, `mes`, `caracteristicas`, etc. `promocion` es el principal sospechoso: es un número guardado como texto.
- Esa ruta devuelve `codempleado` y `codempleado3` siempre vacíos: no sirve para comprobarlos. La causa sigue **sin confirmar**.
- Ahora se mandan todos, con los mismos valores de la factura real.

**Falta.** El «Publícalo» del dueño; después liberar la 122422 desde «Hechas» o usar una prefactura nueva. Si vuelve a fallar, que Dagoberto mire su registro (24-dic, 1:59:29 a. m.).
