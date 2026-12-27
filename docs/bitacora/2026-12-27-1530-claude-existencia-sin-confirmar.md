# Factura: lo que InfoPlus no manda no es un 0, y otras correcciones de la revisión de Duet

**Pedido:** Duet revisó en vivo la ventana del PR #481. El dueño contestó «Sí, pásalas» a pasar las correcciones **sin publicar**.
**Estado:** rama `claude/factura-sin-confirmar`, **sin publicar**. Solo pantalla: ninguna función del servidor ni dato cambia.

## Causa comprobada (solo leyendo la copia del taller)
- `infoplus-sync` pone todas las existencias en vacío cada 30 minutos y vuelve a llenar las que manda InfoPlus: 2,076 de 2,151.
- Los otros 75 se quedan en vacío y su `actualizado_en` no avanza: 66 no tienen precio Final (nivel 1), entre ellos las pegas 1357 y 1451. Entre los 9 restantes están servicio, delivery y activación.
- Un 0 de verdad sí llega: 285 artículos en vacío con fecha de hoy.
- Falta saber por qué InfoPlus no los manda. Que sea por no tener precio Final es muy probable, no comprobado. La lectura con `detallado=true&todos=true` no se hizo: necesita una función nueva en el servidor y el sí del dueño.

## Qué cambia en Factura
- Los que InfoPlus no manda salen «Sin confirmar», entran y la cajera confirma que lo tiene, como decidió el dueño el 23-dic. Un 0 real sigue frenado. Se reconocen por la fecha; si esa lectura falla, todo 0 se frena.
- No hizo falta que `infoplus-existencia-art` devuelva null.
- Si InfoPlus no contesta, avisa «No se pudo comprobar la existencia» y no entra.
- Sin precio en el nivel de la venta: la cajera no lo puede agregar («Sin precio Final · Avise al administrador», que es lo que ya exige el servidor). Al administrador se le pide el precio y no cuenta como regalo.
- Al repintarse la hoja se conserva lo seleccionado. Antes, con el precio seleccionado, escribir 350 podía dar 3500.
- **Precio guardado a medias (ya pasaba en `main`):** 30 ms después de contestar el servidor, la pantalla llevaba el foco al IMEI o a «Facturar» aunque alguien acabara de tocar un precio. Quedaba solo el primer dígito (RD$ 2 en vez de 23,900). Repetido a propósito: 7 de 72 veces antes, 0 de 72 después.
- Al quitar un celular ya no se pide su IMEI.
- «Catálogo completo» enseña la existencia de Navarrete (en todo el sistema). Abierto desde Factura, Enter con varios resultados no elige.

## En la ventana, también para Prefactura
- En PC ya no queda debajo del menú (46 px a la derecha). En celular no cambia.
- Mientras carga dice «Cargando», no «No hay artículos cargados».
- El logo sale de la descripción; la marca de InfoPlus no se usa en los de Android, variados ni celulares que no la dicen.
- «Cadena para celular» ya no lleva IMEI.

## Pruebas
- `factura-buscador.cjs`: 215 comprobaciones a 390 y 1280, todas pasan. Pasan 14 más de Factura, Prefactura y catálogo, y las del servidor. `buscador-motion` falla igual en `main`.
- Prefactura: la única diferencia es la posición de la ventana en PC.
