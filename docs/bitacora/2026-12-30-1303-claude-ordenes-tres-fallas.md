# Órdenes: nota repetida, tarjetas que no abrían y modelo ilegible

**Pedido del dueño:** «Si», a corregir las tres fallas de las órdenes halladas con los usuarios simulados y enseñarlas antes de publicar.

| Falla | Causa | Arreglo |
|---|---|---|
| Dos toques guardaban la nota dos veces | `agregarNotaOrden` y `enviarNotaTecnicoTop` sin candado | Candado compartido. Además, si la nota no se guarda, avisa y el texto se queda (antes se vaciaba igual) |
| Tarjetas de órdenes y demorados no abrían nada | No tenían acción | `verOrden(id)`: ventana con la misma ficha, acciones y permisos de siempre (`construirCardOrden`). La tarjeta trae «Abrir»; un demorado de Reacondicionados abre su equipo |
| Modelo ilegible con letra grande | La etiqueta de estado le quitaba el ancho | La etiqueta baja de línea si no cabe; el modelo usa hasta 3 líneas |

**También:** «Atrasada» usaba la hora de Londres; después de las 8 p. m. marcaba atrasadas las que vencen ese mismo día. Ahora usa la fecha de RD.

**Archivos:** `taller-app.js`, `taller-ui-ordenes.css`, `taller.html`.
**Segunda revisión:** se tocó cada botón de la ventana a 390 y 1280 px; «Prefactura» cambiaba de pantalla y la orden quedaba encima, ahora `nav()` y `_prefMostrarVista()` la cierran. Administración, técnico y servicio ven en la ventana los mismos botones que en su lista. «Atrasada» se probó con el reloj a las 9 p. m. de RD.

**Sin cambios:** base de datos, permisos y lo que hace cada botón.
**Pruebas:** `ordenes-tres-fallas.cjs` (nueva: 300, 390 y 1280 px), `tecnico-revision`, `tecnico-panel`, `reacond-ui`. Datos simulados; no se probó con cuenta real ni en iPhone.
**Estado:** rama `claude/ordenes-tres-fallas`, sin publicar. Espera el OK del dueño.
