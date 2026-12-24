# Segundo intento real: otro error de Info Plus (rama, SIN PUBLICAR)

**Dueño:** prefactura 122423, Navarrete, DELIVERY RD$ 100.00 en efectivo, comentario «Prueba 2», 24-dic 8:13 a. m.

- El error anterior («syntax error at or near ","») ya no salió: era por los campos vacíos (PR #472).
- Error nuevo: `invalid input syntax for type point: ""`. `coordenadas` es un punto en su base y no lo mandábamos.
- Quedó «dudosa» y sin número. **No verificado:** que no dejara factura a medias; que lo mire el dueño en Info Plus Web.

**Cambio.** `_shared/factura-armar.ts`: `coordenadas: "0,0"`, sin ubicación. Es el formato que acepta PostgreSQL.

**Pruebas.** Facturar servidor 132, auditoría servidor 56. Info Plus simulado.

**Al publicar.** Solo la función `infoplus-factura-enviar`. La página no cambia.
