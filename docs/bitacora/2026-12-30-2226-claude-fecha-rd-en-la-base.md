# La fecha automática de la base y el rango del arqueo usan la hora de RD

- Dueño: «Si» a cambiar la fecha automática de la base y el rango de fechas de la función del arqueo. **Ya está en vivo.**
- Base: migración `20261230222000_fecha_rd_por_defecto.sql`, 10 tablas. Comprobado en el catálogo: ninguna quedó con `CURRENT_DATE`. No cambió registros guardados.
- `infoplus-arqueo` versión 13: solo cambian dos líneas (`desde` y `p_hasta`), comparada con la 12. Sin permiso responde 403, igual que antes. Sigue siendo solo lectura de Info Plus.
- El archivo `_shared/arqueo-armar.ts` en vivo de esa función es una versión corta a propósito; se respetó.
- Sin probar: la lista de arqueos con una cuenta real.
- No se tocaron funciones de estadísticas con `current_date`: de noche su rango se corre un día.
- El código está en la rama `claude/fecha-base`; falta unirlo a `main` (no cambia nada en vivo).
