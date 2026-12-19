-- =====================================================================
-- Academia Arcana — usuário só de leitura para o ensaio de restauração
-- (GAP-F6-13, Etapa 5, lote L5 — Fase A: só estrutura, sem dados)
-- =====================================================================
--
-- ESTE ARQUIVO NÃO É UMA MIGRAÇÃO. Ele fica fora de `supabase/migrations`
-- de propósito: nada aqui é aplicado automaticamente.
--
-- Quem roda: a Fundadora, à mão, no SQL Editor do painel do Supabase,
-- SOMENTE depois de autorizar a Fase A por escrito. O passo a passo está em
-- `docs/operacao/restauracao/ensaio-fase-a.md`.
--
-- O que o usuário `aa_restore_leitura` PODE fazer:
--   - entrar no banco (no máximo 2 conexões ao mesmo tempo);
--   - ver a estrutura (tabelas, colunas, políticas RLS, funções);
--   - "travar para leitura" as tabelas de `public` e `private`, que é o que
--     o `pg_dump` exige para copiar a estrutura (permissão MAINTAIN,
--     PostgreSQL 17).
--
-- O que ele NÃO pode fazer:
--   - ler o conteúdo das tabelas (não recebe SELECT);
--   - gravar, alterar ou apagar qualquer coisa (toda sessão dele é
--     somente leitura);
--   - entrar depois da data de validade.
--
-- [UNKNOWN] A permissão MAINTAIN (PostgreSQL 17) não foi testada localmente
-- (o ambiente de teste desta sessão só tem PostgreSQL 16). Se ela não bastar,
-- o ensaio falha logo na cópia, sem ler dado nenhum, e a decisão volta para
-- a Fundadora antes de qualquer outra permissão.
--
-- NUNCA cole a senha no chat, em issue, em PR ou em commit.
-- =====================================================================


-- ---------------------------------------------------------------------
-- PASSO 1 — criar o usuário (rodar uma vez)
-- Troque TROQUE_PELA_SENHA_GERADA pela senha do gerenciador de senhas
-- antes de rodar. Depois de rodar, apague a senha do editor e NÃO salve
-- este trecho como "snippet" no painel.
-- ---------------------------------------------------------------------
create role aa_restore_leitura with login password 'TROQUE_PELA_SENHA_GERADA';
alter role aa_restore_leitura with nosuperuser nocreatedb nocreaterole;
alter role aa_restore_leitura with noinherit noreplication nobypassrls;
alter role aa_restore_leitura with connection limit 2;
alter role aa_restore_leitura valid until '2027-01-31';

-- Toda sessão desse usuário começa somente leitura e com limite de tempo.
alter role aa_restore_leitura set default_transaction_read_only = on;
alter role aa_restore_leitura set statement_timeout = '5min';
alter role aa_restore_leitura set idle_in_transaction_session_timeout = '2min';


-- ---------------------------------------------------------------------
-- PASSO 2 — permissões mínimas para copiar a estrutura
-- (rodar de novo antes de cada ensaio, para cobrir tabelas novas)
-- ---------------------------------------------------------------------
grant usage on schema public, private to aa_restore_leitura;
grant maintain on all tables in schema public to aa_restore_leitura;
grant maintain on all tables in schema private to aa_restore_leitura;


-- ---------------------------------------------------------------------
-- CONFERÊNCIA — deve mostrar: rolcanlogin = true, rolsuper = false,
-- rolbypassrls = false e a data de validade.
-- ---------------------------------------------------------------------
select
    rolname,
    rolcanlogin,
    rolsuper,
    rolbypassrls,
    rolconnlimit,
    rolvaliduntil
from pg_roles
where rolname = 'aa_restore_leitura';

-- Deve responder 0 (o usuário não consegue ler o conteúdo de nenhuma tabela
-- de `public` nem de `private`).
select count(*) as tabelas_com_leitura_de_conteudo
from pg_class
inner join pg_namespace on pg_class.relnamespace = pg_namespace.oid
where
    pg_namespace.nspname in ('public', 'private')
    and pg_class.relkind in ('r', 'p', 'v', 'm', 'f')
    and has_table_privilege('aa_restore_leitura', pg_class.oid, 'select');


-- ---------------------------------------------------------------------
-- DEPOIS DO ENSAIO — desligar o acesso (rodar no mesmo dia)
-- ---------------------------------------------------------------------
-- alter role aa_restore_leitura nologin;
--
-- Para remover por completo (só quando não houver mais ensaios previstos):
-- revoke maintain on all tables in schema public from aa_restore_leitura;
-- revoke maintain on all tables in schema private from aa_restore_leitura;
-- revoke usage on schema public, private from aa_restore_leitura;
-- drop role aa_restore_leitura;
