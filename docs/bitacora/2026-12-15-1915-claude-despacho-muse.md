# 2026-12-15 — Despacho: «Pasar a Muse» + números guardados en el sistema (SIN publicar)

Pedido del dueño, sobre la ventana de reportes del despacho («Taller → Oficina Santiago»):
- «del número de administración yo pueda enviar ese informe»;
- tras ver los costos de Meta: «Y si ponemos a Muse para que se encargue de enviar?»;
- al proponerle el cambio: «Si me enseña primero».

## Cambio (`taller-app.js` → `taller-app.min.js?v=20261215-mu1`)
- Sección nueva «Que lo envíe Muse», con «Cambiar número» y «Pasar a Muse». Abre WhatsApp a Muse (wa.me, gratis) con un solo mensaje que trae:
  1. el reporte del equipo (sin costos) y a quién va;
  2. si el usuario es admin y hay número del dueño, el reporte administrativo (con costos y lote).
- El número del dueño y el de Muse se guardan en `config_taller` (`reporte_admin_tel`, `muse_tel`), así sirven en todas las computadoras. Si la columna no existe o falla, se guardan en esa computadora como antes, con un aviso.
- Los botones «Enviar» de cada persona siguen igual.

## Base de datos
- Migración `20261215170000_config_taller_tels_reporte.sql`: 2 columnas de texto vacías. **No aplicada**: espera el «Publícalo».

## Pruebas
- `scripts/pruebas/despacho-muse.cjs`: 22 OK a 1280 y 390 px. Cubre botones de 44 px, guardado en `config_taller`, texto a Muse, que sin número del dueño no va lo de costos, y que en otra computadora (sin memoria local) se ven los dos números.
- Capturas de la ventana en el chat.

## Falta
- Número de Muse y del dueño: los pone el dueño con «Cambiar número».
