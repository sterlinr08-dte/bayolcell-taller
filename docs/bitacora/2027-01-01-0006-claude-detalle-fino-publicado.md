# 01-ene-2027 00:06 · Publicado: detalle fino, artículos en mayúscula y Prefactura nueva

**Pedido:** el dueño contestó «Si» a publicar el detalle fino, las mayúsculas y la Prefactura nueva en bayolcell.com y a actualizar `infoplus-factura-preparar` e `infoplus-factura-enviar`. Ver `2026-12-31-2341-claude-detalle-fino-prefactura.md`.

## Qué se publicó
- PR #505 en `main`, commit `0643669`. Las tres revisiones (unit, Chromium y Safari) pasaron antes de unir.
- bayolcell.com sirve los archivos nuevos: comparados con `main`, iguales.
- `infoplus-factura-preparar` v20 (10 archivos) e `infoplus-factura-enviar` v18 (12 archivos), las dos con sesión obligatoria.

## Qué cambió en las funciones
- Solo `factura-armar`, `factura-cambios` y `factura-carro`, más `articulo-nombre` nuevo: un artículo agregado en Factura sale con su detalle en el nombre.
- Lo demás se subió igual a como estaba en vivo. Cuatro archivos compartidos en vivo son más viejos que los del repo: `cliente-nivel`, `prefactura-estado`, `factura-cajero` y `factura-respuesta`. No se tocaron porque no eran parte de lo aprobado.
- **Ojo:** volver a subir estas funciones desde el repo cambiaría también esos cuatro. Pide su OK.

## Comprobado
- Después de subirlas se bajaron y se compararon con el paquete probado: 22 de 22 archivos iguales.
- Las dos arrancan y responden. Sin sesión, la vista previa contesta 401.
- No se hizo ninguna factura ni se consultó Info Plus. Los permisos de envío no cambiaron.

## Sin comprobar
- Una venta con sesión real después del cambio: lo verá el dueño al abrir Factura.
