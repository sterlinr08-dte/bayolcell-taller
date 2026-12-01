# Arqueo: cuadro derecho con pestañas como Info Plus — Claude

**Pedido del dueño:** «Ahora el cuadro derecho organízalo mejor». Se le dieron 3 opciones: A, en 3 pasos; B, pestañas como Info Plus; C, solo limpiar. **Eligió B.**

**Cambio** (`taller-arqueo.js`, v arq4):
- Arriba se quedan el encabezado (arqueo, tienda, fecha, cajera, una sola pastilla Cuadra/Sobrante/Faltante, Imprimir) y los 4 números grandes.
- Debajo, 3 pestañas:
  - **Dinero:** barra y filas (efectivo contado, transferencias «ya en el banco», tarjeta, cheques, equipo/promoción, fondo) → total recibido. La nota de bancos solo aparece si hubo transferencias. Se quitó la tarjeta de bancos vacía.
  - **Ventas y cuadre:** contado, crédito («no entra a caja») → total vendido. Debajo, el cuadre: cobros, devoluciones, «Debía entrar» (contado + cobros − devoluciones), «Entró» y el resultado en una franja (Cuadra / Sobrante / Faltante). «Facturas de contado» ya no se repite.
  - **Billetes:** el conteo, total contado, «El sistema esperaba», fondo de caja si hay, y «Efectivo a depositar».
- La pestaña elegida se recuerda al cambiar de arqueo.
- Los botones de las pestañas miden 44 px.

**Pruebas:** Playwright a 1440 y 390 px, en las 3 pestañas. Ningún botón mide menos de 44 px y no hay desplazamiento horizontal. Captura: `img/2026-11-30-arqueo-pestanas.png` (datos de ejemplo).

Rama `claude/facturar-pc`, PR #403. Sin publicar.
