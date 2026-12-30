# Conteo de caja más claro y WhatsApp completo en la prefactura

**Pedido del dueño:** «Si», a corregir las dos fallas que quedaban de los usuarios simulados (números 8 y 11).

- **Conteo de caja:** decía «Falta el arqueo de Info Plus RD$ …» y parecía un faltante. Ahora dice «Contado», el monto y debajo «Arqueo sin hacer en Info Plus».
- **Prefactura:** con un WhatsApp de menos de 10 números (o más de 15) no guarda, no manda nada a Info Plus y no borra lo escrito. Marca el campo y dice «Revise el WhatsApp: 10 números».
  - Vacío o con palabras («no dejó») sigue pasando. Se aceptan números de otros países.
  - Una orden que ya existe con un número corto no se tranca.
  - Al elegir un cliente de Info Plus, su teléfono solo se copia si está completo.
  - Un número corto ya no se busca por las últimas cifras: podía pegarse a la ficha de otro cliente.
- No se tocaron las fichas viejas. Desde noviembre no ha entrado ninguna con número corto.

**Archivos:** `taller-app.js`, `taller-arqueo.js`, `taller.html`. Sin cambios en la base ni en funciones.
**Pruebas:** `prefactura-whatsapp.cjs` (nueva), `conteo-pantalla`, `arqueo-enviar-pantalla`, `prefactura-a-medias` y `prefactura-confiable`. `conteo-pantalla` falló una vez en la medición de una animación con todas corriendo juntas; sola pasa.
**Estado:** rama `claude/conteo-y-whatsapp`, sin publicar. Espera el OK del dueño.
