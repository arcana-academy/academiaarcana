---
name: arcana-simplify
description: Reduz a complexidade do código alterado, sem mudar o comportamento.
argument-hint: "[arquivo ou área]"
disable-model-invocation: true
---

Regras comuns: ler [comum.md](../arcana/comum.md) uma vez por sessão.

Alvo: $ARGUMENTS. Sem alvo, só o código alterado nesta etapa.

1. Procurar duplicação, código morto e recurso que o projeto já tem. `/simplify` ajuda, mas aplica as mudanças: usar só com a edição autorizada.
2. Não cortar segurança, validação, tratamento de erros, acessibilidade, testes nem função aprovada.
3. Executar os mesmos testes antes e depois.
