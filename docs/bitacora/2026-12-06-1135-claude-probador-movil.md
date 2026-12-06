# Probador de teléfonos propio (06-dic-2026)

**Dueño:**
- Mandó el repo `pierridotite/mobile-agent-testers` y decidió «Omítelo».
- Luego: «O haz una copia y hazlo tú».

**Qué se hizo**
- Script `scripts/pruebas/probador-movil.cjs`, sin costo y con los navegadores de esta máquina.
- Recorre **todas** las pantallas del taller como administrador, con datos de prueba (`supabase-stub.js`, nunca la base real).
- Equipos: iPhone SE, iPhone 15 Pro Max, Android (Pixel 7) y PC 1280 × 900.
- En cada pantalla revisa:
  - que nada se salga del ancho;
  - toques de menos de 44 px;
  - letra de controles de menos de 13 px;
  - campos de menos de 16 px (zoom en iPhone);
  - errores de JavaScript.
- Saca una foto por pantalla y equipo, y un informe en Markdown y JSON.
- Aquí no hay WebKit (Safari), así que el iPhone se simula con Chrome (mismo tamaño, toque y escala). En GitHub, donde sí está WebKit, usa Safari solo.

**Resultado (32 pantallas × 4 equipos = 128 revisiones):** `2026-12-06-1130-informe-probador-movil.md`
- 0 pantallas se salen del ancho, salvo `v-crmLinea` en el iPhone grande, que es un caso a revisar.
- 0 toques de menos de 44 px.
- 0 campos que hagan zoom.
- 0 errores de JavaScript.
- **El único problema que se repite: botones con letra de 12 px** (la regla pide 13), puestos a mano (`style="font-size:12px"`) en `taller-app.js`. Pantallas: Mi trabajo, Atención, Estadísticas, Reportes, Mis reacondicionados (botones de período «Hoy, 15 días, 1 mes…»), Dashboard (filtros de órdenes), Contabilidad (pestañas), Reacondicionados (pestañas y botones), Inventario, Órdenes y Tickets.

**Límite:** con datos de prueba, varias pantallas muestran pocos elementos. Lo que no se pinta no se revisa.
