# Factura directa: pedido del dueño y maqueta (sin construir)

- **Dueño (24-dic-2026):** «eso es ocasional. Igual en Navarrete, Josmeri puede facturar directo para a veces no tener que estar creando prefactura… puedes crearme la parte que yo pueda facturar también». La prefactura sigue igual.
- **Lectura:** quiere facturar **sin** prefactura (opción B). Falta que confirme la maqueta.
- **Modificar una factura hecha:** la API de Info Plus no tiene cómo modificar ni anular; se hace en Info Plus Web. Antes de cobrar sí se cambia en el taller.
- **Plan técnico:** botón «Factura directa» en Facturar; el servidor arma los artículos, precios y existencia desde el catálogo e Info Plus (nunca de la petición) y reutiliza cobro, IMEI, ticket y búsqueda del número. Permiso propio. Bloqueo contra dobles con un código único en vez del número de prefactura.
- **Sin verificar:** que Info Plus acepte una factura sin `codprefactura`. Pide una factura real de prueba.
- **Preguntado:** quién es el vendedor y si Yosmeiry puede cambiar precios.
