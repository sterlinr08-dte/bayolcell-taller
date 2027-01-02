# Prefactura: tocar «afuera» después de agregar un artículo vaciaba la venta

**Pedido del dueño:** «haciendo una prefactura y cuando agrego un artículo y le doy click afuera se desaparece» · «se borró luego de puesto».

**Estado:** EN RAMA `claude/prefactura-toque-afuera`. SIN PUBLICAR.

**Causa (reproducida):** la ventana «Buscar artículo» se cierra sola al agregar. Quien toca «afuera» para cerrarla le da a la pantalla de atrás, y debajo de la ventana queda el botón **Cancelar**, que vacía la venta de una vez. Pasó en 5 de 6 tamaños de pantalla. También: el segundo toque de un doble toque en el precio caía en Recarga (agregaba una), en «Buscar artículo» (abría otra vez) o en Cancelar.

**Cambio (Prefactura y Factura):**
- Si Cancelar es lo primero que se toca en los 6 segundos después de cerrarse la ventana de artículos (o la del IMEI en Prefactura), no borra: el botón dice «¿Cancelar?» y hay que tocar otra vez. En los demás casos cancela a la primera, con su Deshacer de siempre.
- El segundo toque en el mismo punto en menos de 0.6 s no cuenta. Se mide con la hora del toque, para que sirva en una PC lenta.

- Guardar y Cobrar, que también quedan debajo, no responden en los primeros 0.6 s después de cerrarse la ventana. Pasado ese tiempo responden como siempre: un toque de «afuera» más tarde que caiga en Guardar sí guarda.
- Igual si la ventana se cierra sin agregar nada (doble clic afuera).

**Archivos:** `taller-recepcion.js`, `bc-movimientos.js` (`cerro`, `recien`, `conVentana`), `taller-prefactura.js`, `taller-caja-factura.js`, `taller.html` (versiones), `scripts/pruebas/toque-afuera.cjs`.

**Pruebas:** la nueva en 390, 820, 1280, 1366 y 1920 (con la versión anterior falla; con esta pasa). Pasan también: cancelar, buscar-abre, prefactura a medias, confiable, existencia-cero, dos-botones, instantánea, delivery, a-facturar, factura-imei, factura-buscador, tres-fallas, cobrar-impresora, facturar-pantalla.

**No verificado:** en un iPhone real.

No toca base de datos, funciones, Info Plus ni WhatsApp.
