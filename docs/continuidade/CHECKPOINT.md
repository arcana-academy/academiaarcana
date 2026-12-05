# Checkpoint de continuidade — Academia Arcana

> DRAFT/NO-GO · QA NOT_RUN. Atualize ao fim de cada lote. Registre só o que foi comprovado.

## Último checkpoint: 04/12/2026

**`main`:** `436b5ef` (PR #887, merge em 04/12/2026) [REPO, GitHub, verificado em 04/12/2026].
**Produção (Render, plano Free):** deploy ativo do commit `b4f5eb3` (01/11/2026, manual), 36 commits atrás do `main` (`git rev-list --count b4f5eb3..436b5ef`). Deploy automático desligado. [WEB, conector Render, verificado em 04/12/2026]
**Supabase:** projeto principal retomado pela Fundadora em 04/12/2026 (estava hibernado por inatividade, plano Free) e com a migração AA-008 aplicada (ver lote AA-008 abaixo); projeto de laboratório inativo. Como o plano Free hiberna após inatividade, confira o estado antes de usar. [WEB, conector Supabase, verificado em 04/12/2026]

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

---

## Lote AA-008 — versão da página (CAS) · 04/12/2026

**`main`:** `436b5ef` (PR #887, squash, 04/12/2026 23:06 UTC) [REPO, GitHub, verificado em 04/12/2026].

### O que mudou
- Salvar uma página do Workspace agora envia a versão que o editor abriu (`expectedRevision`). Se outra aba salvou antes, o salvamento é recusado como conflito e o rascunho fica preservado na tela.
- Arquivos: `src/domains/learning/workspace.ts`, `src/infrastructure/supabase/workspace/page-repository.ts`, `src/app/workspace/actions.ts`, `src/components/workspace/{PageEditor,Workspace,WorkspaceShell}.tsx`, migração `supabase/migrations/20261204210000_workspace_page_revision_cas.sql` e testes (novo `PageEditor.cas.test.tsx`).

### Ações externas (na ordem)
1. Supabase produção: a Fundadora retomou o projeto hibernado e rodou a migração no SQL Editor ("Success. No rows returned"). Conferido por consulta só de leitura: coluna `pages.revision bigint not null default 0`, constraint `pages_revision_non_negative`, função com `search_path=''` sem EXECUTE para `anon`/`authenticated`, gatilho `pages_revision_guard` ativo; tabela `pages` com 0 linhas [WEB, conector Supabase, 04/12/2026]. A migração não ficou no histórico de migrações do Supabase (aplicada manualmente).
2. GitHub: PR #887 marcada como pronta; 24 avisos automáticos de bots (DeepSource e Sourcery) resolvidos com autorização da Fundadora; 1 corrigido (teste passa a verificar `select("*")`, commit `113b2c0`); merge por squash.
3. O cabeçalho "STATUS: DRAFT / NO-GO" dentro do arquivo da migração é o estado do projeto, que continua DRAFT/NO-GO e QA NOT_RUN; ele não diz que a migração deixou de ser aplicada.
4. Render: **nenhum deploy**. Produção segue no commit `b4f5eb3`, que não usa `revision` e continua salvando normalmente.

### Autorizações registradas
- 04/12/2026: cartão "Aplicar migração e depois o merge".
- 04/12/2026: cartões "Sim, resolver avisos e fazer merge" (19 avisos DeepSource) e "Sim, resolver e fazer merge" (5 comentários Sourcery).
- 04/12/2026: cartão "Sim, abrir PR do checkpoint" — PR em rascunho só com este registro.

### Testes realmente executados
- Local: Vitest das partes alteradas (incluindo 44 testes de `workspace-repositories.test.ts` após o ajuste final) — passou. Gatilho testado em Postgres 16 local (salvamento desatualizado afeta 0 linhas; revisão enviada pelo cliente é ignorada) — passou.
- CI: os 6 checks obrigatórios passaram no commit `113b2c0` [REPO, GitHub, 04/12/2026]. DeepSource: JavaScript segue vermelho por problemas antigos fora do diff (não obrigatório).
- QA oficial: NOT_RUN. Nenhum teste em produção.

### Pendências
- PR #885 (AA-007) vai conflitar com a `main` em `PageEditor.tsx`; resolução pronta em `aa-008/AA-008-RESOLUCAO-CONFLITO-PR885-PageEditor.patch` (pasta de arquivos do projeto Claude).
- `WorkspaceService.renamePage` ainda grava sem verificar versão; hoje não tem chamador na interface.
- O próximo deploy no Render levará a CAS para produção; o banco já está pronto.
