# Menú del iPhone: la pantalla de atrás ya no se mueve (SIN PUBLICAR)

**Pedido del dueño:** video del iPhone, «Mira ese error». Con el menú abierto, al deslizar se movía Prefactura detrás.

**Causa probable:** solo el fondo oscuro frenaba el arrastre. La lista es la que se desplaza y no tenía `overscroll-behavior`; el logo y el pie dejaban pasar el movimiento.

**Arreglo:** `taller-ui-global.css` y `.js` (`20261223-u2`). El freno escucha solo en el menú y su fondo, con el menú abierto y hasta 1024 px. La lista se desplaza igual y los toques siguen abriendo.

**Pruebas:** `menu-fondo-quieto.cjs` 17 y `ui-global.cjs` completas, en Chrome.
**No comprobado:** Safari de iPhone. Chrome no reproduce el fallo y aquí no hay motor de Safari; lo confirma el dueño en su teléfono.
