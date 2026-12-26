# Cinco funciones viejas del servidor: tres apagadas y dos con sesión

- **OK del dueño:** mensaje suyo del 24-dic-2026 con la lista exacta de las cinco.
- **Apagadas (contestan 410):** `infoplus-ajuste` v21, `infoplus-factura-keys` v19, `whatsapp-template-test` v6.
- **Conservadas para reportes, con sesión de administrador:** `infoplus-compras-sync` v19, `infoplus-inv-fecha` v19. Lo demás de su código no cambió.
- **Sin tocar:** `infoplus-ajuste-crear` (botón «Ajuste de inventario»), base de datos, pantalla y las demás funciones.
- **Comprobado:** sin sesión, las cinco rechazan. No se llamó a Info Plus ni a WhatsApp. Sin comprobar con una sesión de administrador.
- **Volver atrás:** el código anterior de las tres apagadas quedó en el registro de esta sesión, no en el repositorio.
