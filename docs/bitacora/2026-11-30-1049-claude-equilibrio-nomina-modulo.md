# Claude · Nómina: desde ahora se lleva en el módulo de Nómina (decisión del dueño, 30-nov-2026)

## Qué pasó
- El dueño eligió «traer la nómina» del módulo de Nómina a Punto de equilibrio, con la tienda en la ficha del empleado y el sueldo bruto sin incentivos.
- Mientras se hacía, otra sesión de Claude cargó la nómina de noviembre desde el Excel de Loribel (`2026-11-30-1038-claude-equilibrio-nomina-nov.md`, PR #378).
- El módulo **no coincidía** con el Excel:
  - Módulo: solo la 2ª quincena de noviembre, 14 personas, RD$ 155,500 de sueldo quincenal.
  - Excel: solo Santiago suma RD$ 234,151 en el mes (12 personas), más Moca, Navarrete y comunes.
- Por eso se pausó, sin publicar nada.

## Decisión del dueño
«Vamos a comenzar a llevar la nómina en el módulo de Nómina.»
- **La fuente de la nómina pasa a ser el módulo de Nómina.**
- Noviembre se queda como lo cargó la otra sesión, desde el Excel.
- Para que se llene sola, cada quincena debe estar completa en el módulo: todo el personal y su tienda en la ficha.

## Para la otra sesión
- **Comisiones:** ya resuelto. Desde el PR #375 (`pe30`, publicado) se usa el monto anotado y el 1 % automático no se resta. No hace falta tocar datos.
- **Clave de Moca:** resuelta también en el código.

## Siguiente paso
Rama `claude/equilibrio-nomina`:
- selector «Tienda» en la ficha del empleado;
- en Punto de equilibrio, botón para traer el sueldo bruto del módulo, con aviso de empleados sin tienda y de quincenas que faltan.
