# Dagoberto: método nuevo POST /api/serie (cambiar el artículo de las series)

## Qué mandó (dueño, 08-dic-2026)
Dagoberto (Info Plus) agregó, **para lo pendiente de crear facturas desde el sistema**, un método nuevo:

`POST /api/serie?basedatos=bayol&clave=…` (misma API de cliente; la clave es el secreto `INFOPLUS_CLAVE`, nunca en el repo)

```
ListaSeriesModel { seriales: List<SerieAjusteModel> }
SerieAjusteModel { numero: string, codarticulo: int }
```
Sirve para **cambiar el artículo al que pertenece un IMEI/serie**.

## Estado
- Nada construido ni probado. Dueño: no construir todavía; es parte del pendiente de facturación (ver MEMORIA «Facturar desde el sistema»).
- No se sabe: si el IMEI debe estar fuera de inventario para cambiarlo, ni qué responde en éxito/fallo. Preguntar antes de usarlo.
- Relacionado (sin decidir): el IMEI 354692270779412 quedó fuera del inventario el 08-dic al intentar pasarlo de 2199 a 2610 con «Corregir IMEI»; Info Plus rechaza la entrada porque el IMEI sigue atado al 2199. Este método probablemente lo resolvería. PR #447 (esperar antes de la entrada) **no se publica**: esperar no lo arregló.
