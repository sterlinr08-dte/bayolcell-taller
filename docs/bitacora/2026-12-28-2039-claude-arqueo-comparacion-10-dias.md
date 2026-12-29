# Arqueo desde el taller: comparación de 10 días (solo lectura)

**OK del dueño:** «Sí, créala y compara los 10 días».

- **Leído:** 572 facturas, los ingresos y 25 arqueos del 18 al 28-dic, tres tiendas. Sin errores. Una tanda de 145 facturas tarda unos 3 s.
- **Resultado:** 22 de 25 arqueos iguales en contado, crédito, transferencias, promoción, devoluciones, ingresos y efectivo. Los otros 3 difieren solo por cambios hechos **después** del arqueo:
  - AN116 (21-dic, Navarrete): CO00101495, CO00101531 y CO00101574 llevan números de días posteriores, con fecha del 21.
  - AR1997 (18-dic, Santiago): CO00101443, igual; y una línea quitada de CR00017708.
  - AR1998 (19-dic, Santiago): línea quitada de CR00017712 (crédito; no toca el efectivo).

**Cómo se calcula**
- Contado = facturas `CO`; crédito = `CR` (`credito`). Formas de pago: 1 efectivo, 6 transferencia, 7 equipo (promoción), 11 nota de crédito (permuta/devolución).
- `venta` = efectivo de las facturas. **Los ingresos en efectivo no van en `venta`**, pero sí en los billetes (visto en Moca: MA1290 y MA1292).
- `transferencia` = la de facturas + la de ingresos.
- El ingreso no trae la tienda: se saca de quien cobró. En estos días coincidió siempre.

**Sin comprobar:** tarjeta, cheque y desembolso; no hubo ninguno.
**Limpieza:** función `arqueo-comparar-temporal` apagada (410). Los datos, sin nombres de clientes, quedan en el esquema privado `tmp_arqueo` para probar el cálculo; borrarlo al terminar.
**Corrección:** la entrada de las respuestas de Dagoberto dice que la diferencia de ventas era la permuta; es la devolución que la copia guarda como renglón «CN» en positivo.
**Siguiente:** maqueta para el dueño.
