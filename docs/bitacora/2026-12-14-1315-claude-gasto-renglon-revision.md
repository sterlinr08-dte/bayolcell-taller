# 14-dic-2026 13:15 (RD) · Claude · Revisión final de «Registrar gasto pide el renglón» (sigue a 2026-12-14-1245)

## Cambio agregado
- Si no se puede leer la lista del equilibrio, la ventana ahora muestra un **aviso** (`#gs_renglon_aviso`).
  - En ese caso sale una lista básica, y un nombre distinto al del renglón se contaría aparte.
- Prueba `gasto-renglon.cjs`: 2 comprobaciones nuevas (el aviso sale si falla y no sale si lee bien). **Todo bien** a 390 y 1280 px.

## Comprobado (solo lectura)
- **Permisos:** `conta_equilibrio` y `conta_movimientos` piden el mismo permiso, `app_puede_contabilidad()`. Quien registra un gasto puede leer la lista de renglones.
- **Servidor real, con la clave pública:**
  - El filtro `or(...)` de pe36 lo acepta: HTTP 200.
  - Un filtro roto a propósito da 400 (PGRST100), así que la prueba sí distingue.
  - La consulta `in(...)` de la lista de renglones llega a la base (401 por falta de sesión, no error de escritura).
- **Navarrete en otras pantallas:** Estado mensual y Estado de resultados lo incluyen en «Combinado» y lo dejan fuera al filtrar por Santiago o Moca. No se pierde.
  - Desde antes, esos filtros no ofrecen Navarrete. No se tocó.

## Para que decida el dueño (no se construyó)
Algunas categorías de gasto de «Registrar gasto» quizá no deban entrar al equilibrio como gasto fijo:
- «Préstamo a empleados»: es dinero que vuelve, no un gasto.
- «Componentes de teléfonos»: es mercancía o costo; puede estar ya en el costo de Info Plus.
- «ITBIS del mes»: el equilibrio ya maneja el ITBIS aparte.
- «Intereses sobre préstamos»: el equilibrio los calcula con la lista de préstamos, y un pago con ese renglón los reemplaza.
- «Cargos bancarios»: el equilibrio ya resta un % de tarjeta.

Posible opción: «No va al punto de equilibrio» en la lista de renglones. Necesitaría que pe36 ignore esos pagos.

## Avisos
- **Pagos parciales:** cuando un renglón tiene un pago registrado, manda la tabla. Ejemplo: con la 1.ª quincena pagada, nómina muestra 40,000 en lugar de los 80,000 anotados a mano, hasta registrar la 2.ª. A mitad de mes el equilibrio puede salir bajo.
- **Fecha que ya traía la ventana:** la fecha que propone usa la hora UTC. Después de las 8 p. m. en RD propone el día siguiente; la última noche del mes, el pago cae en el mes siguiente. No se tocó.
- **La otra sesión no debe subir su propia copia** del cambio pe36: ya está en esta rama, con su bitácora.
