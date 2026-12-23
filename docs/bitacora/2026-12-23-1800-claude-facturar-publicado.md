# Facturar y cuadre por banco, publicados con el envío apagado

**Autorización del dueño:** «Si», a publicar en bayolcell.com la pantalla Facturar y el cuadre por banco, con dos cambios de base de datos, cuatro funciones y el envío apagado.

- Antes de subir se comparó lo que estaba en vivo con `main`: era igual.
- Migraciones aplicadas: `caja_factura_cambios` (RLS, sin acceso desde el navegador) y `caja_pagos_deposito` (columnas `tipo` y `confirmado`).
- Funciones subidas: `infoplus-prefacturas-pendientes` v1, `infoplus-factura-preparar` v8, `infoplus-factura-enviar` v3, `infoplus-arqueo` v5. Las cuatro arrancan y contestan 403 sin permiso.
- El secreto `INFOPLUS_FACTURA_ENVIO` no se tocó. No se creó ninguna factura.
- El atajo «Facturar» desde Prefactura sigue escondido hasta encender el envío.

**Falta:** abrirla con sesión real en la PC de Navarrete y en iPhone, y probar con prefacturas reales sin enviar.
