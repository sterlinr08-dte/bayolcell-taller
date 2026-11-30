# Claude: reparto de la nómina de noviembre por tienda (30-nov-2026)

## Pedido
El dueño pagó la nómina y la guardó en el sistema: Recursos Humanos, período «2DA QUINCENA NOVIEMBRE 2026», 19 líneas.
- Pidió: «distribuye los gastos de nómina».

## Cómo se repartió
- Fuentes:
  - 1.ª quincena: el Excel de Loribel (hoja NOVIEMBRE 15);
  - 2.ª quincena: `nomina_lineas` del sistema.
- Cada persona va a la tienda que dice el **departamento** de su ficha en `nomina_empleados`.
  - Cambio respecto a la carga anterior: Loribel pasa a **Santiago**.
- Monto por persona: sueldo quincenal + incentivos − días descontados.
  - ARS, AFP y cuentas por cobrar son descuentos al empleado y no cambian el gasto.

| Tienda | 1.ª quincena | 2.ª quincena | Mes |
|---|---:|---:|---:|
| Santiago | 133,609.84 | 118,082.61 | **251,692.45** |
| Moca | 23,000 | 23,000 | **46,000** |
| Navarrete | 22,795.38 | 23,500 | **46,295.38** |
| Comunes: publicista | 6,000 | 6,000 | 12,000 |
| Comunes: incentivos del gerente | 7,000 | 7,000 | 14,000 |

- El sueldo del gerente (50,000) ya estaba como «Sueldo del dueño y administración». No se duplicó.
- TSS (16.29 %) y regalía (8.33 %) recalculadas como **estimado**.
- «Personal pagado por días» (22,207) sigue **Por revisar**.

## Base de datos
- UPDATE a `conta_equilibrio` del mes 2026-11-01, con `actualizado_por` = `claude-nomina-20261130b`.
- El respaldo de antes de la primera carga sigue en `_respaldo_conta_equilibrio_20261130`.

## Resultado de noviembre
| Tienda | Gastos fijos | Equilibrio | % logrado | Resultado |
|---|---:|---:|---:|---:|
| Santiago | 548,886 | 1,909,502 | 163 % | +348,256 |
| Moca | 113,625 | 590,252 | 53 % | −53,156 |
| Navarrete | 154,868 | 759,239 | 144 % | +68,397 |
| Taller | 817,379 | 3,135,378 | 144 % | +363,497 |

## Pendiente
- Faltan los otros gastos, que trae Muse.
- Decidir qué hacer con las comisiones, que se cuentan doble.
