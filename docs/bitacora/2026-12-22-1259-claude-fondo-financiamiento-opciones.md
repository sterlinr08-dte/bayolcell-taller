# Fondo de financiamiento: revisión y opciones (solo lectura)

**Encargo:** llegó de otro chat del dueño, enviado con su permiso, y está en su documento «Fondo de financiamiento de Bayol Cell». Primer paso: presentar 2 o 3 opciones y esperar su elección. No se programó ni se aplicó nada.

**Dicho por el dueño:** fondo solo para financiar, RD$200,000 de ejemplo; paga los equipos a Bayol Cell y las cuotas vuelven; sin disponible no se aprueba; 10 % mensual, 8 % o 7 % preferencial. Lo demás son recomendaciones sin confirmar.

**Encontrado en el código y la base**
- `aprobarSolicitud` y `registrarAbonoFin` escriben desde el navegador, en pasos separados. Existe la función `fin_aprobar_solicitud`, pero la pantalla no la usa. Un freno del fondo puesto solo en esa función no frenaría nada: la aprobación y el cobro tienen que pasar por la base.
- El motor actual da los casos de control: 5,320.00, 4,921.00 y 4,721.50.
- Los abonos se borran de verdad y `finAbonado` no descarta los anulados. La mora no tiene días de gracia.
- Dos planes activos: «Mixto 8 meses» y «PLAN FLEXIBLE ALTA GAMA» (15 % por quincena).
- Un financiamiento activo de RD$20,000 con 7 pagos, el último del 21-sep-2026. No archivarlo como prueba sin que el dueño lo confirme.

**Opciones presentadas:** A solo control; B fondo completo por etapas (recomendada); C todo de una vez.
**Estado:** esperando su elección. Rama prevista: `claude/fondo-financiamiento`.
