# Checkpoint de continuidade — Academia Arcana

> DRAFT/NO-GO · QA NOT_RUN. Atualize ao fim de cada lote. Registre só o que foi comprovado.

## Último checkpoint: 04/12/2026

**`main`:** `ba94713` (PR #884, merge em 04/12/2026) [REPO, GitHub, verificado em 04/12/2026].
**Produção (Render, plano Free):** deploy ativo do commit `b4f5eb3` (01/11/2026, manual), 32 commits atrás do `main`. Deploy automático desligado. [WEB, conector Render, verificado em 04/12/2026]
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

### Autorizações registradas
- 04/12/2026: "GO LOTE 1" — preparar `CLAUDE.md` e este checkpoint via PR draft; conferência só de leitura das chaves pagas. AA-007 excluída deste lote (segue em outra frente).
- 04/12/2026: "autorizado o que for mais recomendado" — Lote 1-B executado: suspensão das 3 prévias do Render.
- 04/12/2026: "Os dois" — merge deste PR e passo a passo para alinhar o build do painel do Render ao `render.yaml`.
  - Executado: PR #884 incorporada ao `main` (squash, `ba94713`), após os 6 checks obrigatórios passarem [REPO, GitHub, 04/12/2026].
  - Executado: passo a passo do Render enviado à Fundadora; alteração no painel ainda não confirmada [UNKNOWN].
- 04/12/2026: "Autorizo o PR draft" — PR em rascunho só com a atualização deste checkpoint.

### Testes realmente executados nesta sessão
- Nenhum teste local. Na PR #884, os 6 checks obrigatórios (Quality Gate, Secret scan, CodeQL JS/TS, CodeQL Actions, Database Tests, Dependency Review) passaram no commit `89034de` [REPO, GitHub, 04/12/2026].

### Próximo passo elegível
- Conferência manual, pela Fundadora, dos nomes das chaves pagas no painel do Render (sem valores).
- Confirmar que a Fundadora acrescentou `node scripts/security/assert-build-secret-isolation-536.cjs && ` ao início do Build Command no painel do Render, sem deploy manual.
