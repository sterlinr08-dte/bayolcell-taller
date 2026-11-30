# Claude: «Traer del almacén Taller» sin marcar y eSIM en Mi Trabajo (30-nov-2026)

## Pedido del dueño
> Pon que esa ventana no salga con los equipos seleccionados, y sobre lo de eSIM ponlo en Mi Trabajo, que los técnicos y vendedores lo puedan ver.

## Cambios
1. **Reacondicionados → «Traer del Taller»** (`taller-app.js`, `traerDelTaller…`):
   - Los equipos ya no salen marcados al abrir; antes salían todos.
   - El contador arranca en 0.
   - Con 0 marcados, «Crear lote» avisa «Marque un equipo», igual que antes.
   - «Marcar visibles» sigue para marcar todos de un toque.
2. **Mi Trabajo** (`taller-esim.js`, `botonesLibres`): botón «Probar eSIM» al lado de «Actualizar».
   - Abre la prueba libre (solo el QR; no guarda nada).
   - Mi Trabajo no pide permiso, así que lo ve todo el que entra ahí.
   - **Ojo:** los usuarios con permiso `solo_movil` (app del celular) solo ven Prefactura y CRM. A esos no les llega.
3. Versiones en `taller.html`:
   - `taller-app.min.js?v=20261130-trt1`, regenerado con `scripts/minificar.sh`;
   - `taller-esim.js?v=20261130-esim3`.

## Pruebas
- `node --check` de los dos archivos: OK.
- Página aislada con la cabecera real de Mi Trabajo, a 390 px y a 1280 px: el botón mide 44 px de alto (111 × 44) y queda en la misma fila que «Actualizar».
- La ventana de Traer del Taller no se probó con Info Plus en vivo: necesita sesión de administrador.

## Estado
Rama `claude/traer-sin-marcar-esim-mitrabajo`, **sin publicar**: espera el «Publícalo» del dueño.
