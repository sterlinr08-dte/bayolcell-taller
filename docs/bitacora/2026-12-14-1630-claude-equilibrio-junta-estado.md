# 14-dic-2026 · Juntar el estado «por confirmar» con la rama del equilibrio y «Registrar gasto»

**Pedido del dueño:** el punto de equilibrio lee `conta_movimientos` (opción 1), «Prepararlo», y «Sí, agrégalo» al estado
por confirmar / confirmado, quién lo anotó y la foto: el equilibrio suma solo lo confirmado. En la rama
`claude/equilibrio-movimientos` ya estaban la primera versión (pe36) y «Registrar gasto» con renglón obligatorio (opción A).
Esta pieza junta las dos. Sin publicar.

- **Base:** la columna `estado` (por defecto `por_confirmar`), `anotado_por` y `comprobante` ya están en la base
  (migración `20261214161157_conta_movimientos_estado_confirmacion.sql`, aplicada el 14-dic; vuelta atrás en `supabase/vuelta-atras/`).
- **Equilibrio (pe37):** suma solo `estado = 'confirmado'`; lo por confirmar, sin estado o con estado desconocido se ve aparte
  por tienda («Por confirmar · N pagos», con quién lo anotó) y no suma. Excel lo dice antes de cada total.
- **«Registrar gasto»:** guarda `estado: 'confirmado'` y `anotado_por` (nombre de quien está en sesión). Sin esto, con la base
  como está, cada gasto anotado a mano quedaría «por confirmar» y no sumaría, porque todavía no hay pantalla para confirmar.
- **Pruebas:** `equilibrio-movimientos.cjs` 44 de 44 en Node. `gasto-renglon.cjs` tiene una comprobación nueva (estado y quién
  lo anotó); no se corrió aquí porque no hay navegador instalado.
- **Falta antes de publicar:** regenerar `taller-app.min.js` con `scripts/minificar.sh` y subir su `?v=`; correr
  `gasto-renglon.cjs` con navegador; probar contra el servidor real que la consulta con `estado,anotado_por` responde.
- **Límites que siguen:** Reporte 606 y Estados no filtran por estado (sin cambio, nadie lo pidió); no hay pantalla para
  confirmar ni para subir la foto; Muse no tiene usuario ni permiso de solo anotar.
