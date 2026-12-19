# Matriz de verificação — o que foi executado e onde está a prova

Atualizado: 2026-12-19 (UTC). `ATUAL` = reexecutado após a reconstrução; `HISTÓRICO` = executado antes do incidente, log perdido.

| # | Afirmação | Status | Evidência |
| --- | --- | --- | --- |
| 1 | Conteúdo do patch v1 reconstruído byte a byte | ATUAL | 4/4 blobs `8929125…`, `40fdbe8…`, `6f3dd1a…`, `6266a29…` |
| 2 | Patch v1 reproduz SHA histórico | ATUAL | `reconciliation-v1.patch` = `f15bf210…307eea` |
| 3 | Patch v2 reproduz SHA histórico | ATUAL | `reconciliation-v2.patch` = `cee98ac7…f7f809` |
| 4 | Diff só em testes, zero produção | ATUAL | `git diff --name-only` → 4 `.test.ts(x)` |
| 5 | Instalação limpa | ATUAL | `evidence/npm-ci.log` (489 pacotes) |
| 6 | Dependência nativa funcional | ATUAL | `evidence/npm-rebuild.log` |
| 7 | Guard de rede bloqueia no processo | ATUAL | `evidence/guard-canary.log` (4/4) |
| 8 | Typecheck | ATUAL | `evidence/typecheck.log` exit `0` |
| 9 | Lint | ATUAL | `evidence/lint.log` exit `0` |
| 10 | Guard de integração | ATUAL | `evidence/guard-node-check.log` 8/8, matriz 256 |
| 11 | Vitest dirigido | ATUAL | `evidence/targeted.clean.log` 14/14, 188/188 |
| 12 | Vitest completo | ATUAL | `evidence/full.clean.log` 333/333, 2.394/2.394 |
| 13 | Corrida corrigida nas sementes que falhavam | ATUAL | `evidence/shuffle-seeds.log` 5/5 limpas |
| 14 | Diff inalterado pelos testes | ATUAL | SHA v2 antes e depois |
| 15 | Patch é necessário (sem ele, 7 falhas + 2× TS2345) | HISTÓRICO | reexecutar se virar critério formal |
| 16 | Testes detectam mutações (retry, revisão, copy, botão) | HISTÓRICO | idem |
| 17 | Guard propaga aos workers (`threads`/`forks`, jsdom) | HISTÓRICO | idem |
| 18 | Corrida é preexistente na base `be8eae2` | HISTÓRICO | 2 falhas em 12 sementes na base |

## Não executado

| Item | Status |
| --- | --- |
| Build (`next build`) | NOT_RUN — bloqueado nas 4 fontes Google; exige autorização |
| E2E / Playwright / navegador multitas | NOT_RUN |
| Auth/RLS, banco real, integrações reais | NOT_RUN / BLOCKED |
| QA oficial, revisão humana | PENDENTE |
| Commit/push/PR/merge/deploy/migração | NÃO EXECUTADO |
| CV-01–CV-06 | PARTIAL/UNVERIFIED |

## Nota de escopo

Nada aqui é homologação ou autorização de integração. O custo observado é **R$ 0,00**.
