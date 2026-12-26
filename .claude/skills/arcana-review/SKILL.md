---
name: arcana-review
description: Revisa as alterações de código atuais, sem corrigir fora do escopo.
argument-hint: "[PR, branch ou arquivo]"
disable-model-invocation: true
---

Regras comuns: ler [comum.md](../arcana/comum.md) uma vez por sessão.

Alvo: $ARGUMENTS. Sem alvo, a diferença entre esta branch e a main, com o que ainda não tem commit.

1. Usar `/code-review` no nível baixo ou médio, com a Skill da área.
2. Conferir defeito, regressão, duplicação, tipos, erros, acesso a dados e acessibilidade.
3. Listar os achados por gravidade, com arquivo, linha e como acontece.
4. Corrigir só o que for do escopo e estiver autorizado. O resto vira pendência.
