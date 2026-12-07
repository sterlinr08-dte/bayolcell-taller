# Error de Info Plus web en el iPhone: «Validation of viewstate MAC failed»

## Qué mandó el dueño (06-dic-2026, 10:07)
Capturas de infoplusweb.infoplusplatinum.com, página de prefacturas `/Procesos/Clientes/ProcCli_PreFact.aspx`, desde Safari del iPhone: «Server Error in '/' Application. Validation of viewstate MAC failed».

## Lectura
- Es un error **del servidor de Info Plus**, no de nuestro sistema.
- La página guarda su estado en un campo oculto firmado. Al volver a enviarla, el servidor no reconoció la firma. Causas típicas:
  1. la página estuvo abierta mucho rato y el servidor se reinició o cambió su clave;
  2. Safari recargó una copia vieja (atrás/adelante, pestaña dormida);
  3. Info Plus corre en varios servidores sin la misma `machineKey` (el propio mensaje lo sugiere; la IP 172.17.1.1 es de una red interna, típico de un balanceador o contenedor).
- Info Plus web es ASP.NET WebForms 4.8 en IIS.
- **Riesgo de seguridad de ellos:** muestra el error completo (stack trace, rutas del servidor, parte del ViewState) a cualquiera. Deberían apagarlo (`customErrors`).
- No da datos nuevos para facturar desde nuestro sistema: solo confirma el nombre de la página de prefacturas.

## Qué hacer
- En el momento: cerrar la pestaña, entrar de nuevo a Info Plus y rehacer la prefactura (no usar «atrás» ni recargar la página de error).
- Si pasa seguido: decirle a Dagoberto que fije la misma `machineKey` en todos sus servidores y que oculte los errores detallados.

Sin cambios de código.
