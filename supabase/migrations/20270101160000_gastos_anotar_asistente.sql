-- 01-ene-2027 · Dueño: «Automatiza y q duet lo vaya completando» (opción B). Aplicada el 01-ene-2027 con su OK, en 4 partes.
-- Puerta angosta para que un asistente anote gastos pagados. Solo agrega, siempre «por_confirmar»; no cambia ni borra nada.
-- Vive en el esquema privado «muse» (sin permiso para anon ni authenticated): no es una ruta pública ni usa llaves.
begin;

-- «descartado»: lo que el dueño quita de «Por confirmar». Queda guardado, no suma y no se vuelve a anotar.
alter table public.conta_movimientos drop constraint conta_mov_estado_chk;
alter table public.conta_movimientos add constraint conta_mov_estado_chk check (estado in ('por_confirmar', 'confirmado', 'descartado'));

-- Una referencia del banco entra una sola vez, aunque dos asistentes la anoten al mismo tiempo.
create unique index if not exists conta_mov_referencia_unica on public.conta_movimientos (lower(btrim(referencia)))
  where btrim(coalesce(referencia, '')) <> '';

create or replace function muse._norma(t text) returns text language sql immutable set search_path to ''
as $$ select regexp_replace(lower(btrim(coalesce(t, ''))), '\s+', ' ', 'g') $$;

-- Renglones que existen para esa tienda: los de ese mes y los de los 3 meses anteriores.
create or replace function muse.renglones(p_tienda text, p_mes date default null)
returns table(renglon text) language sql stable set search_path to ''
as $$
  select distinct on (muse._norma(g->>'concepto')) btrim(g->>'concepto')
  from public.conta_equilibrio ce, jsonb_array_elements(ce.gastos) g,
       (select date_trunc('month', coalesce(p_mes, (now() at time zone 'America/Santo_Domingo')::date))::date as m) x
  where ce.codlocalidad = case muse._norma(p_tienda) when 'general' then 0 when 'santiago' then 1 when 'moca' then 4 when 'navarrete' then 7 end
    and ce.mes between (x.m - interval '3 months')::date and x.m
    and btrim(coalesce(g->>'concepto', '')) <> ''
    and coalesce(g->>'clave', '') not in ('nomina', 'tss', 'regalia', 'intereses')
    and g->>'concepto' !~* '(n[óo]mina|^tss|tss |regal[íi]a|pr[ée]stamo)'
  order by muse._norma(g->>'concepto'), ce.mes desc
$$;

create or replace function muse.anotar_gasto(
  p_fecha date, p_monto numeric, p_tienda text, p_renglon text, p_referencia text default null, p_pagado_a text default null,
  p_detalle text default null, p_metodo text default null, p_cuenta_origen text default null, p_mes date default null, p_por text default 'Duet')
returns jsonb language plpgsql set search_path to ''
as $$
declare v_hoy date := (now() at time zone 'America/Santo_Domingo')::date; v_tienda text := initcap(muse._norma(p_tienda));
  v_mes date; v_renglon text; v_ref text := nullif(btrim(coalesce(p_referencia, '')), ''); v_id uuid; v_estado text; v_igual boolean;
