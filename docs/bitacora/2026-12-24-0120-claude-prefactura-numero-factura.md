# Info Plus Web sí muestra la factura de una prefactura

**Dueño (fotos de Info Plus Web):** al consultar la prefactura 122421, el campo «Factura» dice CO00101581. Si tiene número, ya se facturó.

- **En la API no aparece.** El modelo público `PreFacturaModel` no tiene ese campo, y el 23-dic ya se probó que ninguna ruta lo da (`Factura.codprefactura` llega vacío). Bit. 2026-12-23-1408.
- **Caso abierto:** la 122418 (cover, RD$ 400.00) avisa «Posible repetida» con la CO00101575 (mismo cover a RD$ 450.00, más pantalla y servicio). Falta que el dueño mire si tiene número en Info Plus Web.
- **Propuesto, sin hacer:** que el aviso mande a mirar el campo «Factura» de la prefactura en vez de la factura parecida. Pedir a Dagoberto ese campo en la API.
