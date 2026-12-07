# Enlaces wa.me abren el chat del cliente dentro del CRM del taller

## Pedido del dueño (07-dic-2026)
Foto del chat «Administracion» con los «Caso para tu seguimiento» de Muse (traen «Escríbele al cliente aquí: https://wa.me/…»).
«Pon que cuando demos click al número me dirija ahí mismo en chat del taller al chat del cliente.»

## Cambio (`taller-app.js`, min `?v=20261207-wame1`)
- `_waEnlazarTexto` pasa cada dirección web por `_waEnlazarWaMe`: si es `https://wa.me/<número>` (o api.wa.me), el enlace llama a `_waAbrirChatInterno` en vez de abrir WhatsApp. Los demás enlaces y los teléfonos sueltos siguen igual.
- `_waAbrirChatInterno(número)`: busca en `whatsapp_hilos` por `telefono_e164` (con y sin «+»; las filas «duplicado:…» no coinciden).
  - Chat en la línea abierta → lo abre.
  - Un solo chat en otra línea/sucursal → cambia de línea (como «Ver chat» de Solicitudes) y lo abre.
  - Varios chats y ninguno en la línea abierta → menú «¿Qué chat abrir?» con «Sucursal · Línea» y «Abrir en WhatsApp» (botones de 44 px).
  - Sin chat → aviso y abre WhatsApp como antes.
  - Si el chat está asignado a otro compañero (no admin), avisa.
- Sin cambios en la base.

## Pruebas
- Nueva `scripts/pruebas/wa-me-chat.cjs` (390 y 1280 px): **Todo bien** — 4 enlaces marcados, misma línea, otra sucursal, menú para elegir, sin chat → WhatsApp, sin errores de JS.
- `crm-editar-mensaje`, `crm-ortografia`, `solicitudes-crm`: pasan igual que en main.

## Ajuste tras revisión (misma entrega)
- El chat «Administracion» de Muse está en 5 líneas, y un cliente puede tener chat en varias sucursales (Gisell: Santiago · Reparación y Navarrete · Principal). Ahora, si el número tiene **más de un chat, siempre pregunta**, con «(esta línea)» primero; ya no abre en silencio el de la línea actual.
- Solo cuenta las líneas que el usuario tiene a la vista (`_crmEstructura`); los empleados con «solo su sucursal» (política de `whatsapp_hilos`) reciben «No veo un chat con ese número en sus líneas. Se abre WhatsApp.»
- Prueba con 3 casos más: **Todo bien** en 390 y 1280 px.
- Quedan igual: teléfonos sueltos (menú de siempre; «Escribir por WhatsApp» abre WhatsApp), enlaces `wa.me` con `?text=` y el CRM con el modo rápido apagado.
