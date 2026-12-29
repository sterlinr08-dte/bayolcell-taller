# Arqueo: un faltante nunca se guarda en Info Plus

**Dueño, 28-dic-2026:** «Ojo los arqueo en Infoplus no se guardan por regla De infoplus» y «No quiero que se guarde con faltante». Reemplaza la parte de «o yo lo autorizo» que enviaba el arqueo con el faltante.

- **Autorizar** deja el faltante anotado solo en el taller (monto, motivo, quién y cuándo). No se envía. La pantalla dice «No está en Info Plus».
- **Completar y contar de nuevo** sigue disponible, también después de autorizado; ya cuadrado, se envía y quedan los dos registros.
- **Candado triple:** pantalla, servidor y base (`diferencia >= 0` para enviar, sin excepción).
- En los 25 arqueos revisados: 20 cuadran, 5 con sobrante, ninguno con faltante. No se probó enviando uno.
- **Pruebas:** servidor 82, pantalla 80 (390 y 1280 px), migración en Postgres local, y conteo, menú y cuadre. Sin fallos.
- **Estado:** rama `claude/arqueo-envio`, apagado y sin publicar.
