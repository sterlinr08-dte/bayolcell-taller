# Gastos por confirmar: base aplicada (pantalla sin publicar)

- OK del dueño: «Si», a la pregunta de hacer los tres cambios en la base del taller: estado «descartado», referencia sin repetir y la entrada para anotar gastos por confirmar (01-ene-2027).
- Aplicado en 4 migraciones: `conta_movimientos_descartado_y_referencia_unica`, `muse_renglones_y_ver_gastos`, `muse_anotar_gasto`, `muse_gastos_sin_acceso_publico`. En el repo es un solo archivo: `20270101160000_gastos_anotar_asistente.sql`.
- Comprobado: las 4 funciones son idénticas a las del repo; `anon` y `authenticated` no pueden usarlas; rechaza nómina, tienda y renglón que no existen. `conta_movimientos` sigue en 0 filas: no se anotó ningún gasto de prueba.
- Falta: publicar la pantalla (su OK) y saber si el asistente puede usar la función.
