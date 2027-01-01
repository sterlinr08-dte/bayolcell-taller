# 01-ene-2027 · Taller uniforme: corrección del borde en las filas del lote

- Corrige la entrada anterior del grupo 1: decía que `reacond-orden` pasaba y **fallaba** a 1240 px (columna «Estado» corrida 1 px). Contra `main` pasaba, así que era de la capa nueva.
- **Causa:** `taller-uniforme.css` le ponía borde a las filas `.rord`, que ya traen el suyo. Ahora quedan fuera.
- «Trabajar» en Mis reacondicionados va naranja: es la acción principal del técnico.
- `reacond-orden` repetida en los 14 anchos después del arreglo: pasa.
