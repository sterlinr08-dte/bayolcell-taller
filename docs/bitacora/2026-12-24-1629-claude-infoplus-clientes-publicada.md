# `infoplus-clientes` v21 en vivo

- **OK del dueño:** «Si», 24-dic-2026, a subir solo esta función.
- **Qué trae:** exige sesión del taller y contesta el nivel de precio de un cliente (`nivel_de`). La lista sale igual que antes.
- **Comprobado:** igual al repositorio; sin sesión contesta 401; las 11 sesiones de la semana tienen su enlace y ninguna tarea automática la llama. **Sin comprobar** con un empleado conectado.
- **`_shared/infoplus-movil.ts`** (nuevo): la entrada a Info Plus sale de `factura-armar.ts`, para no subir junto con ella el código que sigue en revisión.
- **Sigue sin publicar:** la pantalla y las tres funciones de Factura (`claude/nivel-del-cliente`).
