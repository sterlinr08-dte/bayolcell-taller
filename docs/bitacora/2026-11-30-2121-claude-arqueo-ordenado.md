# 2026-11-30 21:21 — Arqueo ordenado: pantalla y ticket (sin publicar)

## Pedido
- El dueño mandó la foto del ticket del arqueo AR1981 de Info Plus (Santiago, 30-nov) y pidió: «Organízala mejor, que se vea más organizada».
- Se le mostraron dos maquetas: A, pantalla; B, ticket. Eligió **A y B**.

## Fuente de verdad
- API móvil `Arqueo?listar=true`: código, fecha, tienda y total.
- `Arqueo?codarqueo=`: todos los campos del ticket, la cajera (`codempleado`) y el conteo de billetes (`detallearqueo2`). Ver MEMORIA.
- Solo lectura.

## Cambios
- **Edge nueva `infoplus-arqueo` (v1, desplegada):**
  - `accion: 'lista'`: arqueos de los últimos 14 días, con tienda, fecha y total.
  - `accion: 'ver'`: un arqueo con todas sus cifras, la cajera, los billetes y estos cálculos: para depositar = total − promoción; ¿los billetes cuadran con el efectivo?; diferencia del cuadre (contado + cobros − devoluciones frente al total).
  - Permiso: administrador, `ventas_cierre_caja` o `ventas_facturar`. Solo GET a Info Plus.
- **`taller-arqueo.js`** (`?v=20261201-arq1` en `taller.html`):
  - botón **«Arqueo»** en Mi Trabajo;
  - ventana con la lista por tienda (Todas, Santiago, Navarrete, Moca) y el detalle:
    - 4 cifras grandes, con «Para depositar» resaltado;
    - Cómo se cobró, con barra;
    - Transferencias por banco (vacía por ahora, con nota);
    - Ventas del día;
    - De dónde sale el dinero, con la píldora «Cuadra» o «Diferencia»;
    - Conteo de billetes, con «Igual al efectivo».
  - **«Imprimir»** saca el ticket ordenado de 80 mm en 5 bloques, con firma de la cajera. Usa QZ Tray si está; si no, una ventana.
  - En la PC son dos columnas; en el celular, lista y luego detalle, con botón para volver.

## Pruebas (Playwright, con los números reales del AR1981 puestos a mano en la página de prueba)
- A 1440 y 390 px: ningún botón mide menos de 44 px y no hay desplazamiento de lado.
- El ticket se generó y se capturó.
- Capturas: `img/2026-11-30-arqueo-pc.png`, `img/2026-11-30-arqueo-390.png` y `img/2026-11-30-arqueo-ticket.png`.
- **No probado** con sesión real (la Edge se llama con el usuario que entra).

## Sin verificar
- «Promoción/Fid» = equipo recibido (forma 7).
- `dsv` y `permuta` (20,000 en el AR1981).
- Preguntar a Dagoberto.

## Estado
Rama `claude/facturar-pc` (PR #403), junto con la versión de PC de «Facturar» y las transferencias. Sin publicar.
