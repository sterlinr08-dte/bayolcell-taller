# Prefactura y Facturar conectadas, y existencia al facturar

**Pedido del dueño:** «1-B», «2- Si» y «ya habías hecho módulo de prefactura sigue la sincronización que llevas y ponlo smart».
Se entendió como conectar el módulo Prefactura que ya existe con Facturar, sin crear otro módulo.

## Qué hace solo
| Momento | Acción |
|---|---|
| Se guarda una prefactura en Navarrete | El botón Guardar pasa a «Facturar 122390» y abre el cobro con ella cargada |
| Se abre una prefactura guardada | Sale «Facturar» al lado de Guardar |
| Se empieza otra | Vuelve Guardar |
| La prefactura trae IMEI en sus líneas | Se ponen solos, hasta la cantidad pedida y si hoy están en la tienda |
| Un artículo no tiene existencia | La línea dice «Sin existencia · 7 en otras» y no deja facturar |
| Se factura | La prefactura del taller queda «Facturada» y ya no se edita |

## Archivos
- `_shared/factura-existencia.ts` (nuevo), `_shared/factura-armar.ts`, `infoplus-factura-enviar`.
- `taller-prefactura.js/.css`, `taller-caja-factura.js`, `bc-prefactura-pro.css`, `taller.html` (versiones).
- `bc-prefactura-pro.css`: en PC ancha con la escala de Windows aumentada, los botones del Resumen se achicaban dos veces (30 px). Ahora solo una.

## Reglas
- «Facturar» sale solo con `ventas_facturar` y en Navarrete.
- El estado «Facturada» se escribe solo hacia adelante, cuando el taller envía la factura. Las 127 prefacturas ya guardadas no se tocaron.

## Pruebas (todas pasan)
- `facturar-servidor.mjs` 75, `facturar-pantalla.cjs` 105, `prefactura-a-facturar.cjs` (nueva) 39 a 390, 1280 y 1440 px, `cuadre-bancos.cjs`, `prefactura-compacta.cjs`, `prefactura-confiable.cjs`.
- Tamaños: 44 px o más a 390, 1280 y 1440. Con la escala de Windows aumentada baja a 40, por la reducción que pidió el dueño el 23-oct.

## No verificado
- La existencia en vivo con Info Plus real, en especial qué contesta para un artículo en 0. Hay que probarlo con aviso y su sí.
- Pegas 1357 y 1451 se venden y no muestran existencia en el catálogo del taller: podrían quedar frenadas.
- Una prefactura facturada directo en Info Plus no se marca «Facturada» en el módulo Prefactura; en Facturar sí sale bloqueada.

Rama `claude/facturar-pendientes`, sin publicar y sin desplegar. El envío real sigue apagado.
