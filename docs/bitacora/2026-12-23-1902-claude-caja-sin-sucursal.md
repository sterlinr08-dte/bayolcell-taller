# Facturar: quien cobra sin sucursal

- Completa la entrada `2026-12-23-1910`, cuya hora quedó adelantada.
- La sucursal de quien cobra se lee en una consulta aparte: si falla, no se pierde su código de Info Plus.
- El servidor frena a quien cobra sin sucursal, salvo a los administradores.
- **Por decidir con el dueño:** la regla «cada cajera solo cobra en su sucursal» la propuso Claude. Con ella Michelle, de Santiago, no puede facturar nada mientras solo esté Navarrete.
- **Al publicar:** desplegar `infoplus-empleados`, `infoplus-factura-preparar` y `infoplus-factura-enviar` con todos los `_shared` y `verify_jwt` encendido. Envío real apagado.
- **Pruebas:** servidor y ficha completas.
