# 24-dic-2026 · La devuelta no se pierde (sin publicar)

**Dueño:** «Arregla la devuelta» (escrito en otra sesión y citado aquí). No autoriza publicar.

**Causa:** a los 10 s, o al tocar «Cobrar otra» a los 6 s, la hoja se limpia y con ella Recibido y Devuelta. La copia tampoco la traía.

**Arreglo**
- Queda una franja verde arriba: «Devuelta · Prefactura… · RD$ · Entregada». Al terminar cambia al número de factura. Solo se quita con «Entregada», o si se comprueba que la factura no se envió. En el teléfono la página sube para que se vea.
- El máximo de 10 segundos sigue igual.
- La copia trae Recibido y Devuelta. El servidor guarda lo recibido dentro de la foto del ticket (`caja_facturas.ticket`, ya existe): no cambia la base, no va a Info Plus ni al cuadre. Las facturas anteriores no lo tienen.

**Dónde:** `taller-caja-factura.js` e `infoplus-factura-enviar/index.ts`, en `claude/facturar-micro-a` y en `claude/factura-pantalla`. Sin desplegar. La franja funciona sin desplegar la función; la devuelta en la copia, no.

**Límite:** la franja vive en memoria. Si se recarga la página antes de «Entregada», hay que mirar la copia.

**Pruebas simuladas:** `factura-pantalla`: 287, 102, 52, 51, 153, 76 y 70. `facturar-micro-a`: 213, 153 y 76.
