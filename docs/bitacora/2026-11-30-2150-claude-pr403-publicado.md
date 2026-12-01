# PR #403 publicado — Claude

**Autorización:** el dueño tocó «Publícalo» (30-nov-2026), después de la auditoría, la lista por fecha y las pestañas del arqueo.

- PR #403 unido a `main` (squash), commit `bf27d82`. CI en verde (unit, chromium, webkit).
- En vivo en bayolcell.com: `taller-caja-factura.js?v=20261201-caja5` y `taller-arqueo.js?v=20261201-arq4`. Verificado con curl: el archivo del arqueo ya trae las pestañas.
- Funciones Edge (ya estaban desplegadas): `infoplus-factura-preparar` v5 e `infoplus-arqueo` v2.
- Sigue en **modo prueba**: no crea facturas en Info Plus ni gasta NCF.

**Pendiente:**
- El dueño crea el rol «Cajera» con el permiso «Facturar prefacturas en Info Plus (cajera)» para Yosmeiry.
- Preguntas para Dagoberto: fondo de caja, permuta, prefactura ya facturada, cómo se guardan banco y referencia.
- Pasos 2 y 3 (factura real con registro y bloqueo de duplicados, y cuadre diario por banco) solo con el OK del dueño.
