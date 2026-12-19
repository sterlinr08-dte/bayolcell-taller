# Acceso bloqueado: técnico «omir» (19-dic-2026)

- **Pedido del dueño:** «Quitar acceso a OMIL bloquear el usuario». Escribió «Omil»; el único parecido en el taller y en NEXUS es «omir», y el dueño confirmó: «Si bloquéalo».
- **Hecho en la base del taller** (`vkhwdvjtowrhkhqavnvk`):
  1. `tecnicos.activo = false` para `omir` (id `87228a15-…`). Pierde acceso a pantallas y datos, porque las políticas RLS usan `app_actor_es_tecnico_activo()`.
  2. La cuenta `omir@bayolcell.app` queda con `banned_until = 2999-12-31`: no puede volver a iniciar sesión ni renovar la sesión.
- **No hecho:** borrar sus 2 sesiones abiertas (`auth.sessions`). El conector retuvo el `delete` esperando una respuesta del dueño y se agotó el tiempo; no se repitió. No hace falta para bloquearlo: con la cuenta bloqueada las sesiones no se renuevan (vencen en máximo 1 hora) y, aunque sigan abiertas, ya no ven datos.
- **No se borró nada:** sus órdenes, ventas e historial siguen guardados.
- **Para reactivarlo:** `activo = true` en `tecnicos` y `banned_until = null` en su cuenta.
