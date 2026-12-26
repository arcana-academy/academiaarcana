---
name: arcana-stop
description: Encerra a atividade atual de maneira controlada.
disable-model-invocation: true
---

Regras comuns: ler [comum.md](../arcana/comum.md) uma vez por sessão.

1. Não iniciar nada novo. Encerrar só os agentes e processos que esta sessão abriu.
2. Deixar os arquivos em estado coerente, sem descartar nada.
3. Relatar o que ficou pronto, pela metade e sem commit, e como retomar com `/arcana-resume`.
