---
name: arcana-validacao
description: Use when a change in Academia Arcana is about to be reported as done, committed, sent for review or merged, or when tests, the build or Playwright fail or need to be chosen.
---

# Validação da Academia Arcana

PASS é o resultado visto nesta versão do código. O que não rodou é NOT_RUN.

## O que rodar

| Mudança | Verificações |
|---|---|
| Texto ou documentação | reler o resultado |
| Regra em `src/lib/` | `npm run typecheck`, `npm test` |
| Tela, rota ou estilo | as anteriores e `npm run test:e2e` |
| Editor, salvamento, sessão ou banco | todas, mais `npm run test:e2e:login` |

Node 24. Um teste isolado: `node --import ./scripts/editor-test-resolver.mjs scripts/test-<assunto>.mjs`. Sem o `--import`, vários falham por não achar o módulo.

## Playwright

- Testes em `tests/e2e/`, nos tamanhos computador e celular.
- `npm run test:e2e` faz um build com Supabase fictício e abre a porta 3100. Depois dele, a pasta `.next` está com essa configuração: rodar `npm run build` antes de `npm start`.
- Os testes de `tests/e2e/` nunca usam o banco real, conta real ou senha real. `reuseExistingServer` continua `false` por isso.
- O que precisa de sessão fica em `tests/login/`. `npm run test:e2e:login` sobe um Supabase local com os SQL de `database/sql/`, cria contas fictícias, testa e apaga tudo. Exige Docker. Sem ele, registrar NOT_RUN em vez de simular aprovação.
- Na nuvem, se as imagens do Supabase não baixarem, usar `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`.
- Localizar pelo que a pessoa vê: `getByRole`, `getByLabel`. Esperar pelo resultado, sem tempo fixo.
- Teste novo precisa falhar quando a função quebra: conferir uma vez.

## Falhou

Achar a causa antes de mexer. Não afrouxar, pular nem apagar teste para passar. Repetir primeiro só o que falhou.

## Antes de relatar

- `git diff` e `git status`: só os arquivos da etapa, nenhum segredo, relatório ou cache.
- Relatório no formato do `CLAUDE.md`, separando o que foi visto na nuvem, no Windows e no Chrome da Fundadora.
