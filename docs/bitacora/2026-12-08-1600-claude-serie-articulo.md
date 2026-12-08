# Cambiar el artículo de un IMEI con POST /api/serie (método nuevo de Dagoberto)

## Pedido del dueño (08-dic-2026)
Tras el caso del IMEI 354692270779412 (quedó fuera del inventario al pasarlo de 2199 a 2610) y el método que mandó Dagoberto:
«ya como tenemos la API, constrúyelo para que quede como debería de ser».

## Causa probable (se confirma cuando entre el iPhone)
Info Plus no acepta la entrada de un IMEI en un artículo distinto del que tiene registrado (lo rechazó a los 2 s y a las 2 h 30 min).
Esperar no sirve: el PR #447 (esperar) queda **sin publicar** y se puede cerrar.

## Cambio
- Edge nueva `infoplus-serie-articulo`: POST `/api/serie` con `{seriales:[{numero, codarticulo}]}`. Mismos permisos que `infoplus-ajuste-crear`; valida IMEI (14–17 dígitos) y máximo 50; la clave queda en el servidor.
- `taller-app.js` (min `?v=20261208-serie1`):
  - `_infoplusCambiarArticuloSerie(imeis, cod)` y `_ipArticuloDeImeis(imeis)` (artículo registrado según `infoplus_seriales`).
  - **Corregir IMEI**, mismo IMEI y otro artículo: salida del viejo → cambiar artículo del IMEI → entrada en el nuevo. Si falla el cambio, no intenta la entrada y pide «Reintentar» (el reintento vuelve a hacer las dos cosas). También cambia el artículo si un IMEI que entra está registrado con otro.
  - **Ajuste de inventario**: antes de cada entrada, los IMEI registrados con otro artículo se cambian primero. Así se puede entrar el iPhone 354692270779412 en el 2610.

## Pruebas
- Nueva `scripts/pruebas/serie-articulo.cjs` (imita a Info Plus): **7/7**; con la versión publicada falla.
- **Sin probar con Info Plus real**: no se sabe qué responde `/api/serie` en éxito/fallo. El primer uso será el iPhone, con el dueño delante.

## Ajuste tras revisión (misma entrega)
- `infoplus_seriales` es la copia de las compras (la llena `infoplus-imei-almacen`), no el registro de Info Plus: no se entera de los cambios de artículo. Se usa como pista:
  si una entrada se rechaza y a esos IMEI no se les mandó el cambio, se comprueba que no estén en el almacén, se manda el cambio y se intenta una vez más.
- Si el cambio de artículo falla igual se intenta la entrada y el aviso dice las dos cosas.
- «toque Reintentar» solo sale en la entrada que va después de una salida (donde existe el botón).
- La Edge anota en su registro el código y los primeros 300 caracteres de la respuesta de Info Plus (sin la dirección ni la clave).
- Prueba: 9/9 (copia de compras vieja; cambio de IMEI rechazado sin aviso falso).
