-- GAP-PRIV-588 — Opção A ratificada pela Fundadora em 18/12/2026:
-- "Confirmo a Opção A: apagar o feedback junto com a conta."
--
-- Corrige a divergência observada em produção (leitura só do catálogo,
-- 18/12/2026): feedback_responses.user_id é NOT NULL, mas a chave para
-- auth.users estava com ON DELETE SET NULL, o que faz a exclusão de uma conta
-- com feedback falhar (SQLSTATE 23502).
--
-- Escopo: muda SOMENTE a ação ON DELETE da chave feedback_responses_user_id_fkey
-- para CASCADE. Não apaga linhas, não muda RLS, grants, colunas nem a
-- obrigatoriedade do dono. Se a chave já estiver correta (CASCADE e validada),
-- não faz nada — por isso é segura no banco local da CI, cujo histórico já cria
-- a chave com CASCADE.
--
-- NÃO APLICAR EM PRODUÇÃO sem autorização própria da Fundadora, backup antes
-- e ensaio com conta sintética (plano da Etapa 5, lote L6).
--
-- Reversão: não há volta automática para SET NULL (a combinação antiga é a
-- própria falha). Feedback apagado por CASCADE só volta por restauração de
-- backup.

do $$
declare
  current_action "char";
  current_validated boolean;
begin
  select c.confdeltype, c.convalidated
    into current_action, current_validated
  from pg_catalog.pg_constraint as c
  where c.conrelid = 'public.feedback_responses'::regclass
    and c.conname = 'feedback_responses_user_id_fkey'
    and c.contype = 'f';

  if current_action = 'c' and current_validated then
    raise notice 'feedback_responses_user_id_fkey já usa ON DELETE CASCADE; nada a fazer.';
    return;
  end if;

  if current_action is not null then
    alter table public.feedback_responses
      drop constraint feedback_responses_user_id_fkey;
  end if;

  -- NOT VALID evita varrer a tabela segurando o bloqueio forte; a validação
  -- logo abaixo confere as linhas existentes com um bloqueio mais leve.
  alter table public.feedback_responses
    add constraint feedback_responses_user_id_fkey
    foreign key (user_id) references auth.users(id)
    on delete cascade
    not valid;

  alter table public.feedback_responses
    validate constraint feedback_responses_user_id_fkey;
end
$$;
