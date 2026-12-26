---
name: arcana-qa
description: Executa só as validações necessárias para o que mudou.
argument-hint: "[área]"
disable-model-invocation: true
---

Regras comuns: ler [comum.md](../arcana/comum.md) uma vez por sessão.

1. Ver o que mudou e escolher os testes com `arcana-testing`.
2. Executar e registrar cada um como PASS, FAIL, NOT_RUN ou BLOCKED, com o resultado visto.
3. Falha: achar a causa com `arcana-debugging` antes de corrigir.
