# Reacondicionados más ordenado: dos opciones (29-dic-2026)

- **Pedido del dueño (con captura):** «Vamos a poner más ordenado como centralizado todo».
- **Causa, reproducida a 1905 px:** `#reacondEquiposLista` hereda `align-items:start` y cada fila se encoge a su contenido (1059, 1066 y 1090 px dentro de 1307). Además cada fila calcula sus propias columnas y «Poner color» sale cortado.
- **Opción A:** una sola tabla a todo el ancho, columnas iguales con título y centradas, costo a la derecha; búsqueda y fechas junto al título; botones en una línea.
- **Opción B:** lo mismo, agrupado por modelo, con cantidad y costo total de cada grupo.
- **Medido en la maqueta:** las nueve filas de 1305 px y cada columna en el mismo punto. Falta celular, 1280 px, lotes con otros estados y notas.
- **Técnica:** `subgrid`; estilos de la maqueta en `docs/maquetas/reacond-orden.css`.
- **Estado:** solo maqueta. No se tocó la pantalla ni se publicó. Espera su elección.
