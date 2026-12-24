# 24-dic-2026 · Pantalla Factura construida (sin publicar)

Rama `claude/factura-pantalla` (sale de `claude/facturar-micro-a`, que sigue esperando el OK para publicarse sola). El dueño aprobó programarla («Exacto», «Sí, ve terminando»). **Nada desplegado ni publicado; ninguna factura real.**

**Pantalla** (`taller-caja-factura.js`, `caja28`; el menú ahora dice «Factura»)
- Hoja con el orden de Prefactura, en su propia vista. Prefactura no se convirtió ni se duplicó.
- «Prefactura N» jala una pendiente. «Cobradas» y «Nueva» al lado. Pregunta antes de dejar una factura a medias.
- Directa o jalada: precio, cantidad, quitar, buscar por nombre o código, escanear IMEI, y Delivery, Servicio, Activar y Recarga.
- «Cobrar» y «Cobrar e imprimir». La elección va con la venta aunque termine después de soltar la pantalla.
- «Anular» (administrador, en Cobradas): copia el número, abre Info Plus Web y se marca sola cuando el servidor comprueba que ya no existe.
- Quedó fuera: descuento en Factura. Si la prefactura trae uno, se cobra; si además se cambia, manda a Info Plus.

**Servidor (solo en el repo)**
- `_shared/factura-carro.ts`: compara la lista con la prefactura y aplica la regla de precio.
- `factura-armar.ts`, `infoplus-factura-enviar`, `infoplus-facturas-taller`: venta directa con clave propia (`D-…`) que impide cobrar dos veces; acción `anulada`.
- Migración `20261224180000_caja_factura_carro.sql`: permite anotar «cantidad» y «quitado». Sin aplicar.

**Regla de precio:** `ventas_facturar` sin `ventas_facturar_precio` = solo sube. Afecta a Yosmeiry y a Michelle, también en Prefactura (precio y descuento). En Prefactura la revisión es de la pantalla; en Factura, del servidor. El nivel «Por mayor» se puede seguir eligiendo en Prefactura.

**Pruebas (simuladas):** pantalla 271, cobradas y arqueo 99, menú 39, Prefactura a Factura 51; servidor 153, 76 y 65 nuevas. `prefactura-boton-precio.cjs` falla igual en `main`.

**Para publicar, en este orden:** migración → funciones `preparar`, `enviar`, `facturas-taller` (y `prefacturas-pendientes` y `arqueo` si comparten archivos) → pantalla.

**No verificado:** que Info Plus acepte una factura sin prefactura. Hace falta una real de prueba, con aviso y su OK.
