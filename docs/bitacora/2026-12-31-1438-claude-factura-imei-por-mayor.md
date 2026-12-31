# Factura: muchos IMEI por modelo (venta al por mayor) (SIN PUBLICAR)

- Dueño: «¿Y si estoy vendiendo al por mayor y muchos IMEI por modelo, cómo se va a ver?». Rama `claude/imei-factura`. Sigue a `2026-12-31-1428-claude-factura-imei-por-equipo.md`.
- Los elegidos se quedan en su sitio en verde; tocarlos otra vez los quita. Contador fijo «12 de 20» con el campo de escanear arriba. 4 columnas en PC y 2 en celular. Al escanear seguido el campo queda listo para el próximo.
- «Poner los 8»: sale solo cuando la cantidad es igual a todos los que quedan en Navarrete.
- Al tocar varios, el servidor se consulta una vez al parar (450 ms), no por cada uno.
- Los últimos números solo eligen solos si hay uno que termina así. La lista se vuelve a leer en cada venta. Con «Posible repetida» no se abre sola.
- Pruebas: `factura-imei` 84 (28 equipos, 8 escaneos seguidos), `facturar-pantalla` 327 y las vecinas pasan. Sin probar: cuánto tarda Info Plus con muchos IMEI, lector real, iPhone.
