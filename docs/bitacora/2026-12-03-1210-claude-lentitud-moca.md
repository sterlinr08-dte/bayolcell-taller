# Lentitud del taller en la sucursal de Moca — revisión (03-dic-2026)

**Pedido del dueño:** «El sistema en la sucursal de moca está corriendo muy lento» → aclaró: el **taller**.

**Revisión (solo lectura, nada cambiado):**
- bayolcell.com/taller.html abre en 0.5–0.7 s; `taller-app.min.js` (2 MB) baja en 0.2–0.5 s desde aquí.
- Supabase `vkhwdvjtowrhkhqavnvk`: estado ACTIVE_HEALTHY; asesor de rendimiento solo con avisos INFO/WARN (llaves foráneas sin índice, índices sin uso, políticas duplicadas). Ninguna consulta colgada (la única «activa» larga es la réplica de Realtime, normal).
- Registros de hoy (desde 10:00 UTC), conexiones desde RD:
  | Lugar | Pedidos | Tiempo medio en el servidor | Máximo | Errores 5xx |
  |---|---:|---:|---:|---:|
  | Moca (1 IP, proveedor «Private Customer») | 1,667 | 117 ms | 922 ms | 0 |
  | Santiago (3 IP, Claro) | 988–1,473 c/u | 51–56 ms | 263–522 ms | 0 |
- En Moca, todo responde en el servidor en 0.1–0.4 s (lo más lento: `web_visitas_resumen` 389 ms de media). `crm_no_leidos_count` se pide ~cada 30 s (794 veces), liviano.

**Conclusión:** el servidor contesta rápido a Moca. La lentitud casi seguro está en la conexión o la PC de Moca (el tiempo de red no aparece en estos registros). **No verificado** en el sitio.

**Siguiente paso:** el dueño hace en Moca la prueba de fast.com, prueba en un celular con el mismo Wi-Fi y reinicia router/PC; si sigue, manda la hora exacta y captura.
