# Checkpoint de continuidade — Academia Arcana

> DRAFT/NO-GO · QA NOT_RUN. Atualize ao fim de cada lote. Registre só o que foi comprovado.

## Último checkpoint: 04/12/2026

**`main`:** `436b5ef` (PR #887, merge em 04/12/2026) [REPO, GitHub, verificado em 04/12/2026].
**Produção (Render, plano Free):** deploy ativo do commit `b4f5eb3` (01/11/2026, manual), 36 commits atrás do `main` (`git rev-list --count b4f5eb3..436b5ef`). Deploy automático desligado. [WEB, conector Render, verificado em 04/12/2026]
**Supabase:** projeto principal hibernado por inatividade (plano Free); projeto de laboratório inativo. [WEB, conector Supabase, verificado em 04/12/2026]

### Frentes abertas
| Frente | Estado | Onde |
|---|---|---|
| AA-007 (logout único + `attemptId`, rascunhos) | Código em preparo em outra frente, com especificação integrada aprovada | thread "Mapear estado real da Academia Arcana" |
| AA-015 (`/privacidade`, `/termos`) | Rotas candidatas incorporadas ao `main` pela PR #883 (`fcf40ab`); produção não atualizada | PR #883 |
| AA-001/002/003/005 | UNKNOWN (limites de API) | — |
| Lacunas técnicas | 23 registradas | `docs/specs/AA-SPEC-GAP-REGISTER.md` |

### Riscos registrados (04/12/2026)
- 3 prévias no Render (PRs #850, #854, #863) tinham deploy automático ligado. **Suspensas em 04/12/2026** (reversível com *Resume* no painel); configurações e variáveis preservadas.
- Comando de build no painel do Render difere do `render.yaml` (não chama `assert-build-secret-isolation-536.cjs` antes do `npm ci`).
- Chaves de APIs pagas previstas (`OPENAI_API_KEY`, `PARALLEL_API_KEY`, `EXA_API_KEY`): BLOCKED-COST até confirmar que estão vazias. O conector do Render não expõe as variáveis; conferência manual pendente.
- PR #863 (PostHog) exige avaliação LGPD antes de qualquer uso.

### Decisões registradas
- 04/12/2026 — Hospedagem: manter o Render no plano Free (R$ 0) por enquanto. Quando houver hospedagem paga, ela deve cobrar em real; candidata principal: Square Cloud (brasileira, painel em português, guia oficial de Next.js, plano Hobby R$ 12,49/mês) [WEB, docs.squarecloud.app, 04/12/2026]; reserva: Cloud Brasil (a partir de R$ 25/mês, Pix) [WEB, cloudbrasil.tec.br, 04/12/2026]. Antes de contratar: confirmar domínio próprio no plano escolhido (na Square Cloud aparece só a partir do Standard). Também avaliada: dado.cloud (brasileira, cobra em real, roda Next.js como servidor Node). Tem plano Grátis permanente (R$ 0), mas só no endereço `.dadocloud.dev`, sem banco e com até 2 visitantes simultâneos por aplicação; domínio próprio só a partir do Startup (R$ 29,90/mês) [WEB, dado.cloud/blog/deploy-nextjs-no-brasil, valores de 30/10/2026, conferido em 04/12/2026]. O grátis serve para teste, não para produção; a dado.cloud é outra candidata para a fase paga, a decidir pela Fundadora. Supabase segue separado (grátis hoje; plano pago é em dólar). Migração e contratação exigem autorização própria.

### Autorizações registradas
- 04/12/2026: "GO LOTE 1" — preparar `CLAUDE.md` e este checkpoint via PR draft; conferência só de leitura das chaves pagas. AA-007 excluída deste lote (segue em outra frente).
- 04/12/2026: "autorizado o que for mais recomendado" — Lote 1-B executado: suspensão das 3 prévias do Render.
- 04/12/2026: "Os dois" — merge deste PR e passo a passo para alinhar o build do painel do Render ao `render.yaml`.
  - Executado: PR #884 incorporada ao `main` (squash, `ba94713`), após os 6 checks obrigatórios passarem [REPO, GitHub, 04/12/2026]. Arquivos: `CLAUDE.md` (novo) e `docs/continuidade/CHECKPOINT.md` (novo).
  - Executado: passo a passo do Render enviado à Fundadora; alteração no painel ainda não confirmada [UNKNOWN].
- 04/12/2026: "Autorizo o PR draft" — PR em rascunho só com a atualização deste checkpoint.
  - Executado: PR #886 incorporada ao `main` (squash, `a3f6138`) após a escolha "Merge do PR 886" e os 6 checks obrigatórios passarem [REPO, GitHub, 04/12/2026].
- 04/12/2026: "Aprovado" — PR em rascunho registrando a decisão de hospedagem neste checkpoint.

### Testes realmente executados nesta sessão
- Nenhum teste local. Na PR #884, os 6 checks obrigatórios (Quality Gate, Secret scan, CodeQL JS/TS, CodeQL Actions, Database Tests, Dependency Review) passaram no commit `89034de` [REPO, GitHub, 04/12/2026].

### Próximo passo elegível
- Conferência manual, pela Fundadora, dos nomes das chaves pagas no painel do Render (sem valores).
- Antes de acrescentar `node scripts/security/assert-build-secret-isolation-536.cjs && ` ao Build Command do Render: o script interrompe o build se houver variável com nome de credencial preenchida (ex.: `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `*_TOKEN`, `*_SECRET`). Primeiro conferir, só pelos nomes, quais estão preenchidas; com alguma preenchida, o próximo deploy falharia. Sem deploy automático, salvar o comando não afeta a produção atual.

## Registro de lote: 04/12/2026 (revisão das PRs #885 e #887)

**`main` antes deste registro:** `436b5ef` (PR #887 incorporada em 04/12/2026, 23:06 UTC, por outra frente) [REPO, GitHub, verificado em 04/12/2026]. A migração `supabase/migrations/20261204210000_workspace_page_revision_cas.sql` está no `main`. Aplicação no Supabase: não feita por esta sessão; existência de aplicação automática a partir do `main`: [UNKNOWN].

### Autorizações
- 04/12/2026: "Revisar #885 e #887" — revisão só de leitura.
- 04/12/2026: "todos nessa ordem" — (a) rodar testes para confirmar o defeito suspeito da #885; (b) ajustes da #887; (c) este registro por PR draft.

### Resultados
- **#887 (AA-008):** desenho correto (UPDATE condicional atômico; mover página não gera conflito falso). Ajustes entregues na PR draft **#890** (base `main`): aviso de conflito persistente durante a edição; "Adicionar bloco" durante um salvamento não reabilita o botão Salvar (evita conflito falso); aviso aponta para o botão de baixar o texto (.txt); migração documenta que deve ser aplicada **antes** do código novo [REPO, 04/12/2026].
- **#885 (AA-007)**, testada no head `4d892bd` (o head mudou depois para `2dc7e40`, não testado):
  - Suspeita "Sair bloqueado depois de salvar": **não confirmada** (teste de reprodução passou; a saída segue disponível) [REPO, teste local, 04/12/2026].
  - **Confirmado:** sem identificação da sessão, os dois botões de saída ficam desativados [REPO, teste local, 04/12/2026].
  - **Confirmado:** com sessão expirada (`not_authenticated`), aparece "Não foi possível confirmar a saída", não há ida ao login e nova tentativa na mesma aba fica bloqueada [REPO, teste local, 04/12/2026].
  - Pendências de revisão (não testadas): atrito da revisão em toda saída comum; dois botões com a mesma ação; escopo misturado (CSS, prática, revalidações); conflito com o `PageEditor.tsx` do AA-008 já no `main`.

### Testes realmente executados (local, Node 24, fora do ambiente fixo)
- #885 (`4d892bd`): 11 arquivos ligados a logout/rascunhos/editor, 111 testes passaram; 3 testes temporários de reprodução (descartados, não gravados).
- #887 (`113b2c0`, conteúdo igual ao `436b5ef`) + ajustes da #890: `npm run typecheck` ok; `npm run lint` ok; `npm test` 312 arquivos / 2099 testes ok; `npm run test:a11y` 8 arquivos / 19 testes ok. Os 2 testes novos falham sem o ajuste. `npm run build` e `npm run test:e2e`: não executados, ficam a cargo da CI.

### Próximo passo elegível
- Decidir merge da #890 após a CI.
- Antes de qualquer deploy do `main` atual: aplicar a migração do AA-008 no Supabase (exige autorização própria; projeto principal hibernado) ou o salvamento de páginas falhará.
- #885: corrigir saída com sessão expirada/sem identificação (levar ao login), adaptar ao AA-008 no `main` e revisar de novo.
