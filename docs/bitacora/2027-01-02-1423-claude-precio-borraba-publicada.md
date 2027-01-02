# Publicado: cambiar un precio en Prefactura ya no borra la venta

**OK del dueño:** «Si» a publicar el arreglo del precio (02-ene-2027). PR #524, `main` `870e8c5`. Detalle en `2027-01-02-1401-claude-precio-borraba-prefactura.md`.

**Comprobado en vivo:** `taller.html` y `taller-prefactura.js?v=20270102-pre1` son iguales a `main`; la prueba pasa con ese mismo archivo. No verificado en un iPhone real.

**Revisión de GitHub:** la primera corrida de Chromium se quedó trabada más de 9 minutos sin dar resultado; la segunda pasó en 1 minuto. Se unió solo con las tres en verde.

**Pendiente:** enseñarle al dueño las opciones para el toque de «afuera» que cae en Cancelar (rama `claude/prefactura-toque-afuera`, hay que traerle `main`).
