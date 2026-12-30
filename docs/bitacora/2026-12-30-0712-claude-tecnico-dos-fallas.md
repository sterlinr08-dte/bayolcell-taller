# Técnico: «Enviar a revisión» a la vista y casilla que vuelve a su lugar

**Pedido del dueño:** «Si», a corregir las dos fallas del técnico halladas con los usuarios simulados y enseñarlas antes de publicar.

**Causas** (`taller-app.js`):
- El paso a revisión solo se ofrecía en la pregunta al marcar la última falla. Si se cancelaba, quedaba un círculo del recorrido, sin un botón claro.
- El navegador marca la casilla al tocarla. Al cancelar la nota no se guardaba nada, pero nadie la desmarcaba.

**Cambios:**
- Botón «Enviar a revisión» de 54 px debajo de las fallas cuando todas están resueltas y el equipo sigue en el taller. Lo ven el técnico del equipo o de una de sus fallas y el administrador. Usa `cambiarEstadoProceso`, con las mismas validaciones e historial, y un candado contra el doble toque.
- Si falta una pieza, no sale el botón y dice «Fallas resueltas. Falta recibir una pieza.»
- La casilla vuelve a como estaba al cancelar la nota o si no se pudo guardar (al marcar y al reabrir).
- Textos: «¿Marcar el equipo como FINALIZADO para que la administración lo reciba?» → «¿Enviar el equipo a revisión?»; «Sí, continuar» → «Enviar a revisión».

**Pruebas:** `scripts/pruebas/tecnico-revision.cjs` (nueva, 390 y 1280 px) y las de Reacondicionados (proceso, orden, pistola del técnico, costado, asignar, interfaz, fase 2 y limpio). La casilla se probó también en las órdenes de clientes.

**No termina:** `reacond-flujo-completo.cjs` se cuelga igual en `main`: no conoce la ventana de probar el eSIM que salió después. Aquí pasa hasta el paso 7b (tareas hechas → calidad), que es el tramo de este cambio; del paso 8 en adelante no se verificó con ella. No se probó con una cuenta real.

**Estado:** rama `claude/tecnico-dos-fallas`, sin publicar. Espera el OK del dueño.
