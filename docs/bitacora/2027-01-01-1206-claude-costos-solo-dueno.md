# 01-ene-2027 · Costos de la ficha del equipo terminado y de Devoluciones: solo el dueño (sin publicar)

- Pedido: «Si, prepáralo y enséñamelo».
- **Ficha:** el cuadro de costo y el envío del lote, solo el dueño. Los demás ven «Piezas usadas» con la cantidad y sin dinero. Los administradores conservan agregar, editar, quitar, descontar, marcar listo y editar el envío.
- **Exportaciones «Info Plus» (Excel y formato):** llevan costos. En la ficha, solo el dueño; en el lote, igual que antes.
- **Devoluciones:** «Costo total invertido», solo el dueño.
- **Sin tocar:** el lote, «Ver historial» y las ventanas de editar pieza o envío siguen enseñando costos a los administradores.
- Pruebas con datos inventados a 360, 390 y 1280, con técnico, otro administrador y dueño: `costos-ficha-devolucion` nueva 66, `costo-pieza-oculto`, `tecnico-panel` y `reacond-ui` pasan. `reacond-flujo-completo` no termina, problema anterior ya anotado.
