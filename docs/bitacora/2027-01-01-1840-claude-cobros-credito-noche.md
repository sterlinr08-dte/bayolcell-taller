# Cobros de crédito: copia cada madrugada (EN RAMA, nada aplicado)

- **Pedido del dueño (01-ene-2027):** «Sí, pásaselo», a la propuesta de que el taller guarde los cobros cada noche en la base, en una rama hasta su «Publícalo».
- **Hoy:** los cobros (`api/ingreso`) solo se leen en el momento con `infoplus-ingresos`, con un usuario de Contabilidad. No quedan guardados.
- **Qué se construyó** (rama `claude/cobros-credito-noche`):
  - `20270101190000_infoplus_cobros.sql`: tabla `infoplus_cobros` (sin nombre del cliente), registro de lecturas y `muse.ver_vendedoras(desde, hasta)`: contado − devoluciones de contado + cobros, a la vendedora que vendió.
  - Función `infoplus-cobros-sync`: solo lectura de Info Plus, con el token de las tareas de ventas.
  - `20270101190500_infoplus_cobros_noche.sql`: una lectura a las 2:57 a. m. de RD; relee 40 días.
- **Reglas:** un día sin leer sale «Faltan N días por leer», nunca RD$ 0. La copia no se toca si Info Plus viene vacío o con error, si falta más del 10 % de los cobros que ya estaban, o si un día con 3 o más queda en cero.
- **No cambia:** la pantalla «Ventas por vendedora» ni `infoplus-ingresos`.
- **Pruebas (datos inventados):** `cobros-copia.mjs` y `cobros-noche-sql.mjs`; esta compara contra la cuenta de la pantalla en 4 rangos.
- **Al publicar, en este orden:** 1) primera migración, 2) función con `verify_jwt = false`, 3) migración de la tarea, 4) avisar al dueño y hacer la primera lectura, 5) comparar el total con la pantalla en el mismo rango.
- **Sin comprobar:** nada se ha ejecutado contra Info Plus ni en la base real.

**Revisión independiente (dos lecturas, antes de publicar):** seguridad sin hallazgos; en las cuentas salieron 6 y se corrigieron con su prueba:
- freno más estricto; un recibo que cambia de fecha no queda dos veces; los cobros sin número cuentan en el freno;
- «Copia vieja» si la lectura de noche lleva días fallando, con la hora de lectura (`leido_en`);
- total de comisión y de recibos igual que la pantalla; lo quitado queda anotado en el registro.
- **Límite conocido:** un recibo que cambie a una fecha de hace más de 40 días sale de la copia y queda anotado como quitado, pero no entra en su fecha nueva hasta releer ese rango.
