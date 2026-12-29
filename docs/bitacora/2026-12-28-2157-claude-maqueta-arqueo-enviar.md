# Maqueta: la cajera hace el arqueo y lo envía a Info Plus

- **Pedido del dueño:** ver la pantalla con los tres casos (cuadra, sobra, falta) y el aviso de facturas hechas o cambiadas en un día ya cerrado («Si»).
- **Archivos:** `docs/maquetas/arqueo-enviar.html` (se puede tocar) e `img/2026-12-28-arqueo-enviar-maqueta.png`. Datos inventados.
- **Reglas dibujadas:** cuadra o sobra → se envía; falta → no se envía hasta completar el dinero y contar de nuevo, o hasta que el dueño autorice. El primer conteo queda guardado. Si Info Plus no responde, se busca antes de reenviar.
- **Aviso al dueño:** «Cambios en días cerrados», factura nueva o cambiada, con tienda, fecha y arqueo.
- **Pruebas:** 17 pantallas a 390 y 1280 px: todo lo que se toca ≥44 px, letra ≥13 px, sin desborde. Recorridos cuadra y falta → completa → envía. En la maqueta, «Completar y contar de nuevo» salta directo al resultado; en la real se vuelve a contar.
- **Estado:** solo maqueta. No cambia el taller, la base ni Info Plus. No publicada.
- **Siguiente:** que el dueño diga qué cambia; después construir apagado, tienda por tienda, Moca primero.
