# 01-ene-2027 · Costo de la pieza en la evaluación: solo el dueño (sin publicar)

- Pedido: «Quitalo», a la pregunta de quitarles a los técnicos el costo que sale al escoger una pieza cuando evalúan, y enseñárselo antes de publicar.
- Cambio: la lista de piezas de la evaluación (`_initEvalPiezaSelect` en `taller-app.js`) pide `esDueno()` para escribir «Costo». Código, nombre, marca y existencia siguen igual.
- Pruebas: `costo-pieza-oculto.cjs` nueva, 14 de 14 (técnico, otro administrador y dueño, 390 y 1280); `tecnico-panel.cjs` 135; `factura-buscador.cjs` 227.
- Pendiente: el sí del dueño para publicar y preguntarle por los costos de la ficha del equipo y de Devoluciones.
