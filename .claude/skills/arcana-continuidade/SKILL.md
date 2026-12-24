---
name: arcana-continuidade
description: Use when starting, resuming or handing over any Academia Arcana stage (etapa AA-...), before editing code, choosing the next activity, creating a branch or writing PowerShell for the local Windows folder.
---

# Continuidade da Academia Arcana

O estado válido é o que o repositório mostra agora, não o que um documento ou uma conversa anterior diz.

## Antes de editar

1. `git status --short --branch` e `git fetch origin main`.
2. Comparar com a main: `git log --oneline HEAD..origin/main`. Trabalho novo parte da main atual, em branch própria.
3. Ver PRs abertos. Se outro PR mexe nos mesmos arquivos, avisar antes de continuar.
4. Ler o último arquivo de `database/sql/` e os commits recentes para achar a última etapa. Continuar a numeração, sem repetir código de etapa.
5. Não refazer auditoria ou etapa já concluída.

## Pasta local da Fundadora (Windows)

- Há arquivos novos sem commit que são trabalho dela. Listar, preservar e nunca incluir em commit sem ela pedir.
- Script de atualização para se houver arquivo versionado alterado, aceita arquivo novo, usa `git merge --ff-only` e nunca `reset --hard`, `clean` ou `stash`.
- Entregar um bloco PowerShell completo: entra na pasta, confere a branch, para no primeiro erro, roda typecheck, testes e build e mostra PASS ou HOLD. Usar `npm.cmd` e `npx.cmd`.
- `npm run dev` pode estar aberto. Pedir para fechar antes de `npm run build` ou `npm run test:e2e`.

## Arquivos que outras ferramentas mantêm

`AGENTS.md` tem um bloco escrito pelo Next.js. Regras da Academia ficam em `CLAUDE.md` e nas skills.

O repositório é público: nada de credenciais, dados pessoais ou caminhos com nome de usuário nos arquivos versionados.
