# Velocidad, opción B: ya estaba resuelta, no se cambió código (17-dic-2026, ~11:00 p. m. RD)

- **Pedido:** «Sí, la B». La pantalla de chats debía pedir solo los chats que muestra, no los 20,671 abiertos.
- **Lo que se encontró:**
  - El dato de «20 mil chats» salió de `pg_stat_statements`, que acumula desde el 21-may-2026.
  - En los registros de la API de las últimas 24 h, los navegadores ya no hacen esa consulta (`estado=eq.abierto` sin línea).
  - La lista de chats se pide de **60 en 60** (`limit=60`, capa `crm-whatsapp-pagination.js`).
  - Los contadores de `crm-social-hub.js` se saltan desde el 10-nov cuando no están en pantalla.
  - Lo único grande que queda es la consulta de etiquetas (`etiquetas=neq.[]`, `limit=2000`), unas 54 veces al día, y solo trae los chats que tienen etiqueta.
- **Resultado:** no hacía falta cambiar código. Los 5 índices de la opción A (PR #459) ya ayudan a esa lista de 60.
- **Sigue pendiente:** la opción C (registro de Zernio, 780 MB). No se tocó.
