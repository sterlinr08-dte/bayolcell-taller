# Contar caja con movimiento (`arq12`)

- **Dueño, 27-dic-2026:** vio el video de la maqueta y contestó «Publícalo».
- **Qué se mueve:** el botón − / + se encoge y se pone naranja; la cantidad entra desde abajo al sumar y desde arriba al restar; el total sube o baja contando y termina en el valor exacto. Al escribir, el total sale de una vez.
- **Modo ligero:** apaga toda animación del taller. En celulares y tabletas (puntero táctil) se dejan las tres de esta pantalla, que solo corren al tocar; en PC sencillas se respeta el modo ligero (ahí solo se ve el color del botón y el total contando).
- **Reducir movimiento:** todo aparece al instante.
- **Excepción a DESIGN.md:** la cantidad anima `padding` y `color`, no solo `transform`/`opacity`.
- **Pruebas:** `conteo-pantalla.cjs` (390 táctil, 1280 y 1600), `arqueo-menu.cjs` y `conteo-servidor.mjs` pasan; movimiento visto en video del servidor de pruebas. Sin probar en Safari.
- **Solo pantalla:** sin cambios de función ni de base de datos. El PR incluye las notas del #479 y la referencia del reel.
