# Reacondicionados: un solo botón destacado — rama, SIN publicar (18-dic-2026, ~12:05 a. m. RD)

Continúa a `2026-12-17-2345-claude-reacond-visual.md`.

- **Pedido del dueño:** «Un solo botón destacado» (dicho en otra sesión).
- **Elección: se queda destacado «Asignar equipo»** (naranja).
  - Es la acción del día a día.
  - El naranja es el color de acción de Bayol según `DESIGN.md`.
- **«Traer del Taller» pasa a blanco**, igual que «Registrar pieza usada» y «Registrar equipo existente».
  - Antes era verde oscuro (`btn-dark`).
  - Solo lo ve el administrador (`btnTraerTaller`, 19-nov-2026) y se usa de vez en cuando: crea un lote con lo que llegó al almacén Taller.
- **Cambio:** `bc-reacond-limpio.css` §5 d), versión `?v=20261217-rl3`. Solo CSS: no cambia ids, `onclick` ni la base.
- **Pruebas** (banco local, 1280 y 390 px):
  - Un solo botón de color en la pantalla.
  - 6 de 6 etapas completas en la PC.
  - 4 de 4 botones visibles en el celular.
  - Todo mide 44 px o más y no hay desplazamiento hacia los lados.
- **Estado:** rama `claude/reacond-visual`. No publicado.
