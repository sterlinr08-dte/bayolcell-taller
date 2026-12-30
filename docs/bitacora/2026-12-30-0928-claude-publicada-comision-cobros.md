# Publicada: «Comisión de vendedoras», cada cobro cuenta una sola vez

- **Autorización del dueño (30-dic-2026):** «Publícala», en su otro chat, a la pregunta de publicar la corrección y leer los cobros del 1 al 15.
- Función `infoplus-ingresos` versión 7 (con `_shared/cobros-reparto.ts`) y `bc-ventas-vendedor.js` vv10. PR #490, commit `80f3bad`; las tres revisiones pasaron.
- **Comprobado:** bayolcell.com igual a `main`; la función responde y sin sesión da 401. No se abrió el reporte con una cuenta real.
- **No hecho:** la lectura de los cobros del 1 al 15-dic. El control de permisos frenó volver a encender el lector temporal `arqueo-comparar-temporal`, que sigue apagado (410). Los números corregidos salen en Ventas por vendedora eligiendo esas fechas.
- Sin tocar: facturas `CN` de Navarrete, el % y los pagos.
