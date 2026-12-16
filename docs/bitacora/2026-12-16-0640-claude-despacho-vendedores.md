# 2026-12-16 — Despacho: sin «Pasar a Muse»; solo vendedores y mensaje abierto (SIN publicar)

Corrige `2026-12-15-1915-claude-despacho-muse.md`. Lo que dijo el dueño:
- «Muse no tiene WhatsApp»;
- el reporte va «a los vendedores»;
- «yo le informo a Muse para que entre y lo envíe».

## Cambio (`taller-app.js` → `taller-app.min.js?v=20261216-dv1`)
- Se quitó la sección y el botón «Pasar a Muse», y el número de Muse (`muse_tel`).
- «Reporte para los vendedores»: solo empleados activos con `tipo_empleado='servicio'` y teléfono, más los contactos agregados a mano. Hoy son 3 con teléfono; 2 vendedores no tienen número.
- El mensaje para los vendedores sale abierto, para que Muse (o quien sea) lo lea y lo copie sin buscarlo.
- El número del dueño se guarda en `config_taller.reporte_admin_tel` y sirve en todas las computadoras. Si no se puede guardar ahí, queda en la computadora como antes.
- Flujo: el dueño le avisa a Muse → Muse entra al taller → Historial de despachos → botón del reporte del despacho → envía el mensaje a cada vendedor por su WhatsApp.

## Base de datos
- Migración `20261216090000_config_taller_tel_reporte_admin.sql`: 1 columna de texto vacía. **No aplicada**: espera el «Publícalo».

## Pruebas
- `scripts/pruebas/despacho-vendedores.cjs`: 20 OK a 1280 y 390 px. Cubre:
  - no queda botón de Muse;
  - salen solo los vendedores activos (no el técnico ni la inactiva);
  - mensaje abierto y sin costos;
  - botones de 44 px;
  - número del dueño en `config_taller`, visible en otra computadora;
  - «Enviar» abre wa.me.
