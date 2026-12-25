---
name: arcana-supabase
description: Use quando a mudança pedir coluna, tabela, política RLS, permissão, gatilho, bucket, configuração de Auth ou qualquer SQL no Supabase, ou ao investigar erro de permissão.
---

# Supabase

## 1. Objetivo

Evoluir banco, autenticação e arquivos sem perder dados nem abrir acesso indevido.

## 2. Condições de ativação

Qualquer SQL, erro de permissão, mudança em Auth ou Storage.

## 3. Escopo

Banco, RLS, Auth, Storage e registro em `database/sql/`. O código que usa o banco fica em `arcana-backend`.

## 4. Pré-requisitos

Cópia local isolada para testar. Exige Docker. Sem ela, registrar NOT_RUN.

## 5. Fontes de verdade

Os arquivos numerados de `database/sql/` são o registro oficial. O histórico de migrações do Supabase está vazio, então um arquivo na pasta não prova que foi aplicado: conferir por leitura no banco.

## 6. Procedimento operacional

Escrever o arquivo:

1. Próximo número livre, contando também as branches abertas: `NNN_verbo_assunto.sql`, com o código da etapa e uma explicação curta em português no topo.
2. `begin;` e `commit;`, sem apagar nem reescrever registros existentes.
3. Tabela nova: `enable row level security`, `revoke all` de `public, anon, authenticated, service_role`, `grant` só do necessário a `authenticated` e políticas por `(select auth.uid()) = user_id`. Modelo: `011_create_page_versions.sql`.
4. Permissão por coluna, a menor possível: `grant update (coluna) ... to authenticated`. Nada para `anon`. Sem `delete` para a aplicação.
5. Coluna nova que a aplicação altera precisa do seu `grant update`, senão a gravação falha.
6. Reversão em arquivo separado, avisando se ela perde dados.

Antes de pedir a autorização:

1. Aplicar na cópia local, nunca no banco real.
2. Conferir com duas contas fictícias: cada uma vê e altera só o que é seu.
3. Aplicar a reversão e o arquivo outra vez na cópia.

Depois de aplicar com autorização: conferir por leitura coluna, política, permissões e contagem de registros iguais antes e depois. Banco primeiro, código depois.

## 7. Restrições

- **Nenhum SQL que altera o banco real roda sem autorização da Fundadora para aquele arquivo.**
- Arquivo já aplicado não é executado de novo nem editado: correção vira arquivo novo.
- A aplicação usa só a chave publicável (`sb_publishable_`) e endereço HTTPS. Chave secreta ou `service_role` não entra no código, no navegador nem em arquivo versionado.
- Imagens no bucket privado `page-images`, sem troca nem exclusão pela aplicação.

## 8. Critérios de aceitação

O arquivo aplica, reverte e reaplica na cópia, o isolamento entre contas foi visto e nenhum registro mudou.

## 9. Validações obrigatórias

Isolamento com duas contas, contagem antes e depois, `npm run test:e2e:login`.

## 10. Tratamento de erros

Erro de permissão: conferir, nesta ordem, `grant` da coluna, política e filtro da consulta. Não resolver ampliando acesso para `anon` nem desligando RLS. Falha ao aplicar: a transação desfaz; ler o estado antes de tentar de novo.

## 11. Condições de interrupção

- Falta de autorização para o arquivo.
- Contagem de registros diferente depois de aplicar.
- Reversão que perde dados sem a Fundadora saber.

## 12. Evidências esperadas

Arquivo SQL, reversão, consultas de conferência e resultado das duas contas.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com arquivo, onde foi aplicado (cópia ou banco real) e autorização.

## 14. Relação com outras Skills

Serve `arcana-backend`. `arcana-security` revisa o acesso, `arcana-backup` trata recuperação e `arcana-cost-control` trata limites do plano.
