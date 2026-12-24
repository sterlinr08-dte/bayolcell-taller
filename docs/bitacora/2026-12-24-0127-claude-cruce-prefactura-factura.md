# Cruce prefactura → factura en Facturar (PUBLICAR autorizado)

**Dueño:** «Usa las herramientas para usar ese cruce de información». Sigue a `2026-12-24-0120-claude-prefactura-numero-factura.md`.

## Qué se leyó en Info Plus (solo GET, Navarrete, 15 al 24-dic)
- Se probaron otra vez las rutas de prefactura y factura con la 122421: ninguna trae el número de la otra (`Factura.codprefactura` vacío).
- La API de consulta marca la 122421 como facturada y la 122418 como no facturada.
- Sus líneas traen cantidad y precio, iguales a la prefactura en las 98 de Navarrete. No traen el artículo.
- No se usaron las rutas que aceptan SQL (`Reporte`, `Correr`): eso lo tiene que autorizar Dagoberto.
- La función temporal `infoplus-prefactura-sondeo-20261223` quedó retirada (410).

## Regla
Igual = misma tienda, mismo vendedor y mismas líneas (artículo, cantidad y precio).
1. Prefactura facturada con una sola factura igual: dice «Parece la CO…».
2. Una venta parecida que ya es de otra prefactura facturada no avisa. Hace falta que haya tantas prefacturas iguales como facturas iguales; si falta un dato, el aviso se queda.

El bloqueo se decide con la lectura corta de siempre (2 días de prefacturas). La larga (13 días más de facturas) solo sirve para el cruce: si falla, la facturada sigue bloqueada, la parecida sigue avisando y la lista carga igual.

## Resultado con esos datos
| Prefactura | Antes | Ahora |
|---|---|---|
| 122421 | Ya facturada | Ya facturada, parece la CO00101581 (igual que la foto del dueño) |
| 122418 | Posible repetida (CO00101575) | Pendiente: esa factura es de la 122404 |
| 122311 | Posible repetida (CO00101486) | Igual: sigue avisando |

- 66 de 85 facturadas con número. Las otras 19 tienen dos o más iguales, o ninguna exacta.
- La 122370, del 23-dic, es igual a la CO00101574, con fecha del 21. Coincide con el aviso de facturas atrasadas.

## Archivos
`_shared/prefactura-estado.ts`, `_shared/factura-armar.ts`, `infoplus-prefacturas-pendientes`, `taller-caja-factura.js` (`caja22`), `taller.html` y pruebas.

## Pruebas
Facturar servidor 131 (13 nuevas), Facturar pantalla 147, auditoría servidor 56 y pantalla 69, menú 36, Prefactura a Facturar 48. No probado con sesión real.

## Comprobado por el dueño en Info Plus Web (24-dic)
122421 → CO00101581, 122404 → CO00101575, 122370 → CO00101574 y 122418 vacía: cuatro de cuatro. La 122370 es del 23 y su factura tiene fecha del 21.

**«Sí, publícalo».**

## Al publicar
Funciones `infoplus-factura-preparar`, `infoplus-factura-enviar`, `infoplus-prefacturas-pendientes` e `infoplus-facturas-taller` (comparten archivos), y después la página. Sin migraciones.
