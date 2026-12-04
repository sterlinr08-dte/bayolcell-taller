# Hoja para contar con IMEI y acceso de empleadas (04-dic-2026)

**Pedido del dueño:** pasar al taller lo del programa de Windows que se hizo en la PC de Moca (`C:\soporte-moca`, Taller.exe, C#).
- Módulos elegidos: hoja de conteo, etiqueta de precio y etiqueta de almacén (repuestos de Info Plus).
- No se pasan: reparación, historial, «Mis equipos» a mano ni rifa.
- Primero el **módulo 1**.
- Decisiones del dueño:
  - hoja **«a ciegas + IMEI»**: no muestra la existencia del sistema;
  - **también la imprimen las empleadas**, solo la de su sucursal.

**Cambio (rama `claude/hoja-conteo-imei`, SIN PUBLICAR).** Todo en `taller-app.js`.

`_invImprimirHojaBlanco`, ahora asíncrona:
- los celulares salen **uno por línea con su IMEI**, tomados de `infoplus-imei-almacen` en modo `almacen_todo`;
- los IMEI que no tienen código seguro salen marcados;
- un celular sin IMEI en Info Plus lo dice;
- al final van renglones para «IMEI que encontró y no están en la lista», y las firmas;
- formato carta;
- la ventana se abre antes de esperar a Info Plus, para que el navegador no la bloquee;
- si Info Plus falla, la hoja sale igual, sin IMEI, y lo avisa;
- sigue sin mostrar existencias.

Permiso nuevo `inv_hoja_imprimir`, en el grupo «Impresión y Reportes»:
- con ese permiso, el menú «Inventario Físico» abre `_invVistaEmpleado`;
- esa vista usa solo el almacén de su sucursal (`_miAlmacenInfoplus`), con chips de categoría (44 px) y el botón «Imprimir hoja para contar» (54 px);
- no inicia conteos ni ajusta Info Plus.

Versión `?v=20261204-hoja1`.

**Pruebas:** `scripts/pruebas/hoja-conteo-imei.cjs` → **30 PASS** a 390 y 1280 px.

Capturas: `img/hoja-conteo-imei.png` y `img/hoja-conteo-empleada-movil.png`.

**Hallazgo (sin tocar):**
- La sesión de Moca del 03-dic creó en producción, sin bitácora:
  - la tabla `inventario_llaves`, con 1 llave activa: «PC Moca - programa de etiquetas»;
  - la Edge `inventario-almacen-pc` (`verify_jwt=false`, autentica con la llave de la PC).
- Es de solo lectura del almacén Moca: no da costos ni clientes. Se usó el 04-dic a las 13:55 UTC.
- Recomendación: apagarla (`activo=false`) cuando el taller reemplace el programa de la PC.

**Pendiente:**
- Publicar con el OK del dueño.
- Darle el permiso a cada empleada en Empleados → Permisos.
- Siguen los módulos 2 (etiqueta de precio desde Info Plus) y 3 (etiqueta de estante con ubicación).
