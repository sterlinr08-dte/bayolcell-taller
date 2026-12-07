# Acceso de Alejandro (empleado) — clave temporal

## Pedido del dueño (07-dic-2026)
Foto de la pantalla de entrada: «Usuario o contraseña incorrectos». «Es empleado mío, no puede acceder.»

## Diagnóstico
- Cuenta `alejandro@bayolcell.app` existe, activa, sin bloqueo; técnico «alejandro espaillat» activo; enlace `auth_actor_bindings` correcto.
- Último ingreso bueno: 04-dic. La cuenta se modificó el 05-dic a las 3:23 p. m. (RD), solo esa cuenta: probable cambio de clave desde su propia sesión (no comprobado).
- Registros de Supabase: varios intentos el 07-dic (9:14–9:23 a. m. RD) con `invalid_credentials`. Causa: contraseña distinta a la guardada.
- Entró desde la dirección vieja `sterlinr08-dte.github.io/bayolcell-taller/` (funciona igual).

## Cambio (con OK del dueño, opción B)
1. `tecnicos.debe_cambiar_clave = true` (Alejandro).
2. Clave temporal aleatoria en `auth.users` con el mismo cifrado de `app_cambiar_mi_clave` (bf). Verificada. La clave NO se anota aquí; se le dio al dueño por el chat.
- Al entrar, la ventana «Cambiar contraseña» es obligatoria (no se puede cerrar) y la nueva clave debe tener 6+ caracteres y un número.
- Las sesiones abiertas que tuviera no se cerraron.

## Riesgo
- La foto mostraba la clave que él escribió: no debe volver a usarla.
