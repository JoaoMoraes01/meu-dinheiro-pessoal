alter table public.lancamentos
  add constraint lancamentos_tamanhos check (length(id)<=40 and length(descricao)<=200 and coalesce(length(categoria),0)<=60 and coalesce(length(origem),0)<=200 and coalesce(length(editado_por),0)<=80 and coalesce(length(hora),0)<=8 and coalesce(pg_column_size(extra),0)<=4000);
alter table public.contas
  add constraint contas_tamanhos check (length(id)<=40 and length(descricao)<=200 and coalesce(length(categoria),0)<=60 and coalesce(length(pago_id),0)<=40 and coalesce(dia,1) between 1 and 31);
alter table public.metas
  add constraint metas_validas check (length(id)<=40 and length(nome)<=200 and alvo>=0 and jsonb_typeof(movimentos)='array' and pg_column_size(movimentos)<=200000);
alter table public.preferencias
  add constraint preferencias_validas check (jsonb_typeof(dados)='object' and pg_column_size(dados)<=300000);
