# 01-ene-2027 · Taller uniforme: la orden en ventana y precisión sobre las ventanas

- **Precisión:** el estilo de las ventanas (`.modal-box`) vale para **todo** el taller, también las que se abren desde el CRM (plantilla, contacto, ubicación, adjunto, reenviar) y desde Factura y Prefactura. La pantalla del chat (`#waWrap`) no cambia. La entrada de la muestra decía «no cambia Factura ni Prefactura»: eso vale para sus pantallas, no para sus ventanas.
- **Corregido:** «No reparado» conserva el rojo dentro de la ventana; la orden abierta en ventana usa el mismo estado que Mi trabajo; `.kpi-row` escondida por código sigue escondida.
- **Revisado como técnico:** órdenes asignadas con fallas, propuesta pendiente, panel de «Trabajar», evaluación y «Mantenga para anular». Mismos botones que en `main`, sin texto ilegible. También en modo liviano.
- **Pruebas:** pasan `atencion-limpia`, `ordenes-tres-fallas`, `tecnico-panel`, `traer-taller-compra`. `reacond-costado-funciones` sigue parándose en «Aprobar calidad», igual que antes de este trabajo.
- **Último ajuste:** en Mi trabajo, a 390 px, los botones van de dos en dos (a 360 px el nombre largo toma el renglón completo).
