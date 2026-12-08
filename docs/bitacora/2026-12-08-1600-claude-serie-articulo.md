# Cambiar el artículo de un IMEI con POST /api/serie (método nuevo de Dagoberto)

## Pedido del dueño (08-dic-2026)
Tras el caso del IMEI 354692270779412 (quedó fuera del inventario al pasarlo de 2199 a 2610) y el método que mandó Dagoberto:
«ya como tenemos la API, constrúyelo para que quede como debería de ser».

## Causa confirmada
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
