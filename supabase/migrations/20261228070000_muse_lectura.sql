-- 28-dic-2026 · Pedido directo para Muse (dueño: «Sí, créalo y pruébalo»). SOLO LECTURA de Info Plus: arqueos y empleados.
-- Vive en el esquema privado «muse», que la API pública no expone. No corre solo: trabaja cuando Muse pide.
create schema if not exists muse;
create table muse.pedidos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('arqueos','arqueo','empleados')),
  fecha date, codarqueo text, ticket text,
  estado text not null default 'pendiente' check (estado in ('pendiente','listo','error')),
  error text, creado_en timestamptz not null default now(), listo_en timestamptz);
create index pedidos_recientes on muse.pedidos (creado_en desc);
create table muse.arqueos (
  codarqueo text primary key, fecha date not null, hora text, tienda text not null, codtienda text not null, cajera text, codcajera text,
  contado numeric(14,2), credito numeric(14,2), cobros numeric(14,2), devoluciones numeric(14,2), desembolsos numeric(14,2), permuta numeric(14,2),
  efectivo numeric(14,2), efectivo_sistema numeric(14,2), transferencia numeric(14,2), tarjeta numeric(14,2), cheques numeric(14,2),
  promocion numeric(14,2), incentivo numeric(14,2), fondo numeric(14,2), a_depositar numeric(14,2), total numeric(14,2), sobrante_faltante numeric(14,2),
  billetes jsonb not null default '[]', observacion text, leido_en timestamptz not null default now());
create index arqueos_fecha on muse.arqueos (fecha desc);
create table muse.empleados (codigo text primary key, nombre text not null, leido_en timestamptz not null default now());
alter table muse.pedidos enable row level security;
alter table muse.arqueos enable row level security;
alter table muse.empleados enable row level security;

-- Pide la lectura. Repetir lo mismo en menos de 5 minutos usa la respuesta anterior; máximo 30 lecturas por hora.
create function muse._pedir(p_tipo text, p_fecha date, p_cod text) returns table (pedido bigint, estado text, mensaje text)
language plpgsql set search_path = '' as $$
declare v_id bigint; v_estado text; v_ticket text;
begin
  perform pg_advisory_xact_lock(hashtext('muse.pedidos'));
  select p.id, p.estado into v_id, v_estado from muse.pedidos p
   where p.tipo = p_tipo and p.fecha is not distinct from p_fecha and p.codarqueo is not distinct from p_cod
     and ((p.estado = 'listo' and p.listo_en > now() - interval '5 minutes') or (p.estado = 'pendiente' and p.creado_en > now() - interval '90 seconds'))
   order by p.id desc limit 1;
  if v_id is not null then return query select v_id, v_estado, case v_estado when 'listo' then 'Ya leído hace menos de 5 minutos.' else 'Leyendo. Consulte en unos segundos.' end; return; end if;
  if (select count(*) from muse.pedidos p where p.creado_en > now() - interval '1 hour') >= 30 then raise exception 'Demasiados pedidos en una hora. Espere.'; end if;
  v_ticket := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into muse.pedidos (tipo, fecha, codarqueo, ticket) values (p_tipo, p_fecha, p_cod, v_ticket) returning id into v_id;
  perform net.http_post(url := 'https://vkhwdvjtowrhkhqavnvk.supabase.co/functions/v1/muse-lectura',
    body := jsonb_build_object('pedido', v_id, 'ticket', v_ticket), headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 60000);
  return query select v_id, 'pendiente'::text, 'Leyendo. Consulte en unos segundos.'::text;
end $$;
create function muse.pedir_arqueos(p_fecha date default (now() at time zone 'America/Santo_Domingo')::date) returns table (pedido bigint, estado text, mensaje text)
language sql set search_path = '' as $$ select * from muse._pedir('arqueos', p_fecha, null) $$;
create function muse.pedir_arqueo(p_codigo text) returns table (pedido bigint, estado text, mensaje text)
language plpgsql set search_path = '' as $$
begin
  if upper(btrim(p_codigo)) !~ '^[A-Z]{1,4}[0-9]{1,7}$' then raise exception 'Número de arqueo no válido.'; end if;
  return query select * from muse._pedir('arqueo', null, upper(btrim(p_codigo)));
end $$;
create function muse.pedir_empleados() returns table (pedido bigint, estado text, mensaje text)
language sql set search_path = '' as $$ select * from muse._pedir('empleados', null, null) $$;

-- Respuesta de «pedir_arqueos»: siempre las tres tiendas. «Sin arqueo» y «No se pudo leer» nunca salen como RD$ 0.
create function muse.ver_arqueos(p_pedido bigint) returns table (tienda text, situacion text, codarqueo text, fecha date, cajera text,
  contado numeric, credito numeric, cobros numeric, devoluciones numeric, desembolsos numeric, efectivo numeric, transferencia numeric, tarjeta numeric, cheques numeric,
  fondo numeric, a_depositar numeric, total numeric, sobrante_faltante numeric, billetes jsonb, observacion text, leido_en timestamptz)
language sql stable set search_path = '' as $$
  select t.nombre, case when p.estado = 'pendiente' and p.creado_en < now() - interval '90 seconds' then 'No se pudo leer' when p.estado = 'pendiente' then 'Leyendo'
      when p.estado = 'error' then 'No se pudo leer' when a.codarqueo is null then 'Sin arqueo' else 'Leído' end,
    a.codarqueo, p.fecha, a.cajera, a.contado, a.credito, a.cobros, a.devoluciones, a.desembolsos, a.efectivo, a.transferencia, a.tarjeta, a.cheques,
    a.fondo, a.a_depositar, a.total, a.sobrante_faltante, a.billetes, a.observacion, a.leido_en
  from muse.pedidos p cross join (values ('1','Santiago',1),('4','Moca',2),('7','Navarrete',3)) t(cod, nombre, orden)
  left join muse.arqueos a on p.estado = 'listo' and a.fecha = p.fecha and a.codtienda = t.cod and a.leido_en >= p.creado_en
  where p.id = p_pedido and p.tipo = 'arqueos' order by t.orden, a.codarqueo $$;
grant usage on schema muse to supabase_read_only_user;
grant select on all tables in schema muse to supabase_read_only_user;
