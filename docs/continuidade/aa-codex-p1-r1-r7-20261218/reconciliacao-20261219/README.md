# Reconciliação R1–R7 — evidências (2026-12-19)

Arquivo das verificações que sustentaram a integração do candidato
`integration/aa-codex-p1-r1-r7-20261218` e da reconciliação de testes.

## Estado final

| Item | Resultado |
| --- | --- |
| PR #976 — reconciliação + R1–R7 | **mergeado** em `main` (`b4873cb`) |
| PR #977 — débito DeepSource (parte segura) | **mergeado** em `main` (`9cfad97`) |
| CI de `main` | Quality Gate, Database Tests, CodeQL, Auth/RLS, Scorecard, Gitleaks, Anti-Dark Pattern: **success** |
| Build (`next build`) | **não executado** — bloqueado nos downloads das fontes Google |
| E2E / navegador | **não executado** |

## Documentos

- `HANDOFF.md` — relatório principal: escopo, identidade dos artefatos, evidências, limitações.
- `DRIFT-FIX.md` — correção autorizada de duas corridas de teste (v1 → v2).
- `VERIFICATION-MATRIX.md` — afirmação → evidência → status (`ATUAL` vs `HISTÓRICO`).

## Artefatos

- `reconciliation-v1.patch` — SHA-256 `f15bf210…307eea` (4 testes, `+33/-18`).
- `reconciliation-v2.patch` — SHA-256 `cee98ac7…f7f809` (4 testes, `+46/-25`, inclui a correção das corridas).
- `evidence/` — logs das execuções de typecheck, lint, guard de integração, Vitest dirigido e completo, sementes de embaralhamento e instalação.

## Limites

Nada aqui é homologação, prontidão de release ou autorização de integração.
Permanecem em aberto: build com fontes reais, E2E, QA oficial e os 15 falsos
positivos de `async` sem `await` documentados no PR #977.
