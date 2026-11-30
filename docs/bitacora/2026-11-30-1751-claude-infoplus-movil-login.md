# Claude: la API móvil de Info Plus ya entra (30-nov-2026)

## Qué se hizo
- El dueño guardó en Supabase (Secrets) `INFOPLUS_MOVIL_USUARIO` y `INFOPLUS_MOVIL_CLAVE`.
  - Para la prueba usó **su propio usuario**. Más adelante hay que cambiarlo por un usuario del sistema que no sea administrador.
  - Se cambia reemplazando los dos secretos con el mismo nombre.
- Prueba con `infoplus-sondeo-temporal` (v6 a v10). Se hizo **solo login y lecturas GET**. No se usaron las rutas `Correr?sql` ni `Reporte?sql`. **No se creó nada.**
- La función volvió a quedar desactivada (v11, 410) y se borraron sus respuestas de `net._http_response`.

## Resultado
- `POST api/Login` con `{Username: <antes de la @>, Password, Domain: <después de la @>}` responde 200 «ok».
  - `Data` es una lista con un objeto `{jwt}` (token de unos 1,075 caracteres).
  - Las lecturas usan la cabecera `Authorization: Bearer <jwt>`.
- `GET Login?permisos=true`: el usuario tiene Factura, FacturaPV, CobrarFactura, Prefactura, **CambiarEmpleado**, CambiarPrecios, NoRevisarPrecioMinimo, ModificarFactura, CierreFactura, entre otros.
- `GET Localidad?esmantenimiento=true`: 6 localidades. 1 Oficina Santiago, 3 Garantía, 4 Moca, 5 Almacén 2.º nivel, 6 Taller Bayol, 7 Navarrete.
- `GET Empleado?inactivo=false`: 37 empleados con `codempleado`.
- `GET TablaNCF`:
  - B02 Consumidor Final, Santiago (va en 121,698 de 700,000; vence el 31-dic-2026);
  - B01 Crédito Fiscal (16 de 27);
  - B04 Nota Crédito;
  - R02;
  - B11;
  - DV Navarrete, vencido el 25-sep-2026.
  - **No hay series E (e-CF) en Info Plus.**
- `GET PreFactura?ultimoCreado=true`: 10 prefacturas con `codempleado`, `detallesPreFactura` y `seriales`.
- `GET Moneda`: error de Info Plus («Column 'Código'…»). `GET Factura?ultimoCreado=true`: 0 filas.

## Para «Facturar desde la prefactura»
- `FacturaModel` (ayuda oficial) trae `codempleado` y `codempleado2`. Se copia el del empleado que hizo la prefactura, para que la comisión sea suya y no de la cajera.
  - También trae `codprefactura`, `seriales`, `formasPago`, `ncf` y `credito`.
- **Nada se ha escrito.** La primera factura de prueba gasta un NCF B02 real: **necesita el OK expreso del dueño.**
