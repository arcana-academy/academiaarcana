# AA-ENG-001 — Missão de engenharia: reconhecimento, inventário, diagnóstico e lote 1

> **Estado:** DRAFT/NO-GO · QA oficial NOT_RUN · custo incremental pago R$ 0,00.
> **Base:** `main` em `4f86755` [REPO, 17/12/2026]. Trabalho feito só no contêiner isolado da sessão; **sem commit, push, PR, merge, deploy, migração ou ação no Render/Supabase**.
> Este documento reúne, numa primeira versão, os entregáveis AA-ENG-INV-001 (inventário), AA-ENG-ROT-001 (rotas), AA-ENG-DIAG-001 (diagnóstico), AA-ENG-PLAN-001 (plano) e AA-ENG-PEND-001 (pendências). Os demais entregáveis do prompt mestre ainda **não** foram produzidos.

## 1. Fontes consultadas

- [REPO] `CLAUDE.md`, `docs/continuidade/CHECKPOINT.md`, `docs/specs/AA-SPEC-GAP-REGISTER.md`, `docs/product/AA-PRODUCT-MODULES-1.0.md`, código em `src/`, migrações em `supabase/migrations/`.
- [WEB, Notion, 17/12/2026] página "ACADEMIA ARCANA — BASE MESTRA DE CONHECIMENTO E ESTADO REAL" (busca por termos; não lida integralmente — 289 mil caracteres).
- **Não consultados nesta sessão:** Google Drive, Matriz V25, Documento Mestre V2.1, Contrato P0 V02, Brand Book, especificação do Grande Átrio V0.2, issues do GitHub. Tudo o que depende deles está marcado [UNKNOWN].

## 2. Linha de base executada (antes de qualquer mudança)

Node 24.24.0, `npm ci` das dependências do próprio projeto (registro npm, gratuito).

| Verificação | Resultado |
|---|---|
| `npm run typecheck` | OK |
| `npm run lint` | OK |
| `npm test` | 327 arquivos / 2351 testes aprovados |
| `npm run test:a11y` | 10 arquivos / 55 testes aprovados |

## 3. Inventário dos 30 módulos (AA-ENG-INV-001 / ROT-001)

Legenda: estado técnico pela leitura do código [REPO]. "Aprovação" vem de `AA-PRODUCT-MODULES-1.0.md` (o mapa oficial no repositório tem **19 módulos**); o que não aparece ali está [UNKNOWN] quanto à aprovação. **Nenhum módulo é VERIFIED/COMPLETE**: QA oficial NOT_RUN.

