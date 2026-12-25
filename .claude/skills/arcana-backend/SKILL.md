---
name: arcana-backend
description: Use quando for criar ou alterar Server Action, route handler, consulta, validação no servidor, regra de negócio ou integração na Academia Arcana.
---

# Backend

## 1. Objetivo

Fazer cada operação do servidor ser validada, restrita à pessoa certa e segura contra repetição.

## 2. Condições de ativação

Mudança em arquivo `*-actions.ts`, `actions.ts`, `route.ts`, consulta ao Supabase ou regra em `src/lib/`.

## 3. Escopo

Código do servidor. Estrutura do banco e políticas ficam em `arcana-supabase`.

## 4. Pré-requisitos

Conhecer as colunas e permissões usadas. Coluna sem `grant update` faz a gravação falhar.

## 5. Fontes de verdade

`arquivar-actions.ts` e `salvar-pagina/route.ts`, em `src/app/(portal)/grimorios/`, são os modelos de ação e de rota.

## 6. Procedimento operacional

Ação:

1. Validar tipo e formato de cada campo, com UUID conferido.
2. `createClient()` do servidor e `getUser()`. Sem pessoa, ir para `/login`.
3. Filtrar por `id`, pelo item pai e por `user_id`.
4. `.select("id").maybeSingle()` para confirmar que algo mudou. Zero linhas é falha.
5. `revalidatePath` só depois do sucesso, e aviso na tela em caso de falha.
6. Repetir o envio não pode causar dano.

Consulta:

1. Filtrar por `user_id` mesmo com a segurança por linha ativa.
2. O Supabase devolve no máximo 1000 linhas: paginar como em `sequencia-paginas.ts`.
3. Diferenciar vazio de erro.

Limites em uso: título de grimório, caderno e capítulo de 2 a 120 caracteres; página de 1 a 160; descrição até 2000; senha de 12 a 128. Regra pura nova vai para `src/lib/`, com teste.

## 7. Restrições

- Nunca confiar na validação da tela.
- Não devolver mensagem interna do banco nem revelar se uma conta existe.
- Gravação que precisa sobreviver a uma nova publicação usa rota, não Server Action: a identificação da action muda a cada build.
- Integração externa só com autorização, custo zero e sem enviar dados pessoais.

## 8. Critérios de aceitação

A operação recusa entrada inválida, sessão ausente e item de outra pessoa, e confirma o que gravou.

## 9. Validações obrigatórias

Teste da regra pura, `npm run typecheck`, `npm test` e `npm run test:e2e:login` quando gravar dados.

## 10. Tratamento de erros

Falha do banco: manter o que a pessoa digitou, mostrar aviso claro e registrar no servidor sem conteúdo pessoal.

## 11. Condições de interrupção

- A operação exige mudança no banco ainda não autorizada.
- A regra de negócio não está definida.

## 12. Evidências esperadas

Resultado dos casos: válido, inválido, sem sessão, outra pessoa e repetido.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com a tabela desses casos.

## 14. Relação com outras Skills

Depende de `arcana-supabase` e `arcana-security`. Atende `arcana-frontend`, `arcana-grimorios` e `arcana-editor`.
