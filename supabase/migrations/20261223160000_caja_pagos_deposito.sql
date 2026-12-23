-- 23-dic-2026 · Dueño: al cobrar, elegir la cuenta de banco cuando el pago esté confirmado, y que el cuadre diga cuánto entró
-- a cada banco por transferencia o depósito. SOLO AGREGA columnas. En Info Plus las dos van con la forma 6 (Transferencia).
alter table public.caja_factura_pagos add column if not exists tipo text check (tipo in ('transferencia','deposito'));
alter table public.caja_factura_pagos add column if not exists confirmado boolean not null default false;
