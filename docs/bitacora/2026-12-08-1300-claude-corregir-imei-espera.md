# Corregir IMEI: esperar a que Info Plus suelte el IMEI antes de volver a entrarlo

## Pedido del dueño (08-dic-2026, 12:39 p. m.)
Foto: Corregir IMEI 354692270779412 (iPhone 12 Pro Max) de 2199 a 2610 (128GB), Taller. «Salida — hecho» y
«Entrada — Info Plus no lo hizo: error». «Vamos a corregir esto.»
Dueño: «Info Plus no repite IMEI que ya estén en el sistema; primero es dar salida y actualizar para que luego entre el mismo IMEI como entrada.»

## Diagnóstico
- Edge `infoplus-ajuste-crear`: 2 POST a las 16:38:59 y 16:39:00 UTC (≈2 s entre salida y entrada). Info Plus respondió a la entrada `{status≠200, message:"error"}`.
- `imei_movimientos`: solo la salida de 2199. Es la primera vez que se usó «mismo IMEI, otro artículo».
- Ese IMEI se compró el 30-nov (factura C00002120, RD$12,000) como 2199. Quedó fuera del inventario de Info Plus; el dueño puede tocar «Reintentar».

## Cambio (`taller-app.js`, min `?v=20261208-cim1`)
- Mismo IMEI y otro artículo: después de la salida se refresca la existencia y `_cimEsperarFuera` espera (hasta ~25 s) a que el IMEI ya no aparezca en ningún almacén; luego 2 s más.
- Si la entrada falla, se intenta 2 veces más con 6 s de espera (3 en total).
- Si aun así falla: el aviso dice que el IMEI no está en el inventario y que toque «Reintentar».

## Pruebas
- Nueva `scripts/pruebas/corregir-imei-espera.cjs` (imita a Info Plus): **Todo bien** con el cambio; con la versión publicada falla 4 de 7.

## Corrección y ajuste tras revisión (misma entrega)
- Horas exactas: POST de salida 16:39:00.8 y de entrada 16:39:03.1 UTC (16:38:59 fue el OPTIONS).
- Estado real a la hora de esta nota: **no hubo reintento**; el IMEI 354692270779412 sigue fuera del inventario (solo hay la salida en `imei_movimientos`). **No está comprobado** que esperar resuelva el rechazo de Info Plus.
- Ajustes al código:
  - Los reintentos y el aviso «toque Reintentar» solo aplican a la entrada que va DESPUÉS de una salida (mismo IMEI, otro artículo). Al cambiar de IMEI (entrada primero) hay 1 solo intento y sin espera.
  - Antes de cada reintento se revisa si el IMEI ya entró al almacén (si Info Plus dijo «error» pero sí lo guardó, se marca hecho).
  - Esperas de 8 y 15 s (no probadas con Info Plus real). El aviso final solo dice «no está en ningún almacén» si se comprobó.
- Prueba: 9/9 (dos casos nuevos: «dijo error pero entró» y «cambio de IMEI que falla»).
