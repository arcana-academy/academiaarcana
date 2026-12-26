---
name: arcana-sync
description: Verifica se há trabalho de outro agente em conflito com o atual.
argument-hint: "[arquivos ou área]"
disable-model-invocation: true
---

Regras comuns: ler [comum.md](../arcana/comum.md) uma vez por sessão.

1. Buscar a main e listar PRs e branches abertas, com os arquivos que cada uma altera.
2. Cruzar com os arquivos alterados aqui e com `$ARGUMENTS`.
3. Comparar as decisões registradas em `docs/agentes.md` com o código.
4. Mesmo arquivo em dois trabalhos: HOLD, preservar as duas versões e avisar. Não juntar nem descartar.
