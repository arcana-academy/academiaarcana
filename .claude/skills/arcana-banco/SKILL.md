---
name: arcana-banco
description: Use when a change needs a new column, table, policy, grant, trigger, storage bucket or any SQL in the Academia Arcana Supabase database, or when reviewing row level security and permission errors.
---

# Banco da Academia Arcana

Os arquivos numerados de `database/sql/` são o registro oficial. O histórico de migrações do Supabase está vazio, então um arquivo na pasta não prova que foi aplicado: conferir por leitura no banco.

**Nenhum SQL que altera o banco real roda sem autorização da Fundadora para aquele arquivo.** Arquivo já aplicado não é executado de novo nem editado: correção vira arquivo novo.

## Escrever o arquivo

1. Próximo número livre: `NNN_verbo_assunto.sql`, com o código da etapa e uma explicação curta em português no topo.
2. `begin;` e `commit;`, sem apagar nem reescrever registros existentes.
3. Tabela nova: `enable row level security`, `revoke all` de `public, anon, authenticated, service_role`, `grant` só do necessário a `authenticated` e políticas por `(select auth.uid()) = user_id`. Modelo: `011_create_page_versions.sql`.
4. Permissão por coluna, a menor possível: `grant update (coluna) ... to authenticated`. Nada para `anon`. Sem `delete` para a aplicação.
5. Coluna nova que a aplicação altera precisa do seu `grant update`, senão a gravação falha.
6. Reversão em arquivo separado, avisando se ela perde dados.

## Antes de pedir a autorização

- Aplicar em cópia local isolada, nunca no banco real.
- Conferir com duas contas fictícias: cada uma vê e altera só o que é seu.
- Aplicar a reversão e o arquivo outra vez na cópia.

## Depois de aplicar

Conferir por leitura: coluna, política, permissões e contagem de registros iguais antes e depois. Só então publicar o código que depende dela: banco primeiro, código depois.

A aplicação usa só a chave publicável (`sb_publishable_`) e URL HTTPS. Chave secreta ou `service_role` não entra no código, no navegador nem em arquivo versionado.
