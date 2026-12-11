# Hoja de conteo: GB por IMEI (sin publicar) (Claude)

## Pedido del dueño
Foto de la hoja de conteo: «no están saliendo los GB de los celulares, faltan más datos». Eligió: **GB + casilla para anotar**.

## Fuente de verdad
- Info Plus solo trae el modelo (2199 «CELULAR IPHONE 12 PRO MAX», sin GB). La copia de compras (`infoplus_seriales.producto`)
  tampoco trae GB salvo artículos como 2610 «… 128GB».
- GB por IMEI: `equipos_refurbish.capacidad` y `equipos.capacidad`. Cobertura en los modelos de la foto ≈ 1 de cada 4 IMEI.

## Cambio (`taller-app.js` → `_invImprimirHojaBlanco`)
- Por cada IMEI: los GB del sistema (reacondicionados / órdenes del taller; si el nombre del artículo dice los GB, valen para
  todos sus IMEI). Si no se saben: «______ GB» para escribirlo al contar. Encabezado «Artículo / GB». Nota al pie lo explica.
- Lecturas en tandas de 200 IMEI; si fallan, la hoja sale igual con «______ GB».
- `taller-app.min.js` regenerado, `?v=20261211-gb1`.

## Pruebas
`hoja-conteo-imei.cjs`: 42 PASS (incluye: IMEI conocido sale «128GB», el otro «______ GB», encabezado «Artículo / GB»).

## Pendiente
Publicar con «Publícalo».
