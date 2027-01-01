-- 01-ene-2027 · Una lectura cada madrugada (2:57 a. m. de RD), después de la limpieza de ventas de las 2:37. Relee 40 días.
-- SIN APLICAR: va DESPUÉS de publicar la función infoplus-cobros-sync, con el «Publícalo» del dueño.
-- Usa el token que ya tienen las tareas de ventas; la función se publica sin verificación de JWT porque exige ese token.
select cron.schedule('infoplus-cobros-noche', '57 6 * * *', $c$
  select net.http_post(url := 'https://vkhwdvjtowrhkhqavnvk.supabase.co/functions/v1/infoplus-cobros-sync',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-sync-token', (select decrypted_secret from vault.decrypted_secrets where name = 'ventas_sync_token')),
    body := '{"dias":40}'::jsonb, timeout_milliseconds := 120000)
$c$);
