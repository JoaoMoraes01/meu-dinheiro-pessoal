create table public.lancamentos (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  tipo text not null check (tipo in ('gasto','entrada')),
  data date not null,
  hora text,
  descricao text not null default '',
  categoria text,
  valor numeric(14,2) not null check (valor > 0),
  origem text,
  extra jsonb,
  editado_por text,
  excluido_em timestamptz,
  primary key (user_id, id)
);
create table public.contas (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  descricao text not null,
  valor numeric(14,2) not null check (valor > 0),
  vencimento date not null,
  categoria text,
  dia smallint,
  mensal boolean not null default false,
  pago_id text,
  gerou_proxima boolean not null default false,
  excluido_em timestamptz,
  primary key (user_id, id)
);
create table public.metas (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  nome text not null,
  alvo numeric(14,2) not null,
  prazo date,
  movimentos jsonb not null default '[]',
  excluido_em timestamptz,
  primary key (user_id, id)
);
create table public.preferencias (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  dados jsonb not null
);

alter table public.lancamentos enable row level security;
alter table public.contas enable row level security;
alter table public.metas enable row level security;
alter table public.preferencias enable row level security;

create policy "somente o dono" on public.lancamentos for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "somente o dono" on public.contas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "somente o dono" on public.metas for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "somente o dono" on public.preferencias for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.lancamentos, public.contas, public.metas, public.preferencias from anon, authenticated;
grant select, insert, update on public.lancamentos, public.contas, public.metas, public.preferencias to authenticated;

-- Usada apenas pelo agendamento que mantém o projeto ativo; não lê nenhum dado.
create function public.ping() returns integer language sql stable set search_path = '' as 'select 1';
revoke all on function public.ping() from public;
grant execute on function public.ping() to anon;
