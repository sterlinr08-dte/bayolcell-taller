# Tres movimientos en Prefactura y Factura (sin publicar)

- Dueño: «Sí, las tres» (referencia Open UI). Rama `claude/tres-movimientos`. Falta que lo vea y diga «Publícalo».
- Archivo nuevo `bc-movimientos.js`: solo dibuja, no decide ni guarda nada. Se apaga con `localStorage.bc_mov_off='1'`.
- **Botón:** en Prefactura pasa a «Guardando» y a «Guardado ✓»; si falla, vuelve sin decir que quedó. Con equipo no dice «Guardado», porque todavía falta crear la orden. En Factura, «Enviando» sale en el botón que se tocó.
- **Lo que falta:** se dice debajo del campo (WhatsApp, nombre, modelo, precio mínimo, descuento máximo) en vez de en el aviso de abajo.
- **Fila cobrada:** la próxima vez que se abre «Por cobrar», la recién cobrada se marca, sale y baja el número. De los datos ya había salido.
- En PC en modo ligero, y con «reducir movimiento», no se mueve; los textos salen igual.
- «Comprobando» también sale en el botón que se tocó.
- Medidas a 390 y 1280: botón de guardar igual de alto que antes (54 px) y sin encogerse; el mensaje queda pegado al campo sin achicarlo; el aviso de abajo no tapa «Guardado».
- Pruebas (Chromium, datos inventados): prefactura-whatsapp 41, factura-tres-fallas 106, facturar-pantalla 327, factura-buscador 215, prefactura-a-facturar 51, facturar-menu 52, nivel-del-cliente 84, auditoria-pantalla 102 y las demás de prefactura sin fallas. Apagado (`bc_mov_off`) probado.
- `prefactura-stock-otras` y `prefactura-boton-precio` fallan igual en la versión en vivo: ya estaban viejas, no es de este cambio.
- Sin probar en iPhone ni con cuenta real. No se tocó Info Plus ni la base.
