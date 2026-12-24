# 24-dic-2026 · Factura: «Cobrar», «Cobrar e imprimir» y «Anular» (maqueta)

Sigue a `2026-12-24-1337-claude-factura-igual-prefactura.md`. Sin programar ni publicar.

- **Dueño:** a veces no necesita imprimir. Dos botones: «Cobrar» y «Cobrar e imprimir». En 390 px miden 138×54 y 218×54.
- **Dueño: «Y anular».** La conexión de Info Plus no tiene ruta para anular. Propuesto: en «Cobradas», «Anular» abre una ventana con el número para copiar y el paso a Info Plus Web. El taller lee si la factura dejó de existir y la marca «Anulada» solo.
- Cuidado al programarlo: Info Plus responde igual por una factura anulada que por una inexistente. Solo se marca si antes se había leído bien, y una falla de red nunca cuenta como anulada.
- Falta decidir quién ve «Anular» (propuesto: solo administrador).
