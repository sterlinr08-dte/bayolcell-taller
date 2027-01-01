-- Vuelta atrás. No borra pagos. Si ya hay «descartado», el candado viejo no se puede poner: se deja el nuevo.
drop function if exists muse.anotar_gasto(date, numeric, text, text, text, text, text, text, text, date, text);
drop function if exists muse.ver_gastos(date);
drop function if exists muse.renglones(text, date);
drop function if exists muse._norma(text);
drop index if exists public.conta_mov_referencia_unica;
