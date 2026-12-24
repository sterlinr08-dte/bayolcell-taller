# Publicado: correcciones de «Facturar» (PR #466)

**Autorización:** el dueño escribió «Publícalo» a la lista completa, con el envío de facturas apagado.

**Funciones desplegadas** (contenido enviado comparado igual con el repo):

| Función | Versión |
|---|---|
| infoplus-factura-preparar | 10 |
| infoplus-factura-enviar | 5 |
| infoplus-prefacturas-pendientes | 2 |

**Página:** PR #466, commit `095ca0f3` en `main`. bayolcell.com sirve `taller-caja-factura.js?v=20261223-caja18`; cuatro archivos comparados iguales con `main`.

**Comprobado**
- Las tres funciones contestan 403 sin permiso.
- El interruptor del envío sigue en el código y no se tocó el secreto. Su valor no se puede leer, así que no se vio directamente.
- `caja_facturas` y `caja_factura_pagos` tienen 0 filas.
- Revisión del PR en verde (unit, chromium, webkit).
- Antes de publicar: servidor 110, pantalla 131, Prefactura a Facturar 45.

**Sin migraciones. No se hizo ninguna prueba en Info Plus.**

**No comprobado:** la pantalla con una sesión real; que Info Plus respete `codempleado3`, el descuento y dos referencias unidas en una factura real.

**Siguiente:** prueba del dueño en PC y luego la de Yosmeiry en Navarrete, solo vista previa.
