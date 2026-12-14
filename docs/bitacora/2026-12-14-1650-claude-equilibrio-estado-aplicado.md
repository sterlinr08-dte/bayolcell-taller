# 14-dic-2026 16:50 (RD) · Claude · Parche «estado por confirmar» aplicado en la rama del equilibrio (sin publicar)

## Pedido
- El dueño pidió por voz a otra sesión: «Pero tú puedes hacer eso y yo nada más… que le diga que lo publique».
- Esa sesión me pasó el parche `equilibrio-junta-estado.patch` (pe37) para aplicarlo **encima de `claude/equilibrio-movimientos` (c3d63ed)**, probarlo y dejarlo listo.
- No es una orden de publicar: se publica solo con el «Publícalo» escrito del dueño.

## Cómo se aplicó
- El parche llegó con los caracteres escapados como HTML (`&amp;`, `&lt;`, `&gt;`), así que `git apply` no lo podía usar.
- Se aplicaron **los mismos cambios a mano**, bloque por bloque, con un script que exige que cada bloque aparezca una sola vez. No se agregó nada que el diff no traiga.
  - `conta-equilibrio.js`: 11 bloques.
  - `taller-app.js` (estado y anotado_por): 1.
  - `taller.html` (pe37): 1.
  - `scripts/pruebas/README.md`: 3.
  - Pruebas: 3 + 1.
  - Archivos nuevos: la bitácora `2026-12-14-1630-claude-equilibrio-junta-estado.md` y la migración `20261214161157` con su vuelta atrás.
- `scripts/minificar.sh` regenerado; `taller-app.min.js?v=20261214-ge2`.

## Base (solo lectura)
- La migración `20261214161157` **ya estaba aplicada**: no se volvió a correr.
- Columnas: `estado` (texto, no nulo, por defecto `por_confirmar`, con candado `por_confirmar|confirmado`), `anotado_por` y `comprobante`.
- `conta_movimientos` sigue con **0 filas**.

## Resultados

| Prueba | Resultado |
|---|---|
| `equilibrio-movimientos.cjs` (Node) | **44 de 44** |
| `gasto-renglon.cjs` (navegador, 390 y 1280 px) | **34 de 34**, incluye «entra confirmado y con quién lo anotó» |
| `equilibrio-mejoras.cjs` (navegador) | Todo bien |
| Consulta de pe37 contra el servidor real (con la clave pública) | HTTP 200. Control con una columna que no existe: HTTP 400. La consulta con `estado,anotado_por` es válida |
| pe35 (publicado) contra pe37 con los renglones reales de nov y dic, tabla vacía | **0 diferencias en 58 comparaciones** (totales, punto de equilibrio y pantallas de las 4 pestañas) |
| Noviembre, igual que hoy | Santiago 469,184.26 · Moca 100,120.35 · Navarrete 95,130.90 · comunes 338,461.81. Coincide con la suma hecha directo en la base. No consulta la tabla |
| Diciembre abre sin error | 1 consulta a la tabla, 0 errores |

## No hecho
- No se cargaron movimientos, ni se cambiaron el 606, los Estados o los permisos.
- No se publicó.
