# Corrección: modificar una factura arqueada en Info Plus

- **Dueño (23-dic-2026):** Info Plus avisa que ya está arqueada, pero si se modifica también cambia el arqueo cuando queda un sobrante o un faltante; si el monto se mantiene, el arqueo queda igual.
- Corrige la regla 4 de `REGLAMENTOS.md` → «Cómo factura Info Plus». Sin cambios de código: `taller-arqueo.js` ya avisa si Info Plus cambió algo después de cerrar el cuadre.