begin
  if v_tienda not in ('General', 'Santiago', 'Moca', 'Navarrete') then
    return jsonb_build_object('ok', false, 'mensaje', 'Tienda no válida. Use General, Santiago, Moca o Navarrete.'); end if;
  if p_fecha is null or p_fecha > v_hoy or p_fecha < v_hoy - 120 then
    return jsonb_build_object('ok', false, 'mensaje', 'Fecha no válida: debe ser la del pago, de los últimos 4 meses.'); end if;
  if p_monto is null or not (p_monto > 0 and p_monto < 10000000) then
    return jsonb_build_object('ok', false, 'mensaje', 'Monto no válido.'); end if;
  v_mes := date_trunc('month', coalesce(p_mes, p_fecha))::date;
  if v_mes < date '2027-01-01' then
    return jsonb_build_object('ok', false, 'mensaje', 'Los meses de 2026 están cerrados. Pregúntele al dueño.'); end if;
  if v_mes > (date_trunc('month', v_hoy) + interval '1 month')::date or v_mes < (date_trunc('month', p_fecha) - interval '2 months')::date then
    return jsonb_build_object('ok', false, 'mensaje', 'El mes no corresponde a esa fecha de pago.'); end if;
  if p_renglon ~* '(n[óo]mina|^tss|tss |regal[íi]a|pr[ée]stamo|inter[ée]s)' then
    return jsonb_build_object('ok', false, 'mensaje', 'Nómina, TSS, regalía y préstamos no se anotan aquí.'); end if;
  select r.renglon into v_renglon from muse.renglones(v_tienda, v_mes) r where muse._norma(r.renglon) = muse._norma(p_renglon);
  if v_renglon is null then
    return jsonb_build_object('ok', false, 'mensaje', 'Ese renglón no existe en ' || v_tienda || '. Use uno de la lista.',
      'renglones', (select jsonb_agg(r.renglon order by r.renglon) from muse.renglones(v_tienda, v_mes) r)); end if;

  perform pg_advisory_xact_lock(hashtext('muse.anotar_gasto'));
  -- La misma referencia, o sin referencia el mismo pago exacto, no entra dos veces.
  select m.id, m.estado into v_id, v_estado from public.conta_movimientos m
   where (v_ref is not null and lower(btrim(m.referencia)) = lower(v_ref))
      or (v_ref is null and m.tipo = 'gasto' and m.fecha = p_fecha and m.monto = p_monto and m.sucursal = v_tienda and muse._norma(m.renglon_equilibrio) = muse._norma(v_renglon))
   limit 1;
  if v_id is not null then
    return jsonb_build_object('ok', false, 'repetido', true, 'id', v_id, 'estado', v_estado,
      'mensaje', case v_estado when 'descartado' then 'El dueño quitó ese pago. No lo anote otra vez.' else 'Ese pago ya está anotado.' end); end if;
  v_igual := exists (select 1 from public.conta_movimientos m where m.tipo = 'gasto' and m.estado <> 'descartado' and m.monto = p_monto and m.sucursal = v_tienda
    and muse._norma(m.renglon_equilibrio) = muse._norma(v_renglon) and coalesce(m.mes_corresponde, date_trunc('month', m.fecha)::date) = v_mes);

  insert into public.conta_movimientos (fecha, tipo, categoria, sucursal, monto, metodo_pago, descripcion, proveedor_nombre, cuenta_origen, referencia, mes_corresponde, renglon_equilibrio, estado, anotado_por)
  values (p_fecha, 'gasto', v_renglon, v_tienda, round(p_monto, 2), left(p_metodo, 60), left(p_detalle, 300), left(p_pagado_a, 160), left(p_cuenta_origen, 80), left(v_ref, 80), v_mes, v_renglon,
    'por_confirmar', left(coalesce(nullif(btrim(p_por), ''), 'Duet'), 40))
  returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'mensaje', case when v_igual then 'Anotado, pero hay otro igual este mes: avísele al dueño.' else 'Anotado. Falta que el dueño lo confirme.' end);
end $$;

-- Lo anotado en un mes, para revisar antes de anotar.
create or replace function muse.ver_gastos(p_mes date default null)
returns table(id uuid, fecha date, tienda text, renglon text, monto numeric, referencia text, estado text, anotado_por text)
language sql stable set search_path to ''
as $$
  select m.id, m.fecha, m.sucursal, m.renglon_equilibrio, m.monto, m.referencia, m.estado, m.anotado_por from public.conta_movimientos m
  where m.tipo = 'gasto' and coalesce(m.mes_corresponde, date_trunc('month', m.fecha)::date) = date_trunc('month', coalesce(p_mes, (now() at time zone 'America/Santo_Domingo')::date))::date
  order by m.fecha, m.creado_en
$$;

revoke all on function muse._norma(text), muse.renglones(text, date), muse.ver_gastos(date),
  muse.anotar_gasto(date, numeric, text, text, text, text, text, text, text, date, text) from public, anon, authenticated;
commit;
