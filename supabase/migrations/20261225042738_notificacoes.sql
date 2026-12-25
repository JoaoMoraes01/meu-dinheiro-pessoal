create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.assinaturas (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) <= 600),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  ultimo_aviso date
);
alter table public.assinaturas enable row level security;
create policy "somente o dono" on public.assinaturas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.assinaturas from anon, authenticated;
grant select, insert, update, delete on public.assinaturas to authenticated;

-- Chaves das notificações. Sem política e sem permissão para o app: só o servidor lê.
create table public.push_config (
  id int primary key check (id = 1),
  public_key text,
  private_key text,
  cron_secret text not null default (gen_random_uuid()::text || gen_random_uuid()::text)
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
insert into public.push_config (id) values (1);

grant select, update on public.push_config to service_role;
grant select, update, delete on public.assinaturas to service_role;
grant select on public.contas, public.lancamentos to service_role;
