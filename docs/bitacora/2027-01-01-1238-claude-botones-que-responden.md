# 01-ene-2027 · Botones que responden: copiar, enviar, quitar y mantener

**Pedido del dueño:** reel de 36 botones (`Dhe3LcHRSDH`) y «Prepara las cuatro y enséñamelas». **Sin publicar.** Va encima del PR #514 (Factura «Cobrar» con impresora), también sin publicar.

- **Copiar** (`bcCopiar` en `taller-app.js`): el botón dice «Copiado» solo si de verdad copió; si no, «No se pudo copiar». Está en: número de factura al anular, IMEI del equipo (lista, ficha y costado) y número de la línea de WhatsApp.
- **Enviar** («Enviar cuentas de pago», Prefactura): «Enviando» con el avioncito y «Enviado» solo si el servidor dijo que salió. El doble toque manda uno.
- **Quitar artículo** (Prefactura y Factura): la línea sale **en el acto** y en su sitio queda «Deshacer» 10 segundos. Se acaba antes si cambia la venta, se guarda o se cobra. Devuelve también los IMEI, lo recibido y el estado. Las líneas de un premio de raspa se quitan como antes, sin deshacer.
- **Mantener para anular:** ya existía en la ventana del taller (14-oct), pero «Anular abono» usaba la del navegador y se la saltaba; ahora la usa. Textos más cortos y de usted. En Factura no se puso: ahí «Anular» no anula nada, solo abre Info Plus.
- **Archivos:** `bc-movimientos.js`, `taller-app.js`, `taller-prefactura.js`, `taller-caja-factura.js`, `taller-mejoras-ref.js`, `taller-reacond-costado.js`, `crm-marketing-consent.js`. Sin base de datos ni funciones del servidor.
- **Pruebas** (datos inventados, servidor simulado, sin mandar nada): `botones-que-responden` (nueva) a 360, 390, 1000 y 1280 px; `facturar-pantalla`, `factura-tres-fallas`, `factura-buscador`, `facturar-menu`, `prefactura-instantanea`, `prefactura-dos-botones`, `prefactura-whatsapp`, `prefactura-existencia-cero`: pasan.
- **Visto de paso:** `reacond-costado-funciones` ya se detiene en «Aprobar calidad» con la versión publicada; falta ver si es la prueba o la pantalla. Lo de copiar se comprobó aparte.
- **Falta:** otros borrados con la ventana del navegador (eliminar financiamiento, solicitud o cliente) no piden mantener; decide el dueño.
- **Ajustes de la segunda revisión:** «Deshacer» quedó a la izquierda (a la derecha caía donde estaba el basurero y, al quitar dos seguidos, deshacía); al deshacer en Prefactura solo vuelve a «enviada» si de verdad no cambió nada; el botón de copiar de la lista de equipos no se baja de renglón; «Mantenga para…» cabe a 360 px con cualquier verbo. También se probó en PC sencilla, con «reducir movimiento» y con la función real de envío contra un servidor simulado.
- **Sin comprobar:** iPhone real.
