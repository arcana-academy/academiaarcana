# AA-SPEC — Registro único de lacunas

**Projeto:** Academia Arcana · **Atualizado em:** 2026-12-18
**Regra:** uma lacuna só deixa de existir quando há implementação + teste + evidência de execução.
Uma lacuna **não** é fechada por documentação. Cada linha aponta o rastreador público correspondente.

| ID | Lacuna | Origem | Impacto | Rastreador |
|---|---|---|---|---|
| `GAP-F1-09` | Não existe domínio, tabela, fila ou worker de **notificações** | F1.9 (#85) | nenhum aviso assíncrono ao usuário | esta tabela |
| `GAP-F1-10` | Não existe **analytics** persistente; `/estatisticas` é leitura derivada | F1.10 (#86) | sem série histórica própria | esta tabela |
| `GAP-F1-11` | **Trilha de auditoria** persistente não existe; eventos de `trust` são contrato | F1.11 (#87) | auditoria depende de log de plataforma | esta tabela |
| `GAP-F1-15` | **Barramento de eventos** inexistente (só catálogo) | F1.15 (#91) | derivados só síncronos | esta tabela |
| `GAP-F1-16` | **Entrega de eventos** (publish/consume/retry) inexistente | F1.16 (#92/#93) | idem | esta tabela |
| `GAP-F2-01` | Entidades do texto original sem equivalente (Customer, Conversation, Message, Ticket, Article, Document, Notification, Analytics, Audit Event, Setting) | F2.1 (#105) | produto não as oferece | esta tabela |
| `GAP-F3-04` | Transporte de eventos ausente | F3.4 (#116) | sem integração assíncrona | esta tabela |
| `GAP-F3-13` | Runtime assíncrono (fila/worker/scheduler) ausente | F3.13 (#125) | nada roda em background | esta tabela |
| `GAP-F3-14` | Webhook **de evento** de entrada ausente (só callback OAuth) | F3.14 (#126) | provedor não empurra evento | esta tabela |
| `GAP-F4-13` | Sem avaliação de **qualidade de resposta de IA** (benchmark/regressão semântica) — **PARCIAL em 15/12/2026**: avaliador, casos de referência, comparação entre rodadas e trava de versão das instruções implementados e testados com respostas sintéticas; falta rodar contra o modelo de produção (BLOCKED-COST: exige chave paga) | F4.13 (#142) | mudança de modelo ainda não é medida no provedor real | esta tabela |
| `GAP-F6-11` | Sem métricas/SLO/alertas de produto | F6.11 (#182) | falha silenciosa | #268 |
| `GAP-F6-12` | Sem tracing distribuído e sem retenção declarada de logs — **ABERTA, em andamento (Etapa 5, L4, 19/12/2026)**: identificador `x-request-id` em toda resposta (`src/proxy.ts`, `src/lib/observability/request-id.ts`), linha `request_error` sem dados pessoais no log do servidor (`src/instrumentation.ts`), filtros de dados pessoais nos três `honeybadger.*.config.js` (`honeybadger.privacy.mjs`) e tabela de retenção em rascunho (`docs/operacao/retencao-de-logs.md`), com testes na PR #964. Rastreamento completo adiado pela Fundadora. Achado: hoje nenhum erro chega ao Honeybadger (configuração não carregada). Falta: revisão da tabela (Fundadora e jurídico), conferir os prazos nos painéis e chegar ao `main` com autorização | F6.12 (#183) | diagnóstico lento | #268 |
| `GAP-F6-13` | Backups sem prova de restore executada — **ABERTA; Fase A preparada em 19/12/2026, não executada**: metas aprovadas pela Fundadora em 18/12 (RPO 7 dias, RTO 1 dia útil). Preparados na PR #964: `docs/operacao/restauracao/aa_restore_leitura.sql` (usuário só de leitura, fora das migrações), `.github/workflows/restore-drill-schema.yml` (só à mão, só estrutura) e `docs/operacao/restauracao/ensaio-fase-a.md`, com o teste `tests/infrastructure/restore-drill-phase-a.test.ts`. Falta: merge, criar o usuário e o segredo, rodar o ensaio e registrar o RTO medido | F6.13 (#184) | RPO/RTO não comprovados | #268 |
| `GAP-F6-17` | Custódia OCI independente e DR não testados | F6.17 (#190) | continuidade não comprovada | #594 |
| `GAP-F6-18` | Sem plantão/canal de incidente/SLA/postmortem — **ABERTA, em andamento (Etapa 5, L2, 18/12/2026)**: formulário `.github/ISSUE_TEMPLATE/incidente.yml`, modelo `docs/operacao/modelo-pos-incidente.md` e teste `tests/infrastructure/issue-forms.test.ts` na PR #964; responsável (Fundadora) e prazos aprovados por escrito. Falta: chegar ao `main` e fazer um ensaio com incidente fictício | F6.18 (#191) | resposta depende de pessoa | esta tabela |
| `GAP-F6-19` | Sem registro formal de aprovação de mudança por deploy — **ABERTA, em andamento (Etapa 5, L2, 18/12/2026)**: formulário `.github/ISSUE_TEMPLATE/publicacao.yml` na PR #964. Falta: chegar ao `main` e registrar uma publicação real por ele, com autorização própria | F6.19 (#192) | mudança não auditável ponta a ponta | esta tabela |
| `GAP-SEC-536` | Segredos de runtime ainda em Environment Variables do provedor — **RESOLVIDA em #938/#943 (decisão da Fundadora, 18/12/2026)**: a montagem no Render roda com ambiente limpo (`scripts/security/render-build-536.sh`, PR #938); o deploy `dep-dcevucvf3r2c73f8eehg` (commit `22d84c7`) registrou `P0 #536 build credential preflight: PASS`; *Production Smoke* aprovado em `3426084` (PR #943, execução `49134812798`); issue #536 fechada em 13/12/2026. Os segredos de execução continuam nas variáveis do Render, mas o `next build` já não os recebe. O caminho mais rigoroso (imagem pré-montada e custódia OCI) segue na #594 | #536 | `next build` no domínio de confiança | #536 / #594 |
| `GAP-SEC-APPS` | Permissões de GitHub Apps não minimizadas / bypass não auditável | #534, #537 | autoridade de escrita externa | #534 / #537 |
| `GAP-SEC-BRACES` | Advisory dev-only de `braces` sem correção publicada | #535 | lint tooling | #535 |
| `GAP-PRIV-588` | Retenção de feedback antes de `FK CASCADE` não ratificada — **ABERTA; leitura do banco em 18/12/2026 (só catálogo)**: em produção, `feedback_responses.user_id` continua `NOT NULL` com `ON DELETE SET NULL` para `auth.users` (a contradição de 09/10 persiste; é a única desse tipo no banco). As migrações de feedback em produção têm versões diferentes das do repositório (`20260929201711`, `…201757`, `…202937`). **Opção A ratificada pela Fundadora em 18/12/2026**, com ela mesma na revisão de privacidade por enquanto. Correção em rascunho na PR #964: `supabase/migrations/20261218140000_feedback_fk_cascade_option_a.sql` (só troca a ação da chave para CASCADE; não faz nada se já estiver correta), com o teste `tests/infrastructure/feedback-fk-option-a-migration.test.ts` e o pgTAP existente. Falta: aplicar em produção (autorização própria, backup antes) e ensaio com conta sintética | #588, #530 | exclusão de conta pode falhar | #588 / #530 |
| `GAP-GOV-595` | DEP-C17-01…08 sem decisores designados | #595 | bloqueia produto institucional | #595 |
| `GAP-REV-589` | Revisão humana independente da PR #587 não designada | #589 | governança | #589 |
| `GAP-VIS-678` | GO/REJECT visual dos JPGs Canva pendente | #678 | arte do Santuário bloqueada | #678 |

## Regra de manutenção

1. Nova lacuna → nova linha aqui **e** issue de rastreio (ou referência a issue existente).
2. Lacuna resolvida → linha marcada como `RESOLVIDA em <commit/PR>` e só então removida.
3. Nenhuma linha é removida por conveniência de fechamento de issue.
