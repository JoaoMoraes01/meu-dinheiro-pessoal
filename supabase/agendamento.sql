-- Rodar depois das migrações e de publicar a função avisar-contas. 12h UTC = 9h em Brasília.
-- Em outro projeto, troque o endereço abaixo.
select cron.schedule('avisar-contas', '0 12 * * *', $$
  select net.http_post(
    url := 'https://qspusothaaedgarrcycu.supabase.co/functions/v1/avisar-contas',
    headers := jsonb_build_object('Content-Type','application/json','x-cron-secret',(select cron_secret from public.push_config where id = 1)),
    body := '{}'::jsonb)
$$);
