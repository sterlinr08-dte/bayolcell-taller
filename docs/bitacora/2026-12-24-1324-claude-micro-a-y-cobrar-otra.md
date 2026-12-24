# Facturar: micro animación A y «Cobrar otra» (`caja27`, SIN PUBLICAR)

- **Dueño (24-dic-2026):** eligió «La A.» de las micro animaciones y dijo «Pero 30 segundos es mucho.»
- **Rama:** `claude/facturar-micro-a`. Solo pantalla; ninguna función ni dato cambia.
- **A:** «Enviando» y «Comprobando» con tres puntos en ola; al terminar, un ✓ que se dibuja. Quieto con «reducir movimiento».
- **Cobrar otra:** a los 6 s de tocar, la cajera puede volver a Pendientes y atender a otro. La factura anterior sigue sola y avisa «Factura CO… lista en Hechas» o de cuál prefactura hubo problema. El bloqueo contra dobles no cambia: lo lleva el servidor.
- **Pruebas:** pantalla 185, 78 y 36 (simulado). Todas pasan.
- **Pedido nuevo, en conversación:** facturar directo sin hacer antes la prefactura, como la pantalla «Factura» de Info Plus. Opciones dadas: A) por dentro crea la prefactura; B) enviar sin prefactura (sin probar). Se le pidió grabación de pantalla, no su clave.
- **«Puede esperar 10 segundos. Como máximo.» (dueño):** a los 10 s la pantalla vuelve sola a Pendientes y avisa «Prefactura N: le avisamos al terminar». El botón «Cobrar otra» sigue saliendo a los 6 s.
- El ✓ ya no lleva fondo (chocaba con la clase `bccf-ok`; ahora es `bccf-visto`).

## Lista de Pendientes al instante (mismo día)
- **Dueño:** «la pendiente se queda como buscando, dura como 5 segundos». Medido en Supabase: 4.9 s de mediana, 7 s el máximo.
- La pantalla lee la lista una vez al entrar al taller (solo a quien puede facturar), la enseña al instante y la actualiza por detrás. Solo en memoria, 10 minutos como máximo; se olvida al cerrar la sesión. La recién cobrada sale 2 minutos de la lista. Si no se pudo actualizar, lo dice.
- Prefiere dejarlas a la vista; no se hace la lupita de Info Plus.
- **Consumo de Supabase (preguntó si tendría que subir de plan):** plan Pro, 2 M de llamadas a funciones al mes. Hoy 13,722 en 24 h (unas 412,000 al mes, 21 %). Facturar las tres tiendas (60 facturas al día) suma unas 18,000, estimado. Extra: US$ 2 por millón.
- **Pruebas:** pantalla 207, 78, 36 y 48. Todas pasan (simulado).
