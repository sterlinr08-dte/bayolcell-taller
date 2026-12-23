# «Facturar»: correcciones de la revisión (rama, SIN PUBLICAR)

Corrige a `*-claude-facturar-cambios-con-permiso.md` y `2026-12-23-1408-claude-facturar-pendientes.md`.

- **Fallo corregido:** con Info Plus lento, lo que la cajera escribía mientras contestaba se perdía. Ahora el campo conserva foco y texto, y no se puede facturar con una respuesta vieja. Las pruebas ya simulan 1.2 s.
- **Mínimo:** vuelve la regla del dueño del 2-nov: sin mínimo guardado, solo subir. El administrador, libre.
- **«Posible repetida»:** ahora también compara vendedor y monto (±20 %). Con las ventas de diciembre de Navarrete baja de 55 % a 24 % de avisos. Sigue detectando la 122311.
- **Corrección:** la pantalla publicada hoy NO sirve completa con las funciones nuevas: no tiene el botón para confirmar una posible repetida. Hay que publicar funciones y pantalla **en la misma sesión**.
- `taller-app.min.js` regenerado con el permiso nuevo.
- **Pruebas:** servidor 50, pantalla 92 (390 y 1280 px), simuladas.

## Registro atrasado del 23-dic
- Punto de equilibrio de noviembre, con el sí del dueño: se agregó la cuota de préstamos (como «estimado») y se pusieron en 0 una publicidad repetida y el TSS calculado por tienda, cada uno con su nota. Respaldo: `_respaldo_conta_equilibrio_20261223`.
- Sondeo `infoplus-banco-sondeo-20261223`: retirado (410). `TransaccionBanco` trae casi solo depósitos, sin referencia ni descripción.
- Dagoberto avisó que `cxp` ya trae código de compra, localidad y filtro por fecha. Sin comprobar.

## Al desplegar
1. Comparar las funciones desplegadas con `main` antes de reemplazarlas. 2. Migración por partes (el conector retiene el `revoke`) y revisar permisos. 3. `preparar`, `enviar` (apagada) y `pendientes`, con todos los `_shared`. 4. Publicar la pantalla. 5. Probar con prefacturas reales sin enviar.
