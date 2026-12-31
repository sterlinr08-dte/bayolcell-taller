# Factura: quitar un IMEI enseguida ya no baja la cantidad dos veces (SIN PUBLICAR)

- Sigue a la entrada de hoy `…-claude-factura-imei-como-prefactura.md`, rama `claude/imei-como-prefactura`. Lo encontró la revisión, no llegó a publicarse.
- Con Info Plus lento, tocar un IMEI de más y quitarlo (con la × o con «−») antes de la respuesta bajaba la cantidad dos veces y soltaba un IMEI bueno.
- Ahora, al quitarlo, se olvida que ese IMEI había subido la cantidad. Se agregaron dos casos a `factura-imei`: sin el arreglo fallan, con el arreglo pasan.
