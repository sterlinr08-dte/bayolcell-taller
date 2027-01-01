# 01-ene-2027 · Atención al cliente con las cinco directrices (construida, sin publicar)

**Pedido del dueño:** «Sigue con los ajustes gráficos» y, con la propuesta a la vista, «Sí, constrúyela así».

## Cambio
- `taller-ui-atencion.css` (nuevo, solo `#v-atencion`; `bc_uiord_off` quita estos estilos, pero no devuelve el orden anterior de las secciones, que cambió en `taller-app.js`): un naranja por orden, estado una vez, cifras en una tira, fallas vacías en un renglón y dos columnas en PC.
- `taller-app.js`: orden de las secciones, nombres cortos de las cifras en el celular, avisos «Sin reparar» y «Reparación externa» sin emojis ni fondos de color. Los botones y permisos son los mismos.
- «Agregar tarea» ahora dice «Agregar falla», también en Órdenes y Mi trabajo (misma ficha). Lo demás de la ficha no cambia allá.
- En los demorados, el estado sale en letra normal («No reparado»); es la misma función que usa Inicio.
- En el celular, los demorados salen arriba si hay; con cero, bajan al final.

## Dos fallas encontradas y corregidas en «Reparaciones terminadas»
- Al tocar otro período, la marca no cambiaba de botón.
- «Aplicar» podía leer las fechas de otra pantalla: las casillas se repiten en Reportes, Mi trabajo y Atención. Ahora lee las de la pantalla abierta.

## Pruebas
- Nueva `scripts/pruebas/atencion-limpia.cjs` a 360, 390, 820 y 1280 px: 119 de 119, con administrador y con personal de servicio, y con órdenes completas (propuesta del técnico, piezas, garantía, atraso, entregadas y canceladas). `ordenes-tres-fallas`: 72 de 72. `reacond-orden`: sin fallas.
- Comparadas contra la versión publicada a 390 y 1280 px: Reportes, Inicio, Reacondicionados y Órdenes, idénticas; en Mi trabajo solo cambia «Agregar falla».
- La segunda revisión encontró, y se corrigió: casilla de fallas menor de 44 px al tocar, «Aceptar» propuesta sin destacar, «Garantía vencida» sin rojo y «Reabrir por garantía» cortado.
- No se tocó Info Plus, la base ni las funciones del servidor.

## Estado
Rama `claude/atencion-limpia`, sin publicar. Falta el sí del dueño y verlo en su iPhone.
