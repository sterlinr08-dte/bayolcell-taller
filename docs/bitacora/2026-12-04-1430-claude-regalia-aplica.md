# Regalía pascual: quién aplica y procesar en lote (04-dic-2026)

**Pedido del dueño:** «En RRHH vamos a habilitar una opción para la regalía pascual: cuáles aplican o no, para que cuando se vaya a procesar solo suban los que sí».

**Decisiones del dueño:**
- La marca se **guarda por empleado**.
- Al procesar: **archivo para el BHD**, **registrar el pago** y **hoja para imprimir**.

**Base de datos:**
- Migración `20261204190000_nomina_aplica_regalia.sql`, **YA APLICADA**. Solo agrega la columna `nomina_empleados.aplica_regalia boolean not null default true`, así que todos quedaron en «Sí».
- Vuelta atrás en `supabase/vuelta-atras/`.

**Cambio (rama `claude/regalia-aplica`, SIN PUBLICAR)**, en `taller-app.js`, RRHH → Acumulados.

Columna **«Aplica regalía»**:
- casilla de 44 px que guarda al momento;
- si dice «No», el pendiente sale tachado y no suma.

Botón **«Procesar regalía»**:
- Entran solo los empleados **activos** con «Sí» y con pendiente. El pendiente es el acumulado menos lo pagado en el año, en `rrhh_beneficios_pagos`.
- Se puede desmarcar a alguien o corregir el monto (campos de 48 px).
- Hay fecha de pago.
- **Archivo BHD**: mismo formato que la quincena, concepto `PAGO REGALIA`. Los que no tienen cuenta BHD quedan fuera y se avisa.
- **Hoja para imprimir**: con cédula, cuenta, monto y firma.
- **Registrar pago** (54 px):
  - pide confirmación y tiene candado contra doble toque;
  - antes de escribir **vuelve a leer lo pagado en la base** y se salta al que ya tiene la regalía pagada, para que no se pague dos veces;
  - inserta en `rrhh_beneficios_pagos` con la nota «Regalía procesada en lote».

Versión `?v=20261204-reg1`.

**Pruebas:** `scripts/pruebas/regalia-aplica.cjs` → **24 PASS** a 390 y 1280 px.

Captura: `img/regalia-procesar.png`.

**No verificado:** subir el archivo real al BHD. El formato es el mismo que ya usan para la quincena.
