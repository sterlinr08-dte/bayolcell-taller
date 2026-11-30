# Claude: nómina de noviembre cargada en el punto de equilibrio (30-nov-2026)

## Pedido
El dueño dijo «Sí, cárgalas».
- Fuente: `NOMINA 2026 LORIBEL VENTURA.xlsx`, hojas NOVIEMBRE 15 y NOVIEMBRE 30.
- Muse traerá los demás gastos.

## Cálculo
- Sueldo bruto del mes menos los días descontados.
- No se usó la columna TOTAL: ARS, AFP y préstamos son descuentos al empleado, no ahorro del negocio.
- No se copiaron cédulas ni cuentas.

| Tienda | Nómina | TSS 16.29 % (estimado) | Regalía 8.33 % (estimado) |
|---|---:|---:|---:|
| Santiago (12 personas) | 234,151 | 38,143.20 | 19,504.78 |
| Moca (3) | 46,000 | 7,493.40 | 3,831.80 |
| Navarrete (3) | 46,295 | 7,541.46 | 3,856.37 |
| Comunes: publicista y RR. HH. | 37,000 | 9,109.40 (TSS y regalía juntas) | |

- Comunes: «Personal pagado por días» por 22,207, marcado **Por revisar**. Se contó una sola vez; falta saber a qué tienda va.
- El gerente general (50,000) ya estaba como «Sueldo del dueño». No se duplicó.
- Los 14,000 de incentivos del gerente **no se cargaron**: el dueño no sabe qué son.

## Cambio en la base (vkhwdvjtowrhkhqavnvk)
- `conta_equilibrio`, mes 2026-11-01, con UPDATE directo. La RPC `conta_equilibrio_guardar_captura` exige sesión de usuario.
- Cada gasto lleva `captura` con estado y nota de la fuente; `actualizado_por` = `claude-nomina-20261130`.
- **Respaldo previo:** tabla `public._respaldo_conta_equilibrio_20261130`, 4 filas, con RLS.
  - Para deshacer: `update conta_equilibrio c set gastos=r.gastos from _respaldo_conta_equilibrio_20261130 r where c.mes=r.mes and c.codlocalidad=r.codlocalidad;`
- Moca: la fila «COMISIONES A LA PRIMERA QUINCENA» tenía por error la clave `regalia`.
  - Se le quitó la clave, para que el botón de la pantalla no la pise.
  - Se agregó la fila de regalía correcta.

## Resultado del mes con la nómina cargada
- Gastos fijos del taller: 812,673. Equilibrio: 3.12M. Vendido: 4.53M (145 %). Resultado: +368K.
- Por tienda:
  - Santiago: +360K.
  - Navarrete: +63K.
  - **Moca: −55K** (vende el 52 % de su equilibrio).

## Pendiente
- Faltan otros gastos: alquiler de Santiago, agua, contadora, seguros, seguridad, luz de Moca, etc. Los trae Muse.
- Las comisiones están **dobles**: hay filas fijas y además el 1 % variable de la pantalla. El dueño debe decidir con cuál se queda.
