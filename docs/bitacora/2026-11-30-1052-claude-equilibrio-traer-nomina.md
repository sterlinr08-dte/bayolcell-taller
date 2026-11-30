# Claude · Punto de equilibrio trae la nómina del módulo de Nómina (sin publicar)

## Pedido y decisiones del dueño (30-nov-2026)
- «Traer la nómina» a Punto de equilibrio.
- La tienda se elige en la **ficha del empleado**.
- Cuenta el **sueldo bruto** (quincena menos días descontados, antes de ARS/AFP), **sin incentivos**, que se anotan aparte.
- «Vamos a comenzar a llevar la nómina en el módulo de Nómina» (ver `…-claude-equilibrio-nomina-modulo.md`, PR #379).

## Qué se hizo
- **Ficha del empleado** (`taller-app.js`, `taller-app.min.js` regenerado):
  - «Departamento / área» pasa a ser **«Tienda»**: Sin asignar, Santiago, Moca, Navarrete o Común (oficina). Es la misma columna `departamento`.
  - Si un empleado ya tenía otro texto, se conserva como opción.
  - Los asientos automáticos (`conta-asientos-auto.js`) ya usaban esa columna para la tienda; «Común» cae en General, igual que antes.
- **Punto de equilibrio** (`conta-equilibrio.js` pe31):
  - Al cargar el mes lee `nomina_periodos` (quincenas que empiezan en el mes), `nomina_lineas` y `nomina_empleados`.
  - Suma el bruto por tienda.
  - Si la lectura falla, solo se oculta esta parte.
  - En «Falta anotar», la Nómina vacía pasa a ser **«Nómina · traer RD$ X»**. Un toque:
    - pone el monto en «Nómina de la tienda», como **Estimado** con 2 quincenas o **Por revisar** con 1, con una nota de la fuente;
    - si TSS o regalía están vacíos, los calcula (16.29 % y 8.33 %);
    - si no existe la fila de TSS, la agrega.
  - Si la nómina ya tiene monto y el mes en Nómina está completo (2 quincenas) con otro total, sale **«Nómina dice RD$ X · Usar»**.
  - **No se ofrece traer nada si algún empleado del mes no tiene tienda**: se avisa con su nombre. Si falta una quincena, también se avisa.
  - Los empleados en «Común» no se llenan solos en Gastos comunes, para no duplicar el «Sueldo del dueño» ni la administración anotados a mano.
- Nada se guarda hasta «Guardar gastos del mes».

## Pruebas
- `scripts/pruebas/equilibrio-mejoras.cjs`: **Todo bien** a 390 y 1280 px. Casos nuevos:
  - chip «Nómina · traer RD$ 69 mil»;
  - traer = 69,000 (20,000×2 − 1,000 + 15,000×2), Estimado, TSS 11,240.10;
  - empleado sin tienda: aviso con su nombre y sin botón.
- `scripts/minificar.sh` corrido; versiones `taller-app.min.js?v=20261130-nom1` y `conta-equilibrio.js?v=20261130-pe31`.
- **No probado:** datos reales en vivo, iPhone real, ni la ficha del empleado en pantalla (solo se comprobó que el código compila).

## Datos reales hoy
- En Nómina ningún empleado tiene tienda, y noviembre solo tiene la 2ª quincena. Por eso, en noviembre la pantalla solo avisará: no ofrece traer nada.
- La nómina de noviembre sigue siendo la del Excel (#378).

## Estado
Rama `claude/equilibrio-nomina`. Espera el «Publícalo» del dueño.
