# Muse necesita leer arqueos y prefacturas (propuesta, sin cambios)

**Pedido:** el dueño pidió el JWT y después la clave secreta para Muse. No se entregó ninguna. Muse explicó qué necesita: solo leer arqueos, prefacturas, si una prefactura ya se facturó, y empleados.

- Muse ya lee tablas del taller con su conector de Supabase. El taller ya lee InfoPlus desde el servidor con sus propios secretos (`infoplus-arqueo`, `infoplus-empleados`). `caja_cuadres` solo guarda los cierres hechos en el taller, no todos los arqueos.
- **Propuesta A (recomendada):** una función de servidor, solo de lectura en InfoPlus, copia esos datos a tablas del taller cada cierto tiempo. Muse lee las tablas. Nadie recibe claves.
- **B:** usuario propio para Muse. Hoy no puede iniciar sesión por POST sin exponer la clave.
- **Límite:** las facturas de InfoPlus no traen el número de prefactura (revisión del 30-nov); el vínculo seguro solo existe para las cobradas desde el taller (`caja_facturas`).
- Conviene que el conector de Muse quede en solo lectura.

**Pendiente:** OK del dueño para crear tablas, función y horario.
