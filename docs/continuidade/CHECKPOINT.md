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

## Lote AA-010 — erros acessíveis no acesso (04/12/2026)

**Base:** `main` em `a3f6138` [REPO, verificado em 04/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos. AA-010 continua HOLD na Matriz V25 até QA oficial.
**Autorização:** 04/12/2026, a Fundadora escolheu "GO: PR em rascunho AA-010" (commit, push e PR draft). Não cobre merge nem deploy.
**Escopo:** formulário único de acesso (`/login`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha`). Sem banco, sem migração, sem dependência nova, custo R$ 0.

### O que mudou
- `src/components/auth/AuthForm.tsx`: validação no navegador antes de chamar o Supabase (e-mail vazio ou malformado, senha vazia no login, senha curta e confirmação diferente); erro escrito embaixo do campo certo e ligado a ele (`aria-describedby`); só o campo com problema fica `aria-invalid`; foco vai para o primeiro campo a corrigir; resumo em `role="alert"`; sucesso em `role="status"`; regra "pelo menos 8 caracteres" visível antes de digitar (WCAG 3.3.2); "Mostrar senha" com `aria-controls`; espaços em volta do e-mail removidos. Erro do servidor continua genérico (sem revelar se a conta existe).
- `src/app/arcana-visual-approved.css`: estilos de dica, erro por campo e campo inválido, na paleta aprovada.
- `src/components/auth/AuthForm.test.tsx`: 8 testes novos; 6 asserções ajustadas à nova semântica (nenhum teste removido).
- `package.json`: `AuthForm.test.tsx` incluído em `npm run test:a11y`.

### Testes realmente executados (local, Node 24.23.0, npm 11.19.1) [EXEC, 04/12/2026]
- `npm run typecheck` e `npm run lint`: sem erros.
- `npm test`: 311 arquivos, 2087 testes, todos passaram. `npm run test:a11y`: 9 arquivos, 41 testes, todos passaram.
- Conferência visual em `next dev` com variáveis sintéticas (sem Supabase real): capturas em `/mnt/project-files/aa-010/`.
- Não executados localmente: `npm run build` e `npm run test:e2e` (a cargo da CI da PR).

### Pendências
- Revisão da Fundadora e QA oficial; merge e deploy exigem autorização específica.
- PRs antigas #849 e #850 (CAPTCHA, NO-GO) também alteram `AuthForm.tsx`; se retomadas, precisarão de rebase.
