# CRM del taller: se apagan las sugerencias de la IA (05-dic-2026)

**Dueño:** «Ya quita los mensajes sugeridos, que tengo a Muse respondiendo». Mandó captura de la tarjeta «IA sugiere — Saludo de bienvenida».

**Hecho:** datos de configuración en producción, sin código.
- `whatsapp_ia_config.activo = false` en las 3 sucursales. Es el interruptor oficial, el mismo del CRM.
  - Antes: Santiago `activo=true` en modo `automatico`; Moca `true` en `automatico`; Navarrete `true` en `copiloto`.
  - Con `activo=false` la Edge `whatsapp-ia-responder` sale al inicio. No genera sugerencias, no manda el saludo automático ni el precio de pantalla.
  - En modo `automatico` el saludo **se enviaba solo**, así que con Muse había riesgo de respuestas dobles; ya no.
- Las **1,796 sugerencias pendientes** pasaron a `descartada` con `resuelto_por_tipo='sistema'` y `resuelto_en='2026-12-05 12:00:00+00'`, para que no salgan las tarjetas.
- `whatsapp_ia_sugerencias` solo la escribe esa Edge (revisado), así que no quedan otras fuentes.

**Vuelta atrás:**
```
update whatsapp_ia_config set activo=true where sucursal_id in ('76ac5921-142b-4264-81c9-784e5affe345','c3707ce6-357c-4ec9-9b02-6271e72b1165','18b297c2-7f53-4794-a6ca-d9885e9c841f');
update whatsapp_ia_sugerencias set estado='pendiente', resuelto_por_tipo=null, resuelto_en=null where resuelto_en='2026-12-05 12:00:00+00' and resuelto_por_tipo='sistema';
```

**No verificado:** que un mensaje nuevo llegue al CRM sin tarjeta. Pendiente de confirmar con el dueño.
