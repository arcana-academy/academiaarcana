---
name: arcana-git
description: Use quando for criar branch, worktree, commit, push, PR ou merge, atualizar a pasta local da Fundadora no Windows, preparar bloco PowerShell ou resolver conflito de Git na Academia Arcana.
---

# Git e pasta local

## 1. Objetivo

Mover código sem perder trabalho local nem histórico.

## 2. Condições de ativação

Qualquer operação de Git ou script para a pasta da Fundadora.

## 3. Escopo

Branches, worktrees, alterações locais, histórico e atualização no Windows.

## 4. Pré-requisitos

Estado conferido por `arcana-continuity`. Autorização da etapa para commit, push ou merge.

## 5. Fontes de verdade

`git status`, `git worktree list`, `git log` e o repositório remoto no momento da operação.

## 6. Procedimento operacional

Trabalho novo:

1. Partir da main atual, em branch própria.
2. Revisar `git diff`. Adicionar arquivos pelo nome, nunca `git add .`.
3. Commit com o código da etapa e mensagem em português.
4. Com autorização: push da branch e PR. Merge só com autorização para aquele PR e testes vistos.

Pasta local da Fundadora (Windows):

- Há arquivos novos sem commit que são trabalho dela. Listar, preservar e nunca incluir em commit sem ela pedir.
- Script de atualização para se houver arquivo versionado alterado, aceita arquivo novo, usa `git merge --ff-only` e nunca `reset --hard`, `clean` ou `stash`.
- Entregar um bloco PowerShell completo: entra na pasta, confere a branch, para no primeiro erro, roda typecheck, testes e build e mostra PASS ou HOLD. Usar `npm.cmd` e `npx.cmd`.
- `npm run dev` pode estar aberto. Pedir para fechar antes de `npm run build` ou `npm run test:e2e`.
- Se a main mudou dependências, rodar `npm.cmd ci`.

## 7. Restrições

- Sem autorização: nada de commit, push, merge ou exclusão de branch.
- Nunca: `push --force` na main, `reset --hard`, `clean -fd`, `checkout -- .` ou reescrever histórico enviado.
- Não remover worktree nem branch que não foi criada na etapa.
- O repositório é público: nada de credenciais, dados pessoais ou caminhos com nome de usuário nos arquivos versionados.
- `AGENTS.md` tem um bloco escrito pelo Next.js: não remover.

## 8. Critérios de aceitação

A branch contém só os arquivos da etapa, parte da main atual e nada local se perdeu.

## 9. Validações obrigatórias

`git status` antes e depois, `git diff --stat` contra a main e busca por segredo no diff.

## 10. Tratamento de erros

Conflito: abrir os dois lados, manter as duas intenções e testar. Na dúvida, `git merge --abort`. Operação errada: parar e consultar `git reflog` antes de qualquer nova ação.

## 11. Condições de interrupção

- Arquivo versionado alterado por outra pessoa.
- Outra branch mexe nos mesmos arquivos.
- Push recusado por histórico divergente.

## 12. Evidências esperadas

Branch, commit, lista de arquivos e link do PR.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com o que foi enviado e o que ficou só local.

## 14. Relação com outras Skills

Usada no fim, depois de `arcana-testing`. `arcana-deploy` trata a publicação.
