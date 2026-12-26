# Prefactura: no se guarda sin saber el precio del cliente (`nivel2`), SIN PUBLICAR

- **Pedido:** el dueño pasó un hallazgo de la revisión del PR #477: si Info Plus no contesta el nivel del cliente, Prefactura avisa pero deja guardar en «Por mayor» (ejemplo inventado: RD$ 1,000 pasa a RD$ 700).
- **Comprobado en el código:** es cierto. Quedaba así a propósito, porque antes del PR #477 todo cliente con código salía en «Por mayor» sin aviso. Factura no tiene el problema en la venta directa (el servidor no sigue), pero al jalar una prefactura usa el nivel con que se guardó.
- **Cambio (solo pantalla, `taller-prefactura.js` y `.css`):**
  - si no se lee el nivel, o tarda más de 12 segundos, sale un aviso fijo con «Reintentar», «Cliente final», «Por mayor» y «Extremo»;
  - Guardar, Guardar e imprimir y F9 no siguen hasta leerlo o escogerlo;
  - cambiar de cliente o escoger el nivel arriba quita el aviso.
- **Quién puede escogerlo:** cualquiera que haga prefacturas, igual que hoy con el nivel de arriba. Falta que el dueño diga si debe ser solo un administrador.
- **Pruebas simuladas:** `nivel-del-cliente.cjs` pasa completa a 390 y 1280 px, con 14 comprobaciones nuevas por tamaño. Otras 7 de Prefactura pasan. `prefactura-stock-otras` y `prefactura-boton-precio` fallan igual con la versión publicada: buscan partes de la pantalla que ya no existen.
- **Sin comprobar:** Safari, sesión real y una falla real de Info Plus.
- **Rama:** `claude/prefactura-nivel-confirmar`, encima de `claude/notas-pr477`.
