# Manual de Info Plus y cierre de la revisión de Facturar

**Pedido del dueño:** buscar en el correo de bayolcellsrl, año 2020, el manual que le envió Info Plus, para aprender más.

## Qué se encontró
- Conversación «MANUAL DE INFOPLUS CELULARES», 21-ago-2020. El correo con el manual general **ya no está** en el buzón ni en la papelera; la respuesta siguiente lo cita («la parte de RRHH está en la página 39 del adjunto enviado en el correo anterior»).
- Sí está el segundo adjunto, «Manual Nomina Web», 8 páginas: solo nómina. No aporta a facturación.
- Un «Manual de Infoplus» de 2011 está público en Scribd. Se leyó la parte abierta, hasta la página 50; las de facturación, caja y arqueo no se ven.
- Lo útil está en `REGLAMENTOS.md`. Los manuales no se copiaron al repo.

## Preguntas nuevas para Dagoberto
1. El manual vigente, en especial facturación, caja y arqueo.
2. Cómo están puestas las opciones del arqueo: «Incluir facturas no cobradas» y las de devoluciones. La API manda la factura con `cobrada` en falso, igual que las reales de la muestra.
3. Si darle entrada a 1357 y 1451 los hace aparecer en `listaarticulos`.

## Revisión antes de publicar
- El aviso de los artículos fuera de inventario dice lo que se comprobó, sin prometer que una entrada lo arregla.
- El atajo «Facturar» desde Prefactura queda escondido hasta encender el envío.
- Migraciones `20261223150000` y `20261223160000` probadas dos veces en Postgres 16 local, con la forma de las tablas de producción.
- Pruebas que pasan: servidor 76, pantalla 105, prefactura a facturar 45, compacta, delivery, instantánea, línea con referencia y precio mínimo.
- `prefactura-boton-precio.cjs` y `prefactura-stock-otras.cjs` se caen, y se caen igual con el código ya publicado: no es de este cambio. Pendiente ponerlas al día.

Rama `claude/facturar-pendientes`, sin publicar. El envío real sigue apagado.
