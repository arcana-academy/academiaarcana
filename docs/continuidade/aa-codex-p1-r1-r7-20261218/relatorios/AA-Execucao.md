# Academia Arcana • 18/12/2026
AA-CODEX-MISSAO-001 • PARTIAL • DRAFT/NO-GO • R$ 0,00

## P1 • Rascunhos e encerramento de sessão
[REPO] [Base de trabalho](https://github.com/arcana-academy/academiaarcana/commit/be8eae27156536898be6a60376747f39627c1a5b) após PR #975. Árvore recursiva com 1.437 entradas, sem AGENTS.md rastreado. Consultados CLAUDE.md, README, registro de lacunas, produto e checkpoint. GitHub forneceu arquivos selecionados com identificadores Git conferidos. Codespace desconectado, dois tempos de espera esgotados. Os três worktrees e os seis lotes visuais locais continuam sem reconciliação. Não iniciar outra instância sem confirmar custo zero.

[EXEC] Alterações isoladas em src/components/workspace/workspace-draft-store.ts, teste correspondente e docs/continuidade/CHECKPOINT.md. O controle de logout aceitava resultados sem uma tentativa pendente. A correção impede reabrir uma tentativa rejeitada e liberar uma tentativa confirmada ou incerta por resposta duplicada. O tratamento de gravação antiga convertia conflito em idle, estado que permite salvamento automático. Agora mantém o conflito com o texto e a revisão mais recentes. Evidência restrita ao módulo. Não foi demonstrada a ocorrência dessas sequências no navegador em produção.

[EXEC] Node 24.24.0. Adaptador temporário substituiu os imports e as asserções Vitest por node:test e assert/strict e definiu window vazia. Módulo real importado diretamente. Sem instalação ou mudança de dependências. Comando de teste em cada cópia em diretório isolado, env -i PATH="$PATH" NODE_ENV=test node --permission --allow-fs-read=. suite.mts. Base original 9/9, com os cinco novos casos 10/14, após primeira correção 13/14, após segunda 14/14. git apply --check, aplicação em cópia limpa, repetição 14/14 e git apply -R com diff -r sem diferenças. SHA-256 do patch 050afddbba239a5b58c7a8f1b9684c4f0095f2d41fac8a6388215d50b4b4e486.

## REM-08.6 • GAP-SEC-APPS • PARTIAL
[REPO] [#534](https://github.com/arcana-academy/academiaarcana/issues/534) e [#537](https://github.com/arcana-academy/academiaarcana/issues/537) abertas. A [regra ativa](https://github.com/arcana-academy/academiaarcana/rules/28126449) exige PR, resolução das conversas, Quality Gate, Secret scan, CodeQL em dois alvos, Database Tests e Dependency Review. Zero aprovações obrigatórias, revisão CODEOWNERS desativada e lista de exceções vazia nesta regra. A consulta clássica retornou 403. A antiga informação de ausência de regras está desatualizada.

[EXEC] node scripts/verify-supply-chain-workflows.cjs passou nos 28 arquivos. Leitura YAML encontrou escrita em security-events para CodeQL e Scorecard, id-token para Scorecard, packages para image-release e statuses para quality. autofix.yml limitado a pull_request, contents read e checkout sem persistência de credenciais. A permissão externa do serviço permanece sem verificação.

[REPO] Metadados dos checks de [#975](https://github.com/arcana-academy/academiaarcana/pull/975/checks) e main. Escopos de escrita declarados por aplicativo, sem inferir concessão efetiva ou uso. A instalação de DeepSource e pre-commit.ci continua sem confirmação.

| Aplicativo | Escrita declarada |
|---|---|
| sourcery-ai | actions, checks, contents, issues, pull_requests, statuses, workflows |
| github-actions | actions, artifact_metadata, attestations, checks, code_quality, contents, copilot_requests, deployments, discussions, drives, issues, merge_queues, packages, pages, pull_requests, repository_hooks, repository_projects, security_events, statuses |
| github-advanced-security | checks, copilot_requests |
| supabase | actions, checks, pull_requests, workflows |
| guardrails | checks, issues, pull_requests, statuses |
| aevral | checks, contents, pull_requests |
| dpulls | checks, pull_requests |
| coderabbitai | checks, contents, issues, pull_requests, statuses, workflows |
| codefactor-io | checks, contents, issues, pull_requests, repository_hooks, statuses |

Priorizar revisão de workflows e actions em Sourcery e Supabase, workflows em CodeRabbit e hooks em CodeFactor. Avaliar limitar revisores a leitura e checks, documentar a exceção de autofix e exigir revisão de responsáveis após decisão institucional. Nenhuma permissão alterada.

## Continuidade
[REPO] [#536 encerrada no GitHub](https://github.com/arcana-academy/academiaarcana/issues/536#issuecomment-7676037017). A missão e o checkpoint mantêm P0 OPEN. #594 e #595 OPEN/STOP, #535 aberta. Sem revogar bloqueios ou executar workflows. No SHA base, 9 checks com sucesso e 4 ignorados, incluindo Production Smoke. Esses resultados não validam o candidato.

[DOC] Manter ACH-013 OPEN/HOLD, AA-011 HOLD, APR-07, TAR-17 BLOCKED, EMG-04 HOLD, EMG-05 UNVERIFIED, REC-01 PARTIAL, AUT-06 encerrada, R03 NOT_RUN e restrições de IA. Próximo passo é confrontar o patch com os worktrees e validar no ambiente isolado com dependências já disponíveis. Vitest, ProtectedSignOutForm, PageEditor, typecheck, lint, build, acessibilidade, E2E e QA oficial NOT_RUN neste lote. Sem commit, envio, migração ou deploy.

## Saída do teste após reaplicação

```
▶ tab-local scoped drafts
  ✔ blocks logout for protected drafts in any page of a verified session (1.166109ms)
  ✔ allows a separately requested global emergency with drafts without clearing them (0.272714ms)
  ✔ invalidates prior risk acknowledgement after a new draft event (0.155115ms)
  ✔ quarantines a different session of the same person (0.106992ms)
  ✔ never exposes A data to B, even when their page ids coincide (1.418582ms)
  ✔ keeps a late save conflict on the newer draft without replacing its edits (0.135946ms)
  ✔ does not mark newer edits as saved when an older save succeeds (0.094454ms)
  ✔ does not automatically re-submit an uncertain logout (0.147814ms)
  ✔ ignores an outcome correlated with a different attempt (0.087383ms)
  ✔ does not let a stale confirmation release or clear the active attempt (0.264871ms)
  ✔ does not recreate a rejected attempt from a late confirmation (0.123757ms)
  ✔ does not release a confirmed logout on a duplicate rejection (0.036926ms)
  ✔ keeps uncertain logout and protected drafts after a late rejection (0.035003ms)
  ✔ applies the outcome of the active attempt (0.025078ms)
✔ tab-local scoped drafts (5.139564ms)
ℹ tests 14
ℹ suites 1
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11.051079
```
