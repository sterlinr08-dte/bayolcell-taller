# Reacondicionados: arreglo visual — rama, SIN publicar (17-dic-2026, ~11:45 p. m. RD)

- **Pedido del dueño:** «Empieza con Reacondicionados», después de la revisión visual (`2026-12-17-2330-claude-revision-visual.md`).
- **Corrección a esa revisión:** son 6 etapas, no 7. El problema real era que «06 Despachados» quedaba cortada en la PC.
- **Cambio:** solo estilo, en la capa que manda en esta pantalla (`bc-reacond-limpio.css`, sección 5). La versión pasa a `?v=20261217-rl2` en `taller.html`.
  - a) No se repite el título «Reacondicionados» dentro de la tarjeta, porque ya está en la barra de arriba.
  - b) PC (≥ 901 px): las 6 etapas en una sola línea, en rejilla de 6. Se oculta el número 01–06, porque el orden ya se ve de izquierda a derecha.
  - c) Celular (≤ 900 px): los 4 botones en 2 columnas, todos a la vista. Antes era una fila deslizable y 2 quedaban fuera de la pantalla.
  - No mueve botones, ids ni `onclick`. Se apaga como antes, con `localStorage.bc_reacond_limpio_off='1'`.
- **Pruebas (banco local con datos de prueba):**
  - A 920, 1024, 1280 y 1366 px: 6 de 6 etapas dentro de la tarjeta, ninguna etiqueta cortada, título sin repetir, 4 botones visibles, sin desplazamiento horizontal.
  - A 390 px: 4 de 4 botones dentro de la pantalla. Las etapas siguen deslizándose de lado, como antes.
  - Medidas táctiles: etapas 44 px y botones 44 px en PC, 49 px en el celular.
  - **Prueba existente `reacond-flujo-completo.cjs`:** se traba en el paso 2 (el recorrido del equipo 1, línea 140) y se corta a los 15 min, **igual en `main` sin este cambio**. Es un fallo de la prueba que ya existía; no lo causa este CSS. Queda pendiente arreglar la prueba.
- **No incluido** (queda para que el dueño decida):
  - Hay dos botones principales que compiten: «Traer del Taller» (azul) y «Asignar equipo» (naranja).
  - La lupa sigue sola en su renglón.
- **Estado:** rama `claude/reacond-visual`. No publicado. Espera su «Publícalo».
