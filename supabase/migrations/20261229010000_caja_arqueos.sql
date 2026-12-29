-- 28-dic-2026 · Arqueo hecho en el taller y enviado a Info Plus (dueño: «Sí, constrúyela así»). SIN APLICAR: espera su OK.
-- Info Plus no protege contra arqueos repetidos ni deja anularlos por la API: el candado vive aquí, uno por tienda y día.
create table public.caja_arqueos (
  id uuid primary key default gen_random_uuid(),
  fecha date not null,
  codlocalidad integer not null check (codlocalidad in (1, 4, 7)),
  conteo_id uuid not null references public.caja_conteos(id),
<<<<<<< HEAD
  estado text not null check (estado in ('pendiente','no_autorizado','reemplazado','enviando','enviado','dudoso','rechazado','anulado')),
=======
  estado text not null check (estado in ('pendiente','autorizado','no_autorizado','reemplazado','enviando','enviado','dudoso','rechazado','anulado')),
>>>>>>> origin/main
  contado numeric(12,2) not null, esperado numeric(12,2) not null, diferencia numeric(12,2) not null,
  primer_contado numeric(12,2) not null,      -- el primer conteo del día nunca se pierde
  totales jsonb not null,
  facturas jsonb not null default '[]',       -- [{c, t}] foto de las facturas incluidas, para saber si algo cambió después
  motivo text,
  cajera_cod text not null, cajera_nombre text,
  pedido_por text, autorizado_por text, autorizado_en timestamptz,
  aviso text, codarqueo text, enviado jsonb, respuesta jsonb, error text,
  creado_en timestamptz not null default now(), actualizado_en timestamptz not null default now(),
  check (abs(contado - esperado - diferencia) < 0.01),
  check (diferencia = 0 or length(btrim(coalesce(motivo, ''))) >= 5),
<<<<<<< HEAD
  check (diferencia >= 0 or estado not in ('enviando','enviado','dudoso') or autorizado_por is not null)
=======
  check (diferencia >= 0 or estado not in ('enviando','enviado','dudoso')),   -- dueño, 28-dic-2026: «No quiero que se guarde con faltante»
  check (estado <> 'autorizado' or autorizado_por is not null)
>>>>>>> origin/main
);
create unique index caja_arqueos_uno_por_dia on public.caja_arqueos (fecha, codlocalidad) where estado in ('pendiente','enviando','enviado','dudoso');
create index caja_arqueos_conteo on public.caja_arqueos (conteo_id);
create table public.caja_cambios_revisados (
  arqueo_id uuid not null references public.caja_arqueos(id), factura text not null, monto numeric(12,2) not null,
  por text, en timestamptz not null default now(), primary key (arqueo_id, factura, monto)
);
alter table public.caja_arqueos enable row level security;
alter table public.caja_cambios_revisados enable row level security;
revoke all on public.caja_arqueos, public.caja_cambios_revisados from anon, authenticated;

-- Facturas hechas, cambiadas o quitadas después de enviar el arqueo. Compara la foto con la copia de ventas (cada hora).
-- «quitada» sale desde el día siguiente: la copia puede ir una hora atrás. Sin ninguna venta en la copia no se dice nada.
create function public.caja_cambios_dia_cerrado(p_desde date)
returns table (arqueo_id uuid, codarqueo text, codlocalidad integer, fecha date, factura text, tipo text, antes numeric, ahora numeric)
language sql stable security definer set search_path = '' as $$
  with a as (select * from public.caja_arqueos where estado = 'enviado' and fecha >= p_desde),
  foto as (select a.id, x->>'c' c, (x->>'t')::numeric t from a cross join lateral jsonb_array_elements(a.facturas) x),
  v as (select a.id, i.factura_id c, sum(i.monto_venta) t from a join public.infoplus_ventas i on i.fecha = a.fecha and i.codlocalidad = a.codlocalidad and i.factura_id ~ '^C[OR][0-9]+$' group by 1, 2),
  d as (select coalesce(v.id, foto.id) id, coalesce(v.c, foto.c) c, foto.t antes, v.t ahora from v full join foto on foto.id = v.id and foto.c = v.c)
  select a.id, a.codarqueo, a.codlocalidad, a.fecha, d.c, case when d.antes is null then 'nueva' when d.ahora is null then 'quitada' else 'cambiada' end, d.antes, d.ahora
  from d join a on a.id = d.id
  where (d.antes is null or (d.ahora is null and a.fecha < (now() at time zone 'America/Santo_Domingo')::date and exists (select 1 from v where v.id = a.id)) or abs(d.antes - d.ahora) >= 1)
    and not exists (select 1 from public.caja_cambios_revisados r where r.arqueo_id = a.id and r.factura = d.c and r.monto = coalesce(d.ahora, 0))
  order by a.fecha desc, d.c;
$$;
revoke all on function public.caja_cambios_dia_cerrado(date) from public, anon, authenticated;
grant execute on function public.caja_cambios_dia_cerrado(date) to service_role;
