# Handoff — R1–R7, reconciliação de testes (patch v2)

Atualizado: 2026-12-19 (UTC) — arquivado após a integração.

> **Estado final:** o patch v2 foi integrado pelo PR #976 (`b4873cb`), o débito
> seguro do DeepSource foi resolvido no PR #977 (`9cfad97`), e `main` está verde.
> Este diretório é o arquivo das evidências. Os scripts de guard de rede não foram
> arquivados aqui: são ferramentas regeneráveis e ficariam fora do escopo do
> diretório de documentação.

## Estado em uma frase

Os quatro testes reconciliados passam, o patch é reproduzível byte a byte, os controles que dão significado ao PASS foram refeitos — e a correção autorizada da corrida preexistente está aplicada (v2). **Isto não é homologação, prontidão de release, autorização de integração, QA oficial ou revisão humana.**

## Incidente de persistência (ler primeiro)

Entre turnos, todo o diretório `.worktrees/` foi apagado pelo ambiente (é caminho ignorado pelo Git). Perderam-se: worktrees, `node_modules`, logs, guards e o pacote de handoff anterior (70 arquivos). O clone oficial permaneceu intacto e limpo.

Reconstrução (tudo verificado por hash, não por memória):

| Item | Evidência da reconstrução |
| --- | --- |
| Conteúdo do patch v1 | 4/4 blobs batem: `8929125…`, `40fdbe8…`, `6f3dd1a…`, `6266a29…` |
| Patch v1 regenerado | SHA-256 `f15bf210…307eea` — **idêntico ao histórico** |
| Patch v2 (v1 + correção) | SHA-256 `cee98ac7…f7f809` — **idêntico ao histórico** |

Consequência prática: o handoff passou a viver em caminho não ignorado e, agora, está versionado neste diretório sob `docs/continuidade/`.

## Identidades

- Clone oficial: `/home/user/academiaarcana`
- Branch: `arena/894e4c36-academiaarcana`, HEAD `be8eae27156536898be6a60376747f39627c1a5b`
- Candidato: `ee5172765f47524678b3d5705c72c41bef18832d` (branch `integration/aa-codex-p1-r1-r7-20261218`)
- Worktree de trabalho (recriável): `.worktrees/r1-r7-v2`
- Patches: `reconciliation-v1.patch` (superado), `reconciliation-v2.patch` (**atual**)

## Escopo do patch v2

Quatro arquivos, todos de teste: `actions.test.ts`, `settle-page-save.test.ts`, `PageEditor.test.tsx`, `WorkspaceShell.test.tsx`.
Diff **+46/-25**. **Zero arquivos de produção** em v1 e v2.

O v2 acrescenta, sobre o v1, a correção autorizada de duas corridas (`DRIFT-FIX.md`).

## Evidência atual (reexecutada após a reconstrução)

Ambiente: Node `24.24.0`, npm `11.19.1`, `npm ci --ignore-scripts` 489 pacotes, rebuild `unrs-resolver` OK, guard de rede ativo (`tools/network-guard.mjs`, canário 4/4).

| Verificação | Resultado | Log |
| --- | --- | --- |
| Typecheck | exit `0` | `evidence/typecheck.log` |
| Lint | exit `0` | `evidence/lint.log` |
| Guard de integração | 8/8, matriz 256 (`accepted=42`, `protected=214`) | `evidence/guard-node-check.log` |
| Vitest dirigido | 14/14 arquivos, 188/188 testes | `evidence/targeted.clean.log` |
| Vitest completo | 333/333 arquivos, 2.394/2.394 testes | `evidence/full.clean.log` |
| Embaralhamento, sementes 2002/2004/2005/2006/2011 | 37/37 em todas (antes falhavam) | `evidence/shuffle-seeds.log` |
| Diff inalterado pelos testes | idêntico antes/depois | SHA `cee98ac7…` |

## Controles (históricos desta sessão, não reexecutados após o incidente)

- **Controle negativo:** candidato sem patch → 7 testes falham em 3 arquivos + 2× TS2345.
- **Teste de mutação:** retry automático, revisão inválida, copy trocada e botão reabilitado são todos detectados.
- **Propagação do guard:** 4/4 dentro de workers Vitest (`threads` e `forks`, `jsdom`); sem guard, 4/4 falham.
- **Estabilidade:** corrida reproduzida na base oficial `be8eae2` (2 falhas em 12 sementes), provando preexistência.

Esses quatro controles foram executados antes do incidente; os logs originais se perderam. Os resultados ficam registrados aqui e devem ser reexecutados se virarem critério formal de aceite.

## Não executado / bloqueado

- Build: **NOT_RUN** — histórico bloqueado nas 4 fontes Google; exige autorização.
- E2E / Playwright / navegador multitas, auth/RLS, banco real, integrações reais: **NOT_RUN**.
- QA oficial e revisão humana: **PENDENTES**.
- Commit, push, PR, merge, deploy, migração: **NÃO EXECUTADOS**.
- CV-01–CV-06: **PARTIAL/UNVERIFIED**. Custo: **R$ 0,00**.

## Arquivos

- `HANDOFF.md` — este relatório
- `DRIFT-FIX.md` — correção autorizada da corrida (v1 → v2)
- `VERIFICATION-MATRIX.md` — afirmação → evidência → resultado
- `reconciliation-v1.patch`, `reconciliation-v2.patch`
- `evidence/` — logs atuais
- `manifest.sha256`

## Recomendação

1. Revisar o contrato `unconfirmed` e a copy da UI (pontos de decisão em `DRIFT-FIX.md` e no histórico da sessão).
2. Se os controles forem critério formal, reexecutá-los — os logs originais não sobreviveram.
3. Qualquer integração, build com fontes ou homologação exige autorização explícita e separada.
