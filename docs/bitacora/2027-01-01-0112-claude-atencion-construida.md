# 01-ene-2027 · Atención al cliente con las cinco directrices (construida, sin publicar)

**Pedido del dueño:** «Sigue con los ajustes gráficos» y, con la propuesta a la vista, «Sí, constrúyela así».

## Cambio
- `taller-ui-atencion.css` (nuevo, solo `#v-atencion`, se apaga con `bc_uiord_off`): un naranja por orden, estado una vez, cifras en una tira, fallas vacías en un renglón y dos columnas en PC.
- `taller-app.js`: orden de las secciones, nombres cortos de las cifras en el celular, avisos «Sin reparar» y «Reparación externa» sin emojis ni fondos de color. Los botones y permisos son los mismos.
- «Agregar tarea» ahora dice «Agregar falla», también en Órdenes y Mi trabajo (misma ficha). Lo demás de la ficha no cambia allá.
- En el celular, los demorados salen arriba si hay; con cero, bajan al final.

## Dos fallas encontradas y corregidas en «Reparaciones terminadas»
- Al tocar otro período, la marca no cambiaba de botón.
- «Aplicar» podía leer las fechas de otra pantalla: las casillas se repiten en Reportes, Mi trabajo y Atención. Ahora lee las de la pantalla abierta.

## Pruebas
- Nueva `scripts/pruebas/atencion-limpia.cjs` a 360, 390, 820 y 1280 px: 59 de 59. `ordenes-tres-fallas`: 72 de 72.
- No se tocó Info Plus, la base ni las funciones del servidor.

## Estado
Rama `claude/atencion-limpia`, sin publicar. Falta el sí del dueño y verlo en su iPhone.
