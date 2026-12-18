# Revisión visual de 4 pantallas del taller — solo informe, sin cambios (17-dic-2026, ~11:30 p. m. RD)

- **Pedido:** el dueño respondió «1» a «Revisión visual» (dicho en otra sesión).
- **Pantallas elegidas por uso real** (registros de la API de las últimas 24 h):
  - CRM de WhatsApp
  - Reacondicionados
  - Prefactura
  - Mi trabajo
- **Método:**
  - Banco local con `scripts/pruebas/servidor.cjs` y `supabase-stub.js` (datos de prueba).
  - Capturas a 1280 y 390 px.
  - Maqueta del «después» con una hoja CSS inyectada solo en la captura; no se cambió la app.
- **Hallazgos principales:**
  - **Reacondicionados:** la etapa 06 queda cortada y la 07 no se ve. El título sale dos veces. Hay dos botones principales que compiten. En el celular se salen botones de la pantalla.
  - **CRM:** una barra oscura tapa «Mensajes» en la pastilla de WhatsApp. «Pendiente de co…» se corta. Hay 6 botones solo con ícono.
  - **Mi trabajo:** muchas cajas vacías grandes con borde punteado, títulos en Mayúsculas Por Palabra y título repetido.
  - **Prefactura:** la barra fija de abajo tapa el final del resumen. Hay textos en MAYÚSCULAS. La «i» de Comentario es diminuta. En el celular, los precios de los atajos quedan detrás de la barra.
- **Entrega:** página `revision-visual-taller.html`, enviada al dueño en el chat (no queda en el repo).
- **Estado:** nada cambiado. El siguiente paso, si el dueño elige, es arreglar pantalla por pantalla en una rama, con capturas y su «Publícalo».
