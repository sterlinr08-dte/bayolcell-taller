# Prueba del taller con cuatro usuarios simulados (29-dic-2026)

- **Pedido del dueño:** «Haz la prueba con usuarios simulados en el taller».
- **Cómo:** cuatro agentes, cada uno con su celular virtual, en una copia local con datos inventados y sin red. Cajera (375×667), empleada con letra al 130 % (300 px), técnico (390×844) y vendedor apurado (412×839). Banco guardado en `scripts/pruebas/usuarios-simulados/`.
- **No se cambió nada** en el taller, la base ni Info Plus. En la base real solo se leyeron conteos.

## Confirmado por mí (código o repitiéndolo)
| # | Qué pasa | Dónde |
|---|---|---|
| 1 | Prefactura a medias: al ir a otra pantalla y volver se borran los artículos (celular y PC) | `nav('recepcion')` llama siempre a `_rpInit()` |
| 2 | Después de las 8 p. m. la prefactura sale con la fecha del día siguiente; igual la fecha propuesta del ticket | `toISOString().slice(0,10)` en `_rpArmarModelo`, `_prefCrear` y otros |
| 3 | Dos toques en «Guardar ticket» guardan dos incentivos; dos toques en la nota de una orden la repiten | `guardarMiIncentivo`, `agregarNotaOrden` sin candado. En los datos reales no hay repetidos por doble toque |
| 4 | Factura: «Falta RD$ …» y debajo «Pago completo» en verde (los botones sí quedan apagados) | `taller-caja-factura.js`, `bccfFalta` |
| 5 | Factura: un IMEI corto no se agrega y no dice por qué | campo `bccfImei` |
| 6 | Técnico: si cancela «¿Marcar como FINALIZADO?», no queda botón claro para mandarlo a calidad | `completarTarea` y pasos del panel |
| 7 | Técnico: al cancelar la nota, la casilla queda marcada sin guardar | `completarTarea` |
| 8 | Conteo guardado dice «Falta el arqueo de Info Plus RD$ …» y se lee como faltante | `taller-arqueo.js` |
| 9 | Demorados y tarjetas de órdenes no abren nada al tocarlos | `construirAlertaDemoras`, tarjeta de orden |
| 10 | Con letra grande no se lee el modelo en la lista de órdenes (con letra normal sí) | `.bcf-tit` a 300 px |
| 11 | Un WhatsApp incompleto deja guardar la prefactura | `_rpGuardar` |

## Visto por los usuarios, sin confirmar
- «Mis reacondicionados» no se refresca al cerrar el panel. Botón atrás del celular saca de la pantalla. «Recibir equipo» no se encuentra (está dentro de Prefactura). Referencia de transferencia que pide tocar fuera.
- «Registrar Ticket» en blanco: lo intenté 15 veces y no se repitió.

## Descartado (era de la simulación o es a propósito)
- Artículo que cambia a «Envio - Mensajeria», «Envío apagado» junto a cobrar, «Cobradas» vacía, búsqueda por apellido, «EN_DIAGNOSTICO», «ORD-000000».
- «Guardar» que no responde al primer toque: la barra se esconde al escribir a propósito.
- No poder bajar el precio y sí dar hasta 10 %: es la regla puesta.
- **Siguiente paso:** el dueño decide qué se corrige.
