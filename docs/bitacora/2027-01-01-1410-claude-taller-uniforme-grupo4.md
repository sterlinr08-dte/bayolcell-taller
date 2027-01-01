# 01-ene-2027 · Taller uniforme, grupo 4: el último

- **Pedido del dueño:** que todo el taller se vea como Factura y Prefactura. Los grupos 1, 2 y 3 ya están publicados (PR #516, #517 y #518).
- **Pantallas:** Configuración (sus cinco pestañas), Incentivos técnicos, Mis incentivos, Etiquetas, Configuración de impresora, Estadísticas, Diagnóstico (sus tres pestañas), Catálogo web y Rifa por factura.
- **Fuera a propósito:** Prefactura, Factura, Arqueo, Atención al cliente y Reportes ya tienen este diseño; el chat del CRM no se toca.
- **Qué cambia (solo el aspecto):**
  - pestañas y filtros blancos, con el elegido oscuro; en el celular las pestañas de Configuración se deslizan y ya no salen encimadas;
  - Estadísticas: cifras sin raya de color, «Privado» en gris y filtros del mismo tamaño que los demás;
  - Etiquetas: el papel elegido lleva borde oscuro y el naranja queda para «Imprimir etiqueta»;
  - Diagnóstico: el rojo de los botones pasa a oscuro (pestaña elegida) y naranja (acción);
  - Incentivos: tarjetas blancas planas;
  - Impresora: el papel elegido lleva borde oscuro, igual que en Etiquetas;
  - Configuración: editar y borrar pasan a botones blancos redondos. Las categorías conservan su raya porque ese color lo elige el usuario.
- **Archivos:** `taller-uniforme.css`, `taller.html` (clase `uni` y versiones), `taller-app.js` (las pestañas de Configuración usan `_tabALaVista`) y su `.min.js`.
- **No cambia:** cálculos, datos, permisos, impresión ni base de datos. Las reglas solo alcanzan a estas nueve pantallas.
- **Pruebas:** con datos inventados, 15 vistas a 1280 y 390 comparadas con lo publicado: mismos botones y mismos montos (dueño y empleado). A 360 nada se desborda. Modo normal y ligero. Lo que se toca llega a 44 × 44. Pasan `etiqueta-almacen`, `etiqueta-precio`, `impresion-facil`, `impresora-estado`, `label-diag-grande`, `diagnosticos-lote`, `prefactura-dos-botones` y `arqueo-menu`.
- **También se abrió lo escondido:** ajuste fino, cómo se instala, herramientas avanzadas, impresora conectada, y catálogo, rifa, marcas y roles con registros. Las etiquetas de la vista previa salen idénticas a lo publicado (mismos estilos y medidas). Las ventanas emergentes viven fuera de estas pantallas y no cambian.
- **Sin comprobar:** un iPhone real, ni una impresión real.
- **Apagar en un equipo:** `localStorage.bc_uni_off='1'`.
