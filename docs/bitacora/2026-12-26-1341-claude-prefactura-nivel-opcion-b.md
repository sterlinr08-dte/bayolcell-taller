# Prefactura: el nivel del cliente se lee siempre (opción B, `nivel4`), SIN PUBLICAR

- **Dueño, 26-dic-2026:** «La B es mejor pero prepara una técnica para que sí se tenga que leer el nivel del precio del cliente». Reemplaza la opción A de la entrada «prefactura-nivel-confirmar» de hoy.
- **Función `infoplus-clientes` (SIN SUBIR):** 2 intentos, cada uno con entrada nueva a Info Plus, menos de 10 segundos en total (`_shared/reintentar.ts`, solo para lecturas). Distingue «no contestó» de «la ficha no trae nivel»; en este último caso no insiste y pide avisar al administrador. También ayuda a Factura al escoger el cliente. Las funciones de factura no cambian.
- **Pantalla:**
  - si aun así no se lee, lo intenta sola a los 5, 10 y 20 segundos, y después cada 30, con la pantalla a la vista;
  - al tocar Guardar lo vuelve a leer; sin leerlo no guarda ni imprime;
  - si el precio cambió durante esa espera, no guarda: pide revisar el total;
  - el empleado solo ve «Reintentar», y el nivel de arriba queda trancado mientras se lee o si falló;
  - escogerlo a mano, solo un administrador.
- **No se guarda copia del nivel:** un nivel viejo daría un precio equivocado. Si Info Plus está caído, tampoco se puede crear la prefactura.
- **Queda igual:** una vez leído, el empleado puede cambiar el nivel arriba, como hoy. Falta que el dueño diga si también se cierra.
- **Pruebas simuladas:** `nivel-del-cliente` a 390 y 1280, `reintentar` (5), `facturar-servidor`, `factura-tres-fallas` y 7 de Prefactura, todas pasan. Sin probar en Safari, con sesión real ni con una falla real de Info Plus.
- **Sin comprobar:** solo se han leído 10 clientes reales; no se sabe si alguno viene sin nivel. `_shared/cliente-nivel.ts` solo cambia el texto de un error; las funciones de factura no hay que subirlas por esto.
- **Al publicar, en orden:** función `infoplus-clientes`; después la pantalla.
