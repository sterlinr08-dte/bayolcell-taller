# 17-dic-2026 17:20 RD — ¿Da Info Plus el IMEI de cada celular vendido? (solo lectura)

## Pedido
Para el reporte semanal por proveedor, la otra sesión preparó el encargo y el dueño dijo «Mándaselo». Hay que revisar, solo leyendo, si la API de Info Plus da el IMEI o el serial de cada celular en la factura de venta y, si lo da, proponer cómo guardarlo para cruzarlo con `infoplus_seriales` (compra → proveedor).

## Respuesta: no, ninguna ruta lo da
- **Ayuda pública** (`apicliente.infoplusplatinum.com/Help`, sin clave): 67 rutas. Se leyeron las 61 de lectura.
  - Solo `GET api/ListaArticulos?tipo=listaserie` (modelo `ListaSerieModel`: descripción, serie, localidad) tiene series.
  - Esa lista es de lo que está en **existencia**, no de lo vendido.
  - Su localidad es la de entrada: no sigue los traslados (probado el 22-oct).
- **`api/factura`** (lo que llena `infoplus_ventas`), **`api/notacredito`** y **`api/TransaccionInventario`**: sin IMEI. Ya se había comprobado en vivo el 22-oct y el 25-nov (bitácoras `2026-10-22-1130` y `2026-11-25-2005`); hoy lo confirma su modelo en la ayuda.
- **Prefacturas del taller** (`recepcion_prefacturas`): 123 desde julio y solo 12 líneas con IMEI. Casi todas las ventas de las tiendas se hacen directo en Info Plus, así que esta fuente no alcanza.

## Medida (última semana, `infoplus_ventas` categoría MOBILES, sin devoluciones)
- 43 celulares vendidos.
- 38 son de modelos comprados a 2 o más proveedores, según `infoplus_seriales`.
- **41 de 43** fueron la única unidad de su modelo vendida ese día, sumando todas las tiendas.

## Propuesta (no hecha; espera decisión del dueño)
1. **Pedírselo a Dagoberto (Info Plus):** que `api/factura` traiga la serie de cada línea, o una ruta «ventas por serie». Es lo exacto, pero depende de él.
2. **Deducirlo nosotros mientras tanto** (solo lectura en Info Plus):
   - Una vez al día se guarda la lista de series en existencia (`listaserie` de todos los almacenes) en una tabla nueva, `infoplus_series_existencia (fecha, imei, codproducto)`.
   - Si un IMEI de un modelo desaparece de un día al otro, y ese día se vendió **una sola** unidad de ese modelo, se une esa venta con ese IMEI. La salida por factura se confirma con `TransaccionInventario` para no confundirla con un ajuste.
   - Se guarda en una tabla nueva `infoplus_ventas_imei (factura_id, producto_id, imei, metodo='deducida', certeza)`.
   - El proveedor sale de `infoplus_seriales` (imei → codproveedor).
   - Cubriría unas 41 de cada 43 ventas. Las demás quedarían como «sin asignar» o con los proveedores posibles.
   - Toca la base (2 tablas nuevas y una tarea diaria): solo con el OK del dueño, y no se publica sin su «Publícalo».