| # | Módulo | Rota(s) | Estado técnico | Aprovação | Observação |
|---|---|---|---|---|---|
| 01 | Home | `/` | PARTIAL (NOT_TESTED oficialmente) | [UNKNOWN] | Landing gerada; redireciona logado para `/santuario` |
| 02 | Área pública/institucional | `/`, `/experiencia` | PARTIAL | [UNKNOWN] | Sem páginas "Sobre", "Metodologia", "FAQ", "Contato" dedicadas |
| 03 | Autenticação | `/login`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha`, `/auth/callback` | PARTIAL | [UNKNOWN] | Supabase Auth; proxy 307 para rotas privadas; proteção abusiva (hCaptcha #850) não incorporada |
| 04 | Grande Átrio | — | MISSING | [UNKNOWN] | Só citado na landing; especificação V0.2 / CA-01…22 não encontrada no repositório |
| 05 | Santuário | `/santuario` | PARTIAL | IMPLEMENTADO | Dados reais via repositório Supabase |
| 06 | Academia | `/academia` | PARTIAL | IMPLEMENTADO COMO PORTAL | Liga às ferramentas de estudo abaixo |
| 07 | Biblioteca Arcana | — | MISSING | [UNKNOWN] | Só aparece como texto/rótulo em componentes |
| 08 | Grimórios | `/grimorios` | PARTIAL | IMPLEMENTADO | CAS AA-008 em produção |
| 09 | Workspace | `/workspace` | PARTIAL | IMPLEMENTADO | `renamePage` sem CAS e sem chamador |
| 10 | Cronograma | `/cronograma` | PARTIAL | IMPLEMENTADO | Integração Outlook opcional |
| 11 | Missões | `/missoes` | PARTIAL | IMPLEMENTADO BÁSICO | |
| 12 | Foco | `/foco` | PARTIAL | IMPLEMENTADO | |
| 13 | Prática | `/pratica` | PARTIAL | IMPLEMENTADO V1 | Evidência objetiva P1.5 |
| 14 | Roteiro de Estudos | `/roteiro-estudo` | PARTIAL | [UNKNOWN] (não está no mapa de 19) | Alcançável pela Academia |
| 15 | Comparação de Conceitos | `/comparar-conceitos` | PARTIAL | [UNKNOWN] | Alcançável pela Academia |
| 16 | Lacunas de Aprendizagem | `/lacunas-estudo` | PARTIAL | [UNKNOWN] | Alcançável pela Academia |
| 17 | Ordenar Estudo | `/ordenar-estudo` | PARTIAL | [UNKNOWN] | Alcançável pela Academia |
| 18 | Revisões | `/revisoes`, `/sessao-revisao` | PARTIAL | [UNKNOWN] | |
| 19 | Estatísticas | `/estatisticas` | PARTIAL | IMPLEMENTADO V1 | Leitura derivada; sem série histórica (GAP-F1-10) |
| 20 | Mestre Arcano | painel no Santuário + `/api/agent/mestre-arcano` | BLOCKED-COST / HOLD | IMPLEMENTADO TECNICAMENTE | Depende de provedor de IA (chave paga proibida); AA-011 HOLD |
| 21 | Cursos e Trilhas | — | MISSING | [UNKNOWN] | Não há domínio nem tabela |
| 22 | Conquistas | `/conquistas`, `/streak` | PARTIAL | IMPLEMENTADO BÁSICO | |
| 23 | Perfil | `/perfil`, `/personalizar` | PARTIAL | IMPLEMENTADO BÁSICO | |
| 24 | Notificações | — | MISSING | [UNKNOWN] | GAP-F1-09: sem domínio, tabela, fila ou worker |
| 25 | Configurações | `/configuracoes` | PARTIAL (lote 1 abaixo) | IMPLEMENTADO BÁSICO | Sem gestão de sessões, idioma ou fuso |
| 26 | Ajuda e Suporte | `/feedback` (órfã) | PARTIAL / BLOCKED | [UNKNOWN] | Rota sem nenhum link; retenção não ratificada (GAP-PRIV-588) |
| 27 | Administração | — | MISSING / BLOCKED | [UNKNOWN] | Nenhuma rota ou papel admin no código; DEP-C17-01…08 sem decisores (#595) |
| 28 | Páginas legais | `/privacidade`, `/termos` | PARTIAL | candidatas (AA-015) | Textos jurídicos sem validação competente registrada |
| 29 | Páginas de sistema | `not-found.tsx`, `error.tsx` | PARTIAL | — | Sem página 403 dedicada |
| 30 | Navegação global | `src/config/navigation.ts`, barra lateral, dock móvel | PARTIAL | — | 16 destinos no menu; ver achados D-03/D-04 |

Rotas extras fora dos 30 módulos: `/amigos` (SUPERFÍCIE PREPARADA; função real pendente), `/turmas`, `/turmas/[id]` (turmas/mentorias com migrações de 06–07/12), `/integracoes` e subpáginas, `/design-system/**` e `/c96-preview` (páginas internas, `noindex`, várias exigem sessão).

## 4. Diagnóstico (AA-ENG-DIAG-001)

| ID | Prioridade | Achado | Evidência |
|---|---|---|---|
| D-01 | — (informativo) | Nenhum link interno literal aponta para rota inexistente | varredura de `href`/`redirect`/`router.push` e de objetos `href:` em `src/` [REPO, 17/12/2026] |
| D-02 | — (informativo) | Botões sem ação só existem nas provas internas `/design-system/proofs` | `ProofShowcase.tsx` [REPO] |
| D-03 | P2 | `/configuracoes` dizia "Nenhuma alteração de senha… neste painel ilustrativo", embora a troca de senha exista em `/redefinir-senha` | **corrigido no lote 1** |
| D-04 | P2 | Na mesma tela, o cartão do Asana ficava fora da seção `#integracoes` (o atalho "Integrações" não o alcançava) e a central `/integracoes` não tinha link na interface; como só ela leva a `/integracoes/trello`, `/integracoes/notion` e `/integracoes/microsoft-sharepoint`, essas três ficavam inalcançáveis | **corrigido no lote 1** (Asana dentro da seção + link para `/integracoes`) |
| D-05 | P2 / BLOCKED | `/feedback` não tem nenhum link; coleta nome e e-mail e a retenção não está ratificada (GAP-PRIV-588) | não ligado de propósito |
| D-06 | P3 | Rotas privadas fora da lista do proxy (`/comparar-conceitos`, `/lacunas-estudo`, `/ordenar-estudo`, `/revisoes`, `/roteiro-estudo`, `/sessao-revisao`) dependem só da proteção da própria página. Hoje funciona (não têm `loading.tsx`), mas é defesa em profundidade a menos | `src/lib/security/private-routes.ts` |
| D-07 | — (corrigir registro) | A pendência "AA-008: nova tentativa depois de conflito apaga o aviso" do checkpoint de 05/12 **já está corrigida** no `main` (estado `conflictOpen`, PR #920) | `src/components/workspace/PageEditor.tsx` [REPO] |
| D-08 | P3 | Classes CSS ainda sem estilo (lista do checkpoint de 15/12) | checkpoint |
| D-09 | [UNKNOWN] | Se a produção exige reautenticação para trocar senha ("secure password change" do Supabase), o fluxo `/redefinir-senha` mostra erro genérico | configuração do painel Supabase não conferida |

## 5. Lote 1 executado — "Configurações sem becos sem saída"

- **Arquivos:** `src/app/configuracoes/page.tsx`, `src/app/configuracoes/page.test.tsx`, `src/app/arcana-visual-approved.css`.
- **Mudança:** cartão Segurança com link real "Alterar senha" → `/redefinir-senha` (rota já existente, exige sessão); cartão Asana movido para dentro da seção Integrações; novo link "Ver todas as integrações" → `/integracoes`; CSS para empilhar dois cartões na mesma seção.
- **Sem:** banco, migração, API, dependência nova, credencial ou custo.
- **Testes (TDD):** 2 testes novos falharam antes da correção e passaram depois.
- **Verificação completa depois da mudança:** typecheck OK; lint OK; `npm test` 327 arquivos / 2353 testes OK; `npm run test:a11y` 10 / 55 OK; `npm run build` OK (ambiente limpo, valores públicos **sintéticos**, guarda P0 #536 PASS).
- **Não executado:** `npm run test:e2e` e conferência visual em navegador (a tela exige sessão); ficam para a CI e para a Fundadora.
- **Rollback:** descartar as alterações dos 3 arquivos (nada foi gravado no GitHub).

## 6. Plano priorizado (AA-ENG-PLAN-001) — cada item exige autorização própria

1. **Lote 1 → PR em rascunho** `[DRAFT/NO-GO]` (precisa de autorização para commit/push/PR).
2. P3 — incluir as 6 rotas de D-06 em `PRIVATE_ROUTE_PREFIXES` com teste (defesa em profundidade, sem efeito visível).
3. P2 — conferir no painel do Supabase a opção de troca segura de senha (D-09), só leitura.
4. P2 — decidir GAP-PRIV-588; só então oferecer `/feedback` em "Ajuda".
5. Módulos MISSING (Grande Átrio, Biblioteca, Notificações, Cursos/Trilhas, Administração, Ajuda): **não implementar** sem a especificação aprovada estar no repositório ou ser enviada (Grande Átrio V0.2 CA-01…22, mapa de 13 destinos da Academia, 6 ambientes do Admin). Administração depende ainda de #595.
6. P3 — classes CSS sem estilo (D-08), após definição da paleta oficial.

## 7. Bloqueios e estados preservados (AA-ENG-PEND-001)

Preservados sem alteração: DRAFT/NO-GO, QA NOT_RUN, #536 P0, #594 e #595 OPEN/STOP, AA-011 HOLD, TAR-17 BLOCKED, EMG-04 HOLD, EMG-05 UNVERIFIED, APR-07. Mestre Arcano com provedor pago: BLOCKED-COST.

## 8. Progresso (com denominador conhecido)

- **Documental:** 5 de 21 entregáveis do prompt mestre com primeira versão neste arquivo (INV, ROT, DIAG, PLAN, PEND).
- **Implementação:** 2 de 9 achados do diagnóstico corrigidos localmente (D-03, D-04); 1 era registro desatualizado (D-07).
- **Validação oficial:** 0 de 30 módulos VERIFIED (QA NOT_RUN).
