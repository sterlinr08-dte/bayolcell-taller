# Arqueo: lista de la izquierda agrupada por fecha — Claude

**Pedido del dueño** (respuesta a «¿Lo publico?»): «Organiza mejor la pantalla lateral izquierdo por fecha».

**Cambio** (`taller-arqueo.js`, v arq3):
- Los arqueos van en un grupo por día. La cabecera muestra «Hoy · lunes 30 nov», «Ayer · domingo 29 nov» o «Sábado 28 nov», con el **total del día** a la derecha. La cabecera se queda fija al bajar.
- Dentro de cada día, siempre el mismo orden: Santiago, Navarrete, Moca. Cada uno lleva un punto de color (azul, verde, naranja), el número de arqueo debajo y el monto a la derecha.
- «Hoy» y «Ayer» se calculan con la hora de RD.
- Los botones de tienda siguen filtrando arriba.

**Pruebas:** Playwright a 1440 y 390 px. Ningún botón mide menos de 44 px y no hay desplazamiento horizontal. Captura: `img/2026-11-30-arqueo-por-fecha.png` (datos de ejemplo).

Rama `claude/facturar-pc`, PR #403. Sin publicar.
