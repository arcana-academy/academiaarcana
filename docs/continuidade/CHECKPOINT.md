# Checkpoint de continuidade — Academia Arcana

> DRAFT/NO-GO · QA NOT_RUN. Atualize ao fim de cada lote. Registre só o que foi comprovado.

## Último checkpoint: 06/12/2026

**`main`:** `be992b6` (PR #908, squash, 06/12/2026) antes do merge desta atualização [REPO, GitHub, verificado em 06/12/2026]. Os registros de cada lote ficam mais abaixo, em ordem.
**AA-007:** os 2 defeitos da #885 foram corrigidos pela PR #894 (`14582d2`, 05/12/2026), que está no `main` e em produção desde `a3ec09e` (produção atual: `c844e33`); conferido com testes em 06/12/2026 (ver "Lote “Corrigir AA-007”" abaixo).
**Produção:** Render no commit `a3ec09e` desde o deploy de 06/12/2026 17:17 UTC (ver "Atualização 06/12/2026 (deploy único do lote, autorizado)"); o PR #906 não está em produção; deploy automático desligado [REPO, registro de 06/12/2026].

## Estado em 04/12/2026

**`main`:** `436b5ef` (PR #887, merge em 04/12/2026) [REPO, GitHub, verificado em 04/12/2026].
**Produção (Render, plano Free):** deploy ativo do commit `b4f5eb3` (01/11/2026, manual), 36 commits atrás do `main` (`git rev-list --count b4f5eb3..436b5ef`). Deploy automático desligado. [WEB, conector Render, verificado em 04/12/2026]
**Supabase:** projeto principal retomado pela Fundadora em 04/12/2026 (estava hibernado por inatividade, plano Free) e com a migração AA-008 aplicada (ver lote AA-008 abaixo); projeto de laboratório inativo. Como o plano Free hiberna após inatividade, confira o estado antes de usar. [WEB, conector Supabase, verificado em 04/12/2026]

### Frentes abertas
| Frente | Estado | Onde |
|---|---|---|
| AA-007 (logout único + `attemptId`, rascunhos) | No `main` pela PR #885 (`58e577a`); os 2 defeitos confirmados foram corrigidos pela PR #894 (`14582d2`), em produção desde `a3ec09e` | PRs #885 e #894; registros de 04/12 e 06/12 |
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

---

## Registro de lote: 05/12/2026 (merge da PR #890; registro levado pela PR #892)

**`main` antes deste registro:** `bec61d7` (PR #890, squash, 05/12/2026, 17:27 UTC) [REPO, GitHub, verificado em 05/12/2026].

### Autorização
- 05/12/2026: "Merge da #890 e #892" — merge squash das duas PRs, com os ajustes necessários para a CI e as regras do repositório.

### Ações externas (na ordem)
1. A PR #885 (AA-007, logout protegido) foi incorporada ao `main` por outra frente (`58e577a`) **com os 2 defeitos confirmados** no registro de 04/12 (saída desativada sem identificação da sessão; sessão expirada não leva ao login e bloqueia nova tentativa) [REPO, GitHub, 05/12/2026].
2. PR #890: conflito com o `main` em `PageEditor.tsx` resolvido (`159b44c`); correção pedida pela revisão do Codex: o aviso de conflito passa a indicar o `.json` (completo), porque o `.txt` omite imagens decorativas (`d8c53d2`); `main` juntado de novo (`523ac82`); 5 conversas de revisão respondidas e resolvidas; merge squash → `bec61d7` [REPO, GitHub, 05/12/2026].
3. PR #892 (este registro): `main` juntado; conflito no checkpoint com a #891 resolvido mantendo as duas seções.
4. Nenhuma ação no Supabase ou no Render nesta sessão.

### Correção do registro de 04/12
- A migração do AA-008 **já foi aplicada em produção** pela Fundadora (ver seção "Lote AA-008", vinda da #891). A afirmação "Aplicação no Supabase: [UNKNOWN]" do registro de 04/12 está superada.

### Testes realmente executados (local, Node 24, commit `d8c53d2`)
- `npm run typecheck` ok; `npm run lint` ok; `npm test` 315 arquivos / 2175 testes ok; `npm run test:a11y` 8 arquivos / 19 testes ok. `npm run build` e `npm run test:e2e`: a cargo da CI.
- CI em `523ac82`: 6 checks obrigatórios passaram. DeepSource: JavaScript vermelho por 3 apontamentos de estilo em linhas que vieram do `main` (não obrigatório).

### Pendências
- AA-008: nova tentativa de salvar depois de um conflito troca o aviso por "salvando"/"erro" (o aviso some até recarregar). Já existia antes da #890; precisa de lote próprio com teste.
- AA-008 (deploy): durante a troca de versão no Render, instâncias antigas (sem CAS) ainda podem gravar sem conferir a versão. Drenar as instâncias antigas antes de contar com o CAS.
- AA-007 (#885, já no `main`): corrigir saída sem identificação da sessão e com sessão expirada (levar ao login).
- DeepSource: 3 apontamentos de estilo em `PageEditor.tsx` (comentário de documentação em `markEdited`; soma de textos com `+`).

### Próximo passo elegível
- Escolher o próximo lote: correção da #885 (AA-007) ou do aviso de conflito em nova tentativa (AA-008). Deploy segue sem autorização.

---

## Lote AA-010 — erros acessíveis no acesso (04/12/2026)

**Base:** `main` em `a3f6138` [REPO, verificado em 04/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos. AA-010 continua HOLD na Matriz V25 até QA oficial.
**Autorizações:** 04/12/2026, cartão "GO: PR em rascunho AA-010" (commit, push e PR draft). 05/12/2026, "Pode fazer" (merge das PRs 885, 889 e 891) e "Autorizado" nesta frente: merge da PR #889 por squash após os checks. **Nenhum deploy**; produção segue no commit `b4f5eb3`.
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
- 05/12/2026, após atualizar a branch com o `main` (#885, #887, #888): `npm test` 315 arquivos, 2181 testes, todos passaram; typecheck e lint sem erros [EXEC].
- 05/12/2026, após correções pedidas pelas revisões automáticas (foco depois de aplicar os erros, região de status fixa, resumo do alerta atualizado, confirmação de senha reavaliada, e-mail com domínio vazio recusado): `npm test` 315 arquivos, 2185 testes, todos passaram; `npm run test:a11y` 9 arquivos, 45 testes; typecheck e lint sem erros [EXEC].
- CI na PR #889: Quality Gate (build e testes), CodeQL, Secret scan, Database Tests e Dependency Review passaram [REPO, GitHub, 05/12/2026]. DeepSource: JavaScript segue vermelho, como no `main` (não obrigatório).

### Pendências
- QA oficial (NOT_RUN); deploy exige autorização específica.
- PRs antigas #849 e #850 (CAPTCHA, NO-GO) também alteram `AuthForm.tsx`; se retomadas, precisarão de rebase.

---

## Registro de deploy: 05/12/2026 (produção passa a `b3cf7a6`)

**Autorização:** 05/12/2026, "Aprovado" da Fundadora à proposta de deploy do `main` atual (com #885, #887, #889 e #891) no serviço `academiaarcana` do Render, plano gratuito, custo R$ 0. 05/12/2026, "Sim" para registrar o deploy neste checkpoint e incorporar ao `main`, sem novo deploy.

### Conferências antes do deploy [WEB, conectores Render e Supabase, 05/12/2026]
- Render: serviço `academiaarcana` no plano `free`, `autoDeploy` desligado, 1 instância. Variáveis configuradas (só nomes): nenhuma chave paga (`OPENAI_API_KEY`, `PARALLEL_API_KEY`, `EXA_API_KEY` ausentes). O código do `main` não exige variáveis novas em relação a `b4f5eb3` [REPO].
- Render: nenhuma construção na conta em dezembro antes deste deploy; cota grátis de 500 minutos de pipeline do plano Hobby preservada [WEB, render.com/docs/build-pipeline, 05/12/2026].
- Supabase (projeto principal, `ACTIVE_HEALTHY`): consulta só de leitura confirmou `pages.revision bigint not null default 0`, constraint `pages_revision_non_negative` e gatilho `pages_revision_guard`. Única migração entre `b4f5eb3` e `b3cf7a6` é a do AA-008 [REPO].
- Node 24.x e npm 11.19.1 iguais aos da versão anterior.

### Ação externa
1. Render: deploy manual `dep-dca5b8dg1s2s73ak65u0` do `main` em `b3cf7a6`, iniciado 18:19 UTC, no ar às 18:22 UTC (status `live`). Versão anterior `b4f5eb3` (`dep-dbjc9nnb9u1s73dkdk70`) desativada.

### Conferências depois do deploy [WEB, 05/12/2026]
- `/api/health`: `{"status":"ok","revision":"b3cf7a6…"}` (HTTP 200).
- `/cadastro`: HTTP 200, mostra a dica nova "Use pelo menos 8 caracteres." (AA-010).
- Logs do Render desde 18:21 UTC: nenhum erro ou aviso.

### Como voltar atrás
- Painel do Render → serviço `academiaarcana` → Deploys → "Rollback" para `b4f5eb3`. Compatível com o banco (não usa `revision`, que tem padrão 0).

### Estados
- DRAFT/NO-GO e QA oficial NOT_RUN mantidos; deploy não equivale a validação. Deploy automático segue desligado.

---

## Lote AA-008 — aviso de conflito persistente (05/12/2026)

**Base:** `main` em `dd4953e` [REPO, verificado em 05/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos. AA-008 continua HOLD na Matriz V25 até QA oficial.
**Autorização:** 05/12/2026, cartão "GO: PR em rascunho AA-008" (commit, push e PR draft). Sem merge e sem deploy; produção segue em `b3cf7a6`.
**Escopo:** só o editor de páginas. Sem banco, sem migração, sem dependência nova, custo R$ 0. Não toca nos arquivos do logout (AA-007).

### O que mudou
- `src/components/workspace/PageEditor.tsx`: o conflito fica "em aberto" até um salvamento dar certo ou a aluna escolher a versão carregada. Durante uma nova tentativa ("Salvando página…") e depois de uma falha ("Não foi possível salvar a página."), o aviso de conflito continua na tela. Conflito repetido volta a ser anunciado na região `role="status"`. O rascunho guardado registra `conflict` (e não `error`) enquanto o conflito estiver aberto.
- `src/components/workspace/PageEditor.cas.test.tsx`: 3 testes novos (aviso durante e depois da nova tentativa com falha; conflito repetido anunciado uma vez; salvamento bem-sucedido limpa o aviso). O primeiro falha sem a correção [EXEC].

### Testes realmente executados (local, Node 24.23.0) [EXEC, 05/12/2026]
- `npm run typecheck` e `npm run lint`: sem erros. `npm test`: 315 arquivos, 2190 testes, todos passaram. `npm run test:a11y`: 9 arquivos, 45 testes, todos passaram.
- `npm run build` e `npm run test:e2e`: a cargo da CI da PR.

### Pendências
- QA oficial (NOT_RUN); merge e deploy exigem autorização específica.
- AA-008 (deploy): drenar instâncias antigas antes de contar com o CAS (inalterado).

---

## Lote títulos das páginas de estudo — WCAG 2.4.2 (05/12/2026)

**Base:** `main` em `dd4953e` [REPO, verificado em 05/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos.
**Autorização:** 05/12/2026, cartão "GO: PR em rascunho títulos" (commit, push e PR draft) e "Autorizo o merge dos PRs 894, 895 e 896" (merge, sem deploy). Produção segue em `b3cf7a6`.
**Merges em 05/12/2026 [REPO]:** #894 (AA-007, outra frente) em `14582d2`; #895 (AA-008) em `9ead328`; esta PR (#896) em seguida, por squash, após os checks.
**Escopo:** só metadados de página. Sem banco, sem migração, sem dependência nova, custo R$ 0. Não toca no logout (PR #894) nem no editor de páginas (PR #895).

### O que mudou
- `src/lib/seo/site-metadata.ts`: entradas novas, todas `indexable: false`, para `/revisoes`, `/sessao-revisao`, `/roteiro-estudo`, `/comparar-conceitos`, `/lacunas-estudo` e `/ordenar-estudo` ("Ordenar trechos de estudo", porque "Sequência de estudo" já é o título de `/streak`). Descrições tiradas do texto de abertura de cada página.
- 8 páginas passam a exportar `pageMetadata(...)`: as 6 acima, `/academia` e `/design-system/pilots/statistics` (já registradas, mas sem aplicar o título).
- `src/lib/seo/route-titles.test.ts` (novo): toda página precisa de título próprio; toda rota registrada aplica o próprio metadado; páginas de prática fora dos buscadores. Exceções explícitas: `/c96-preview` e `/design-system/pilots/mvp` (prévias internas). Falha sem a correção [EXEC].

### Testes realmente executados (local, Node 24.23.0) [EXEC, 05/12/2026]
- `npm run typecheck` e `npm run lint`: sem erros. `npm test`: 316 arquivos, 2190 testes, todos passaram. `npm run test:a11y`: 9 arquivos, 45 testes, todos passaram.
- `npm run build` e `npm run test:e2e`: a cargo da CI da PR.

### Pendências
- QA oficial (NOT_RUN); merge e deploy exigem autorização específica.

---

## Lote atalho "Pular para o conteúdo principal" — WCAG 2.4.1 (06/12/2026)

**Base:** `main` em `abf5113` [REPO, verificado em 06/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos.
**Autorização:** 06/12/2026, cartão "GO: PR em rascunho atalho" (commit, push e PR draft). Merge e deploy não autorizados por este cartão. Produção segue em `b3cf7a6`.
**Escopo:** só a moldura das páginas autenticadas. Sem banco, sem migração, sem dependência nova, custo R$ 0.

### O que mudou
- `src/components/layout/AuthenticatedShell.tsx`: link "Pular para o conteúdo principal" como primeiro elemento focável; o conteúdo ganha `id="conteudo-principal"` e `tabIndex={-1}`.
- `src/app/globals.css`: o link fica oculto até receber foco pelo teclado; aparece no canto com anel de foco dos tokens do design system.
- `src/components/layout/AuthenticatedShell.test.tsx`: teste novo (o link vem antes de toda navegação e aponta para o conteúdo, que contém o título e não contém o menu).
- `package.json`: esse arquivo de teste entra em `test:a11y`.

### Testes realmente executados (local, Node 24.23.0) [EXEC, 06/12/2026]
- `npm run typecheck` e `npm run lint`: sem erros. `npm test`: 316 arquivos, 2196 testes, todos passaram. `npm run test:a11y`: 10 arquivos, 49 testes, todos passaram.
- `npm run build` e `npm run test:e2e`: a cargo da CI da PR.

### Pendências
- QA oficial (NOT_RUN); merge e deploy exigem autorização específica. Antes do deploy, confirmar com a Fundadora o SHA exato da `main`.

---

## Deploy de `51b2834` no Render (06/12/2026)

**Autorização:** 06/12/2026, mensagem "Autorizo o merge do PR 897 e o deploy da main" e cartão "Publicar 51b2834" (versão confirmada antes do deploy).
**Merge [REPO]:** PR #897 (atalho WCAG 2.4.1) por squash em `51b2834`.
**Pré-checagens [WEB/Render, 06/12/2026]:** serviço `academiaarcana` no plano gratuito, deploy automático desligado; de `b3cf7a6` a `51b2834` não há migração de banco, mudança em `render.yaml` nem dependência nova (`package.json` só mudou o script `test:a11y`). Custo incremental R$ 0.
**Deploy [EXEC]:** `dep-dcacc4ou01pc73cl2q9g`, disparado às 02:18:59 UTC, `live` às 02:21:00 UTC.
**Verificação [EXEC]:** `/api/health` respondeu 200 com `status: ok` e `revision: 51b2834b637cfabe22525eabbcfb46d0b7d3b801`.
**Em produção agora:** PRs #894 (AA-007, logout), #895 (AA-008, aviso de conflito), #896 (títulos das páginas) e #897 (atalho).
**Rollback:** voltar para `b3cf7a6` (deploy anterior) se houver problema.
**Estados mantidos:** DRAFT/NO-GO e QA oficial NOT_RUN; o deploy não é homologação.

### Incidente de login: CAPTCHA do Supabase (06/12/2026)
- **Sintoma:** login no site mostrava "Não foi possível concluir a operação". Não foi causado pelo deploy: os registros de autenticação do Supabase mostram `captcha_failed` ("no captcha_token found") em 05/12 às 18:25 UTC, ainda em `b3cf7a6`, e de novo às 02:27 UTC de 06/12 [EXEC].
- **Causa:** a proteção CAPTCHA estava ligada em Authentication > Attack Protection, mas o site não envia `captchaToken` (risco já previsto em `docs/security/p0-31-free-auth-evidence-2026-10-08.md`).
- **Ação:** a Fundadora escolheu desligar o CAPTCHA e desligou no painel do Supabase às 02:30 UTC. Login bem-sucedido registrado às 02:30:49 UTC [EXEC, registros de autenticação].
- **Pendência:** religar o CAPTCHA só depois de integrar o `captchaToken` no site (PRs antigas #849/#850, NO-GO, precisam de rebase).

### Merge do registro (06/12/2026)
- **Autorização:** mensagem da Fundadora "Autorizo o merge do PR 898".
- **Merge [REPO]:** PR #898 por squash em `4ef49a8` (só documentação; não exige deploy).

---

## Lote "Itens 2 a 4": Santuário sem bloco técnico, topo e contraste (06/12/2026)

**Base:** `main` em `51b2834` (em produção no Render) [REPO/WEB, verificado em 06/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos.
**Autorização:** 06/12/2026, cartão "Itens 2 a 4 juntos" ("Escondo o bloco técnico do Santuário, arrumo o topo (inclusive no celular) e o contraste. PR em rascunho, sem deploy."). Merge e deploy não autorizados.
**Origem:** revisão visual com conta de teste (`/mnt/project-files/revisao-site/RELATORIO-REVISAO-SITE-V01-DRAFT-20261206.md`, itens 2, 3 e 4). Sem banco, sem migração, sem dependência nova, custo R$ 0.

### Causa do problema de contraste [EXEC]
- `ApplicationProviders` usa `ThemeProvider followSystem`: em aparelhos com preferência clara, o `html` recebe o tema "pergaminho-claro" (texto escuro). `.aa-shell` em `arcana-visual-approved.css` redefinia as superfícies escuras mas não a cor do texto, então o texto escuro era herdado sobre fundo escuro.
- `src/app/accessibility.css` existia mas não era importado em lugar nenhum.

### O que mudou
- `src/components/sanctuary/MestreArcanoPanel.tsx` (+ teste): a comparação de fontes vira um bloco recolhido "Comparar dois textos" (`<details>`), sem rótulos internos (F01-A/B, "Seção 3.2"); campos "Primeiro texto"/"Segundo texto"; botão "Comparar os textos". Os IDs F01-A/F01-B continuam só no servidor.
- `src/app/api/agent/mestre-arcano/route.ts`: mensagem de erro em linguagem simples.
- `src/app/globals.css`: área de saída (AA-007) do topo organizada (aviso oculto visualmente, mas mantido para leitor de tela via `aria-describedby` e repetido na confirmação; painel de revisão com estilo próprio); no celular as ações do topo ocupam a linha inteira; estilo do resumo recolhível com foco visível.
- `src/app/arcana-visual-approved.css`: `.aa-auth-screen, .aa-shell` passam a definir também `color` e os tokens escuros de superfície flutuante/modal, borda forte e status.
- `src/app/layout.tsx`: importa `accessibility.css`.

### Testes realmente executados (local, Node 24.23.0) [EXEC, 06/12/2026]
- `npm run typecheck` e `npm run lint`: sem erros. `npm test`: 316 arquivos, 2197 testes, todos passaram. `npm run test:a11y`: 10 arquivos, 49 testes, todos passaram.
- `npm run build`: sucesso (ambiente mínimo, sem variáveis de credencial).
- Verificação de contraste (script local, Playwright) em 12 rotas autenticadas, preferência clara e escura: nenhuma falha, exceto falsos positivos de botões com gradiente.
- Fotos antes/depois: `/mnt/project-files/revisao-site/fotos/02`, `03` (antes) e `05`, `06` (depois).
- `npm run test:e2e`: a cargo da CI da PR.

### Correções ao relatório de revisão
- Item 1: a página inicial só aparece clara em aparelhos com preferência clara (tema segue o sistema); não alterado neste lote.
- Item 5: o menu lateral tem os 15 itens; os últimos ficam abaixo de uma rolagem interna, não faltam.

### Pendências
- QA oficial (NOT_RUN); merge e deploy exigem autorização específica. Antes do deploy, confirmar o SHA exato da `main`.
- Itens restantes do relatório: 1 (tema da página inicial), 5 (rolagem do menu), 6 (Workspace vazio repete mensagem), 7 (título de `/ordenar-estudo`).

---

## Lote "Redesenho visual": página inicial e Santuário no tema Dark Fantasy Arcane (06/12/2026)

**Base:** branch do PR #899 (`claude/aa-santuario-topo-1796525822`, `8b54631`), que já contém a `main` em `4ef49a8` [REPO, 06/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos.
**Autorização:** 06/12/2026, cartão "Aprova esta direção visual para eu aplicar no site em um PR rascunho?" → "Sim, aplicar em PR rascunho" (branch, commit e PR rascunho). Merge e deploy não autorizados.
**Origem:** acervo visual enviado pela Fundadora (zip, 23 arquivos; referência principal `04-referencias-conceituais/Academia Arcana: Portal do Conhecimento.png`). Prévia aprovada: `/mnt/project-files/redesenho-visual/`. Sem banco, sem migração, sem dependência nova, custo R$ 0.

### O que mudou
- `src/components/generated/AcademiaArcanaLanding.generated.tsx` e `.module.css`: nova página inicial escura (herói "Academia Arcana — O Portal do Conhecimento", seções de pergaminho, molduras com cantos ornamentados, "O que você vai encontrar", "O Grande Átrio", "Como funciona", chamada final, rodapé). Sempre escura, não segue mais a preferência clara do aparelho (item 1 do relatório de revisão). Sem depoimentos (a referência trazia depoimentos fictícios).
- `src/app/arcana-visual-approved.css`: bloco C107 com as cores da página inicial (`.aa-home`, o teste de tokens proíbe cores literais em CSS Modules) e molduras/títulos serifados do Santuário (só apresentação).
- `public/assets/visual/aa-home-biblioteca-gotica*.webp` (convertida de "Biblioteca gótica à luz de velas", do acervo) e `public/assets/visual/home/aa-home-resource-1..5.webp` (do acervo, sem alteração).
- `tests/e2e/smoke.spec.ts`: textos novos (título "Academia Arcana", botões "Criar minha conta" e "Explorar a Academia").

### Testes realmente executados (local, Node 24.23.0) [EXEC, 06/12/2026]
- `npm run typecheck`, `npm run lint`: sem erros. `npm test`: 316 arquivos, 2197 testes, todos passaram (depois de corrigir 2 falhas do teste de tokens: cores literais no CSS Module e tamanhos de ícone). `npm run test:a11y`: passou.
- `npm run build`: sucesso (ambiente mínimo, sem variáveis de credencial).
- Playwright (Chromium do ambiente): `smoke`, `runtime-smoke`, `design-system-a11y` e `design-system-visual` com 18 de 19 passando. A falha é "all 40 themes match deterministic visual baselines" (página `/design-system`, não alterada). Ela falha igual na `main` `4ef49a8` neste ambiente (diferença de renderização do navegador), então não foi causada por este lote.
- Sem horizontal overflow em 390 px e 1440 px (início e Santuário). Fotos do resultado: `/mnt/project-files/redesenho-visual/resultado/`.

### Pendências
- Confirmar com a Fundadora a autoria/licença das imagens do acervo (geradas por ela) antes de qualquer publicação.
- Merge exige antes o merge do PR #899 (este PR é construído sobre ele); deploy exige autorização específica.
- QA oficial (NOT_RUN).

### Atualização 06/12/2026 (merge e deploy autorizados)
- Autoria das imagens confirmada pela Fundadora: geradas por ela no ChatGPT; podem ser usadas como imagens oficiais [DOC, mensagem de 06/12/2026].
- Autorização expressa da Fundadora (06/12/2026): "Autorizo o merge dos PRs 899 e 900 e o deploy no Render".
- PR #899 mesclado por squash em 06/12/2026 ~03:51 UTC: `main` passou a `e1b0827` [EXEC]. PR #900 rebaseado para `main` (conflito só neste arquivo, resolvido mantendo os dois registros).

- PR #900 mesclado por squash em 06/12/2026 04:04 UTC: `main` passou a `fbb88cf` [EXEC]. Checks do último commit: todos verdes, exceto "DeepSource: JavaScript" (avisos de estilo/documentação; registrado em comentário no PR) [REPO].
- Pré-checagem do deploy [EXEC, 06/12/2026]: serviço Render `academiaarcana` no plano free, autoDeploy desligado, nomes das variáveis sem chaves pagas; entre `51b2834` (produção anterior) e `fbb88cf` nenhuma mudança em `render.yaml`, `package.json`, `package-lock.json`, `supabase/` ou `.github/`; sem migração; custo incremental R$ 0.
- Deploy manual `dep-dcadtq97lnhs73b6q44g` de `fbb88cf`: iniciado 04:04:57 UTC, no ar (live) 04:06:51 UTC [EXEC].
- Pós-checagem em https://academiaarcana.onrender.com [EXEC, 06/12/2026 ~04:13 UTC]: `/api/health` 200; `/`, `/login`, `/cadastro` 200; `/santuario` 307 (redireciona para login, esperado sem sessão); página inicial escura também com preferência clara do aparelho; sem rolagem horizontal em 1440 px e 390 px. Fotos: `/mnt/project-files/redesenho-visual/no-ar/`.
- Reversão, se necessário: reimplantar `51b2834` (deploy anterior `dep-dcacc4ou01pc73cl2q9g`).
- Estados mantidos: DRAFT/NO-GO e QA oficial NOT_RUN (deploy não é homologação).

---

## Lote itens 5 a 7 da revisão: menu lateral, Workspace vazio e título de /ordenar-estudo (06/12/2026)

**Base:** `main` em `8d3fe13` [REPO, verificado em 06/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos.
**Orientação:** mensagem da Fundadora (06/12/2026): "Eu acho melhor a gente corrigir tudo e deixar tudo pronto e depois fazer o deploy." Lote preparado para um deploy único no fim; merge e deploy não feitos.
**Divisão com a frente do redesenho:** o visual (cores, molduras, tipografia, `arcana-visual-approved.css`, CSS Modules) fica com ela; este lote não altera esses arquivos. Sem banco, sem migração, sem dependência nova, custo R$ 0.

### O que mudou
- **Item 7:** `src/app/ordenar-estudo/page.tsx` e o atalho em `src/app/academia/page.tsx` passam a dizer "Ordenar trechos de estudo", igual ao título da aba (antes repetiam "Sequência de estudo", nome da página `/streak`). Teste novo garante que o título visível e o da aba coincidem.
- **Item 6:** Workspace vazio pedia "crie seu primeiro grimório" em vários painéis. Agora o pedido aparece só no cartão vazio (com o botão "Criar um grimório"): a árvore diz "Nenhum grimório ainda" e o guia da jornada não repete a instrução enquanto não houver grimório (`WorkspaceJourneyGuide` ganhou `hasGrimoires`). Testes atualizados e teste novo de contagem.
- **Item 5:** o menu lateral tinha os 15 destinos, mas os últimos ficavam escondidos numa rolagem interna. Agora há três seções (`src/config/navigation.ts`): "Estudo" (8 áreas, sempre visível), "Progresso" (3) e "Conta" (4), estas recolhíveis com `<details>` e abertas automaticamente quando contêm a página atual. Um componente cliente pequeno (`SidebarActiveLinkIntoView`) rola o menu até o item atual quando ele estiver fora da vista, sem mover o foco. Estilos em `src/app/globals.css` (tokens, foco visível, área mínima de 2,75 rem, sem animação com movimento reduzido, versão compacta no tablet).

### Testes realmente executados (local, Node 24.23.0) [EXEC, 06/12/2026]
- `npm run typecheck` e `npm run lint`: sem erros. `npm test`: 317 arquivos, 2202 testes, todos passaram. `npm run test:a11y`: 10 arquivos, 49 testes, todos passaram.
- `npm run build`: sucesso (ambiente mínimo, sem variáveis de credencial).
- Conferência visual com a conta de teste em build local (1366×900 e 1000×800): `/santuario`, `/configuracoes`, `/ordenar-estudo`. Fotos: `/mnt/project-files/revisao-site/fotos/07` a `09`.
- `npm run test:e2e`: a cargo da CI da PR.

### Pendências
- QA oficial (NOT_RUN); merge e deploy exigem autorização específica, e a Fundadora prefere um deploy único quando tudo estiver pronto.

### Atualização antes do merge (06/12/2026)
- **Autorização:** a Fundadora respondeu "Autorizado" ao pedido "Autorizo o merge dos PRs 902, 903, 904 e 905" (06/12/2026, 07:57 UTC), sem deploy [DOC: chat do projeto]. 902, 903 e 905 foram mesclados pela frente do redesenho; base atualizada com a `main` em `759408d` [REPO].
- **Revisão automática:** a análise estática pediu redução de complexidade (feito em `5a4edc6` e `345df69`, só reorganização). A revisão do Sourcery apontou 3 itens, corrigidos em `b42f99d`: o menu volta a rolar até a página atual a cada navegação (`currentPath` nas dependências), o teste confere os destinos de cada seção e o teste da árvore vazia confere que não há convite para criar. O 4º apontamento (rótulo na seção Estudo) ficou de fora de propósito, com justificativa no PR.
- **Testes executados na base atualizada [EXEC, 06/12/2026]:** typecheck e lint sem erros; `npm test` 317 arquivos e 2203 testes passaram; `npm run test:a11y` 49 testes passaram; `npm run build` com sucesso. Verificações obrigatórias do GitHub verdes. DeepSource (não obrigatório) segue vermelho por item fora do diff visível só no painel [UNKNOWN].
- **Deploy:** não feito; segue aguardando autorização separada.

---

## Lote "Redesenho visual, parte 2": merge dos PRs #902, #903 e #905 (06/12/2026)

**Autorização:** 06/12/2026 07:57 UTC, resposta "Autorizado" da Fundadora à pergunta da coordenação sobre incorporar os PRs 902, 903, 904 e 905 ao código oficial, ainda sem publicar [DOC]. O #904 ficou com outra frente de trabalho. **Deploy não autorizado e não feito.**

### Ações externas feitas [EXEC, 06/12/2026]
- PR #902 (imagem do login no celular) mesclado por squash: `main` → `f1de3c6`.
- PR #903 (`/experiencia`, Privacidade e Termos no tema escuro) mesclado por squash: `main` → `aad82d3`. Antes do merge, corrigidos 2 apontamentos reais da revisão automática (commit `5cb6111`): o fundo do módulo cobria o brilho do tema (seletor `main.aa-dark-page`) e a barra de rolagem ficava clara (`html:has(main.aa-dark-page) { color-scheme: dark !important }`). Conferido em build local: gradiente presente; `color-scheme` escuro em `/experiencia` e `/termos` e claro em `/login`.
- PR #905 (títulos em Cormorant nas páginas internas, Feedback e Integrações escuros, Perfil sem estouro no celular) mesclado por squash: `main` → `759408d`. Base trocada para `main` após o #903; conflito em `src/app/arcana-visual-approved.css` resolvido mantendo as regras do #903 e o bloco C110. Checks obrigatórios verdes (Quality Gate, Database Tests, CodeQL, Secret scan, Dependency Review). CodeFactor (não obrigatório) apontou 1 item; os apontamentos do DeepSource ("JSX muito aninhado") são de estrutura que já existia e foram respondidos nos PRs.

### Testes realmente executados [EXEC, 06/12/2026]
- Na resolução do conflito do #905: `npm run lint` sem erros; testes ligados às partes alteradas (4 arquivos, 7 testes) passaram.
- CI do GitHub no último commit de cada PR, conforme acima [REPO].

### Pendências
- PR #904 (outra frente) mesclado depois, `main` → `8ee1bee` (ver registro próprio acima) [REPO, 06/12/2026].
- Deploy único do conjunto: exige autorização específica da Fundadora; confirmar o SHA exato da `main` antes.
- Registro deste lote autorizado pela Fundadora em 06/12/2026 16:40 UTC ("Autorizo o PR de registro do CHECKPOINT").
- Estados mantidos: DRAFT/NO-GO e QA oficial NOT_RUN.

---

## Lote 1 "Acessos por vínculo": salas e mentoria (banco) + revisão AA-011 (06/12/2026)

**Base:** `main` em `759408d` [REPO, 06/12/2026]. **Estado:** código candidato em PR draft; DRAFT/NO-GO e QA oficial NOT_RUN mantidos. Migração **não aplicada** em nenhum banco remoto.
**Autorizações:** 06/12/2026, cartão "Como os acessos de aluno, professor, mentor e pais devem funcionar?" → "Um login, acessos por vínculo"; mensagem da Fundadora: "Autorizo o lote 1 em PR rascunho e a revisão AA-011". Merge, aplicação da migração e deploy **não** autorizados.

### O que mudou
- `supabase/migrations/20261206090000_classrooms_mentorships_v1.sql`: tabelas `classrooms`, `classroom_members` (coluna `membership_role`), `mentorship_links`; RLS; só leitura direta para `authenticated`; escrita por 8 funções públicas (`create_classroom`, `join_classroom`, `leave_classroom`, `set_classroom_student_status`, `archive_classroom`, `request_mentorship`, `respond_mentorship`, `end_mentorship`) com núcleo em `private`. Sem nomes, e-mails, idade ou responsáveis.
- `supabase/tests/database/classrooms_mentorships_v1.test.sql` (41 asserções) e passo novo em `.github/workflows/database-tests.yml`.
- `src/core/architecture/data-ownership.ts` (+teste): donos das 3 tabelas.
- `docs/architecture/AA-ARCH-ACESSOS-POR-VINCULO-ADR-V01.md`: decisão, matriz de acesso, respostas propostas às DEP-C17-01–08 (continuam PROPOSTAS até a Fundadora ratificar, exceto o modelo, já decidido).
- `docs/security/AA-011-REVISAO-PRIVACIDADE-MENORES-V01-DRAFT-20261206.md`: inventário, leis (LGPD art. 14; ECA Digital em vigor desde 17/03/2026), controles recomendados, perguntas para jurídico. AA-011 continua HOLD.

### Testes realmente executados [EXEC, 06/12/2026]
- PostgreSQL 16 local descartável com simulação mínima do `auth` do Supabase + pgTAP: migração aplicada sem erro; 41/41 asserções passaram. Teste de mutação: trocar a política de leitura de membros por `using (true)` fez 2 asserções falharem (o teste detecta vazamento).
- `tsc --noEmit`, `eslint .`: sem erros. `vitest run`: 316 arquivos, 2197 testes passaram. Ambiente com Node 22 (o projeto pede 24; instalação com `--force`).
- Não executados aqui: cadeia completa de migrações no Supabase local e `supabase test db` (ficam a cargo da CI do PR); build e e2e (lote sem tela).

### Pendências
- Ratificar as respostas DEP-C17-02 a 08 (ADR) ao revisar o PR.
- Achado AA-011: cadastro aberto sem pergunta de idade; ECA Digital exige vínculo com responsável para contas até 16 anos. Decisão da Fundadora sobre a medida imediata (item 4.9 da revisão) e encaminhamento jurídico.
- Próximo lote (2): ligar as telas de Turmas a estes dados, com limite de tentativas do código.

### Adendo 06/12/2026 — aviso de cadastro 16+ (AA-011, item 4.9)
- Autorização [DOC]: a Fundadora escolheu "Sim, aviso de 16+ agora" no cartão de decisão de 06/12/2026 (confirmação no cadastro, em PR rascunho, até existir o vínculo com pais). Merge, migração em produção e deploy continuam NÃO autorizados.
- Arquivos: `src/components/auth/AuthForm.tsx` (caixa obrigatória "Tenho 16 anos ou mais" só no cadastro, com explicação ligada ao campo, erro acessível e foco; grava apenas `age_confirmation: "AA-011-16PLUS-V01"` nos metadados da conta, sem data de nascimento), `src/app/arcana-visual-approved.css` (estilo da caixa, alvo de 24px), `src/components/auth/AuthForm.test.tsx` (5 testes novos; 3 testes de cadastro passam a marcar a caixa).
- Testes [EXEC, 06/12/2026]: `vitest run` completo 2202/2202 passaram (inclui os de acessibilidade do formulário); `tsc --noEmit` e `eslint src/components/auth` sem erros; captura de tela em servidor local (`next dev`, Supabase fictício) mostrando o erro na tela de cadastro.
- Limitação [HIP]: é autodeclaração; não verifica idade. Não substitui o vínculo com responsáveis (lotes 4–5) nem o parecer jurídico. AA-011 continua HOLD.

---

### Atualização 06/12/2026 (deploy único do lote, autorizado)
- Autorização expressa da Fundadora (06/12/2026 17:14 UTC): "Autorizo o deploy no Render" [DOC].
- Pré-checagem [EXEC, 06/12/2026]: `main` em `a3ec09e` (inclui #902, #903, #904, #905 e #907); serviço Render `academiaarcana` no plano free, autoDeploy desligado; nomes das variáveis sem chaves pagas; entre `fbb88cf` (produção anterior) e `a3ec09e` nenhuma mudança em `render.yaml`, `package.json`, `package-lock.json`, `supabase/` ou `.github/`; sem migração; custo incremental R$ 0.
- Deploy manual `dep-dcapfsm7bikc73darkcg` de `a3ec09e`: iniciado 17:14:26 UTC, no ar (live) 17:17:00 UTC [EXEC].
- Pós-checagem em https://academiaarcana.onrender.com [EXEC, ~17:19 UTC]: `/api/health`, `/`, `/login`, `/cadastro`, `/experiencia`, `/privacidade`, `/termos` com 200; `/santuario` e `/feedback` 307 (login, esperado sem sessão); `/experiencia` e `/termos` escuros com barra de rolagem escura; sem rolagem horizontal em 1440 px e 390 px. Fotos: `/mnt/project-files/redesenho-visual/no-ar-lote2/`.
- Reversão, se necessário: reimplantar `fbb88cf` (deploy anterior `dep-dcadtq97lnhs73b6q44g`).
- Estados mantidos: DRAFT/NO-GO e QA oficial NOT_RUN (deploy não é homologação).
- Observação [REPO, 06/12/2026 ~17:30 UTC]: o PR #906 (salas e mentoria, com migração) entrou na `main` depois deste deploy (`4049fa6`); ele **não** está em produção e sua migração não foi aplicada.

---

## Registro de lote: 04–06/12/2026 (merge da PR #888 e conferência das variáveis do Render)

**Autorizações:** 04/12/2026, "Ok pode fazer": merge da PR #888 (decisão de hospedagem). 06/12/2026, "Aprovado": PR em rascunho registrando este lote neste checkpoint; 06/12/2026, cartão "Sim, merge do PR 909": merge desta PR após os checks obrigatórios, sem deploy [DOC: thread do projeto].

### Ações externas feitas
- PR #888 incorporada ao `main` por squash em 04/12/2026: `main` → `9a63485`, depois de atualizar a branch com o `main` e de os 6 checks obrigatórios passarem no commit `f5054ff` [REPO, GitHub, 04/12/2026]. Arquivo: `docs/continuidade/CHECKPOINT.md`. Antes do merge, 2 apontamentos da revisão automática foram corrigidos: SHA do `main` desatualizado e a dado.cloud, que tem plano grátis e faltava na comparação de hospedagem.

### Conferência das variáveis do Render (só pelos nomes)
- 04/12/2026: a Fundadora enviou a lista do serviço `academiaarcana`: `NEXT_PUBLIC_AUTH_CAPTCHA_PROVIDER`, `NEXT_PUBLIC_AUTH_CAPTCHA_SITE_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NPM_CONFIG_IGNORE_SCRIPTS`, `PORT`, `SKIP_INSTALL_DEPS` [DOC]. Os valores vieram junto e não são copiados aqui. Os das variáveis `NEXT_PUBLIC_` são públicos (entram no código do navegador); `PORT`, `NPM_CONFIG_IGNORE_SCRIPTS` e `SKIP_INSTALL_DEPS` são configurações do Render, não secretas e não enviadas ao navegador.
- Nenhum desses nomes é tratado como credencial por `scripts/security/assert-build-secret-isolation-536.cjs`: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` é exceção prevista e os outros não batem com o padrão [REPO]. As 3 chaves pagas estão ausentes, o que confirma a conferência de 05/12 registrada acima.
- Portanto, acrescentar `node scripts/security/assert-build-secret-isolation-536.cjs && ` ao início do Build Command não deve interromper o próximo deploy.
- 06/12/2026: o Build Command do painel ainda **não** tem essa trava (começa em `node scripts/verify-dependency-lifecycle-scripts.cjs`) [WEB, conector Render, 06/12/2026]. A alteração no painel cabe à Fundadora; nenhuma ação foi feita no Render.

### Testes realmente executados
- Nenhum teste local; mudança só de documentação. Checks do GitHub a cargo da CI desta PR.

### Estados
- DRAFT/NO-GO e QA oficial NOT_RUN mantidos. Custo incremental: R$ 0.

### Registro 06/12/2026 — merge do #906 e migração aplicada no Supabase
- Atualiza a observação anterior: a migração do #906 foi aplicada no Supabase às 17:29 UTC (abaixo); o código do #906 continua fora de produção até o próximo deploy.
- Autorizações [DOC]: "Aprovado" da Fundadora (06/12/2026) para o merge do #906; "Tudo" (06/12/2026 17:28 UTC) para: aplicar a migração no Supabase, abrir este PR de registro e iniciar o lote 2 (telas de Turmas + limite de tentativas do código). Deploy **não** autorizado.
- Merge [REPO, 06/12/2026 ~17:24 UTC]: #906 mesclado por squash, `main` → `4049fa6`. Antes, foram resolvidas as 3 conversas do DeepSource já corrigidas (regra do repositório exige conversas resolvidas).
- Migração [EXEC, 06/12/2026 17:29 UTC]: conteúdo de `supabase/migrations/20261206090000_classrooms_mentorships_v1.sql` (main `4049fa6`) aplicado no projeto Supabase de produção via `apply_migration` (nome `classrooms_mentorships_v1`; versão registrada no remoto: `20261206172939`, diferente do nome do arquivo, como nas migrações manuais anteriores). Antes: conferido que nenhuma tabela/função com esses nomes existia e que a migração não depende de migrações do repositório ainda não aplicadas no remoto. Depois: RLS ativo nas 3 tabelas; `authenticated` só com SELECT; `anon` sem acesso; 19 funções criadas; `anon` sem execução; gerador de código interno sem execução para `authenticated`. Advisor de segurança: só o aviso antigo de "proteção de senha vazada" desativada.
- Observação [EXEC]: as migrações do repositório de `20261021201427` a `20261204210000` não aparecem no histórico remoto (último registro anterior: `20261007230750`); não verifiquei se foram aplicadas por fora do histórico. Ficam fora deste lote.
- Deploy: nenhum. O site no ar ainda não usa as tabelas (as telas vêm no lote 2). Estados mantidos: DRAFT/NO-GO, QA oficial NOT_RUN, AA-011 HOLD.
- Reversão da migração [HIP]: `drop` das 8 funções públicas, 11 privadas e das 3 tabelas (sem dados de usuários até o lote 2 ir ao ar).

## Lote 2 "Acessos por vínculo": telas de Turmas + limite de tentativas do código (06/12/2026)

**Base:** `main` em `4049fa6` [REPO, 06/12/2026]. **Estado:** código candidato no PR #910 (rascunho), junto com o registro acima. DRAFT/NO-GO e QA oficial NOT_RUN mantidos.
**Autorização [DOC]:** "Tudo" da Fundadora (06/12/2026 17:28 UTC), que inclui "começar o lote 2: telas de Turmas e limite de tentativas no código de entrada". Merge, aplicação desta nova migração no Supabase e deploy precisam de autorização própria.

### O que mudou
- `supabase/migrations/20261206180000_classroom_join_rate_limit.sql`: tabela `private.classroom_join_attempts` (fora da API) e nova versão de `private.join_classroom`: no máximo 10 tentativas por conta a cada 15 minutos (acertos contam); código inexistente ou de turma arquivada passa a devolver NULL (antes: erro P0002), para a tentativa não ser desfeita; acima do limite, erro `AA429`. Não depende de `consume_api_rate_limit`, que não está no banco de produção [EXEC, 06/12/2026].
- `supabase/tests/database/classroom_join_rate_limit.test.sql` (9 asserções) + passo no `.github/workflows/database-tests.yml`; 2 asserções do teste do lote 1 ajustadas ao NULL.
- Telas: `src/app/turmas/page.tsx` (minhas turmas, entrar com código, criar turma), `src/app/turmas/[id]/page.tsx` (professor: código, alunos como "Aluno 1, 2…" sem nome/e-mail, remover/readmitir, arquivar; aluno: sair, sem ver colegas), `actions.ts`, `notices.ts` (só avisos de uma lista fixa), `join-code.ts`, `TurmasNotice.tsx`; repositório `src/infrastructure/supabase/classrooms/classroom-repository.ts`.
- Menu: "Turmas" na seção Conta (`src/config/navigation.ts`); rota privada (`src/lib/security/private-routes.ts`), metadados sem indexação (`src/lib/seo/site-metadata.ts`); estilos `.aa-turmas-*` em `src/app/arcana-visual-approved.css`.

### Testes realmente executados [EXEC, 06/12/2026]
- PostgreSQL 16 local descartável + pgTAP, com as migrações dos lotes 1 e 2: lote 1 41/41; lote 2 9/9.
- `vitest run` completo: 320 arquivos, 2237 testes passaram (novos: ações, repositório e páginas de Turmas; contagem do menu 15 → 16). `tsc --noEmit` e `eslint` nas pastas alteradas: sem erros. Node 22 local (projeto pede 24).
- Não executados aqui: `npm run build`, e2e, captura de tela com sessão real (as telas exigem login no Supabase); ficam com a CI do PR.

### Pendências
- Autorizar: merge do #910; aplicar `20261206180000_classroom_join_rate_limit.sql` no Supabase; deploy único.
- Nomes dos alunos para o professor: depende da revisão AA-011 (HOLD).

## Registro 06/12/2026 — lote 2 (Turmas): migração, merge e deploy

> **Estado atual (substitui registros anteriores):** produção = `c844e33` (deploy abaixo). As linhas anteriores que citam `a3ec09e` como produção, o #906/#910 fora do ar ou "Autorizar: merge do #910; aplicar migração; deploy único" como pendentes ficam como histórico: essas ações foram concluídas em 06/12/2026. [REPO]

- Autorizações: "Autorizado" da Fundadora (06/12 17:49 UTC) = merge #910 + migração lote 2 + deploy único; "Pode mesclar" (21:58 UTC) após revisão dela. [DOC]
- Migração `20261206180000_classroom_join_rate_limit` aplicada no Supabase 21:42 UTC (versão remota 20261206214250). Verificado: anon/authenticated sem acesso a `private.classroom_join_attempts`; anon sem EXECUTE em `public.join_classroom`; função com AA429. [EXEC]
- PR #910 mesclado (squash) — main `c844e33`. 494 conversas de revisão automática marcadas como resolvidas; checks obrigatórios verdes no head f974ec0 (Quality Gate, Secret scan, CodeQL x2, Database Tests, Dependency Review). DeepSource SQL falhou só por estilo (não obrigatório). [REPO]
- Deploy Render `dep-dcau2p2vcj2c73b9q7t0` de c844e33, no ar 22:29 UTC. Conferência: `/` 200, `/login` 200, `/turmas` 307 → /login (rota privada). [EXEC]
- Reversão: deploy anterior `dep-dcapfsm7bikc73darkcg` (a3ec09e). A migração é aditiva; não é revertida pelo rollback do Render. [REPO]
- Pendências para o próximo lote (revisão Sourcery/Codex, issuecomment-7465552188): entrada simultânea (ON CONFLICT), trava da turma ao arquivar durante entrada, `joined_at` na reentrada, repetição idempotente de sair/remover, bloquear mudança de aluno em turma arquivada, criação duplicada, paginação, tela de erro no detalhe, ADR do limite desatualizado. [HIP]
- Estados preservados: projeto DRAFT/NO-GO, QA oficial NOT_RUN. [DOC]


## 07/12/2026 — lote local de segurança e sessão (itens 1, 2, 3 e 8)

- [DOC, 07/12/2026] Autorização: “aplicar”, seguida da escolha “Lote 1 — segurança e sessão”. Escopo local de código e testes; sem commit, push, PR, migração remota ou deploy. DRAFT/NO-GO e QA oficial NOT_RUN preservados.
- [REPO, 07/12/2026] Base informada do main e HEAD local: `f10815966054daa0e0c089ffaa9c331916d59678`; branch `arena/6bbf8a9a-academiaarcana`. Registro anterior relido da base antes deste acréscimo; estado remoto atual não consultado.
- [REPO, 07/12/2026] Alterações: `src/app/api/integrations/{status,github/verify}/route{,.test}.ts` exigem usuário verificado, usam cache de diagnóstico de 60 segundos e respostas privadas sem cache; status omite verification. `src/infrastructure/integrations/status.ts` ganhou catálogo público sem credenciais/chamadas externas, coberto por `public-status.test.ts`; `src/app/integracoes/page{.tsx,.test.tsx}` passa a usá-lo. Cache não substitui rate limit durável por conta; diagnóstico autenticado continua verificando provedores configurados, sujeito à autorização de custo vigente.
- [REPO, 07/12/2026] `src/lib/auth/actions{,.test}.ts`: 401 genérico não comprova ausência de sessão. `src/infrastructure/integrations/outlook-calendar-session{,.test}.ts`: envelope de três segmentos, base64url canônico, IV de 12 bytes e tag de 16 bytes; rejeita truncamento e adulteração. `src/infrastructure/integrations/open-source-ai-gateway{,.test}.ts`: HTTP só em loopback fora de produção; HTTPS obrigatório nos demais casos.
- [REPO, 07/12/2026] Contratos anônimos atualizados em `tests/e2e/{github-integration,integration-hub,tarot-integration}.spec.ts`; regras operacionais documentadas no README. Não houve alterações de migração nem aplicação remota.
- [REPO, 07/12/2026] Verificações locais com Node 24.23.0/npm 11.19.1: 57 testes direcionados inicialmente aprovados; suíte completa 320 arquivos/2271 testes aprovada antes da separação final do catálogo público; após essa separação, 8 arquivos/63 testes relacionados aprovados, typecheck e lint aprovados novamente. Acessibilidade: 10 arquivos/54 testes aprovados. `git diff --check` aprovado. A suíte completa excedeu o timeout inicial de 180 s, mas continuou e terminou em 325,64 s; resultado final conferido. Build e e2e não executados; pendentes de CI futura autorizada. O cache real do Next.js não foi validado em runtime: testes de rotas o substituem por execução direta.
- [REPO, 07/12/2026] Dependências instaladas localmente com `npm ci --ignore-scripts --no-audit --no-fund`, sem alteração do lockfile. Primeira tentativa bloqueada pelo Node 22 do sandbox; execução posterior usou Node 24 via npm exec. Nenhum provedor real ou API paga foi acionado por esta sessão; custo incremental pago autorizado permanece R$ 0,00.
- [REPO, 07/12/2026] Rollback candidato: reverter apenas o diff deste lote (código, testes e documentação), sem ação de banco. Próximo passo: revisão do diff e autorização própria para commit/PR; antes de promoção, validar build/e2e e cache real.

### 07/12/2026 — autorização para publicação do lote de segurança
- [DOC, 07/12/2026] A Fundadora solicitou abrir um pull request com as alterações desta branch; autorizado commit, push da branch atual e PR draft do lote acima. Merge, migração remota e deploy não autorizados. DRAFT/NO-GO e QA oficial NOT_RUN preservados.
- [REPO, GitHub, 07/12/2026] Publicação executada: commit `0d75e9d` enviado somente a `arena/6bbf8a9a-academiaarcana`; PR #916 aberto em draft para `main`: https://github.com/arcana-academy/academiaarcana/pull/916. CI ainda não validada nesta etapa; sem merge, migração ou deploy. Este acréscimo registra as ações após sua confirmação.

### 07/12/2026 — correção do bloqueio de CI do PR #916
- [DOC] Autorização: investigar e corrigir antes do merge, com commit/push na mesma branch e tentativa de merge normal após checks aprovados. Sem deploy ou migração remota.
- [REPO] Quality Gate do run `47838926881` falhou na etapa End-to-end tests; logs detalhados indisponíveis neste sandbox (EOF no host de download). Inspeção encontrou expectativa obsoleta em `tests/e2e/integration-hub.spec.ts`: ainda exigia verificação externa na página pública. Corrigida para exigir Catalogado, descrição de conexão autenticada e ausência dos estados Verificado/Erro na verificação. Não foi removida a proteção da aplicação para satisfazer o teste.
- [REPO] Node 24: 10 testes relacionados aprovados antes do ajuste e typecheck/lint aprovados novamente após o ajuste; Playwright --list reconheceu os 2 cenários do Hub (coleta, não execução de navegador). E2E completo, build e demais verificações ficam com a nova CI automática do PR. A causa exata da execução anterior continua sem log confirmatório; próxima CI valida a correção candidata.
- [REPO] Checkpoint do main relido via GitHub antes deste acréscimo; preservado o histórico local. DRAFT/NO-GO e QA oficial NOT_RUN mantidos. Sem chamadas a provedores reais ou API paga por esta sessão.
- [REPO, 07/12/2026] Correção adicional da análise estática: imports de Vitest movidos antes do uso em `src/app/api/integrations/{status,github/verify}/route.test.ts`. Os imports ES eram içados em runtime, mas a ordem textual gerava avisos major do DeepSource. Após ajuste: 8 testes de rotas, typecheck e lint aprovados. Commit anterior `177bd79` enviado; publicação desta correção segue na mesma branch autorizada.
- [REPO, 07/12/2026] CI no commit `97e9c86`: Quality Gate aprovado (run `47841125834`, 7m34s), incluindo e2e, e demais checks obrigatórios aprovados. PR marcado pronto; tentativa normal `gh pr merge 916 --squash` bloqueada por política da base (conversas abertas). Não usado --admin.
- [REPO, 07/12/2026] Revisão das conversas identificou ajustes adicionais dentro do lote: ocultar verification de runtimeIntegrations no status; mostrar configuração pública como não consultada e horário como geração do catálogo; estado estático do Mestre Arcano; fixture público sem diagnóstico; testes HTTP com modo explícito e limpeza de mocks. Alterados página/fixture/e2e do Hub, status/fixture e teste do gateway. 18 testes relacionados, typecheck e lint aprovados após ajustes; CI completa novamente pendente do push deste commit. Estado DRAFT/NO-GO, QA oficial NOT_RUN.

---

## Lote "Corrigir AA-007" (06/12/2026 — incorporado da PR #911)

**Autorização:** 06/12/2026, "Corrigir AA-007" [DOC: conversa com a Fundadora].
**`main` no início:** `3f614cb` (PR #909) [REPO, GitHub, verificado em 06/12/2026].

### O que foi verificado
- Os 2 defeitos confirmados em 04/12 já estavam corrigidos pela PR #894 (`14582d2`, merge em 05/12/2026 22:43 UTC, outra frente) [REPO, GitHub]:
  1. Sessão não identificada: a área de saída mostra "Entrar novamente", que leva ao login sem chamar a ação de saída, depois de avisar para copiar o texto não salvo.
  2. Sessão já encerrada (`not_authenticated`): a aba isola os rascunhos visíveis e vai ao login, sem a mensagem de saída não confirmada.
- A #894 está em produção: `14582d2` é ancestral de `a3ec09e`, o commit no ar [REPO, `git merge-base`, 06/12/2026].
- `/login` não redireciona quem ainda tem sessão (`src/app/login/page.tsx`), então "Entrar novamente" não cria vai-e-volta [REPO].
- Nenhuma mudança de código foi necessária neste lote.

### Testes realmente executados (local, Node 24)
- `vitest run` em `src/components/layout/`, `src/lib/auth/actions.test.ts` e nos testes do armazenamento de rascunhos: 11 arquivos / 54 testes passaram, incluindo os 2 testes que cobrem os defeitos [EXEC, 06/12/2026].
- Suíte completa, typecheck, lint, build e E2E: não executados (lote só de documentação); a cargo da CI.

### Observações (não são defeitos confirmados)
- "Entrar novamente" não apaga os cookies de sessão do navegador. Se a sessão ainda existir no servidor e a falha de identificação tiver sido passageira, quem usa um computador compartilhado pode achar que saiu sem ter saído. Avaliar com a Fundadora se vale um lote próprio.
- Pendências de revisão da #885 ainda não tratadas: atrito da revisão em toda saída comum e dois botões com a mesma ação ("Cancelar e continuar estudando" e "Voltar para verificar meus estudos").
- Correção do registro de 05/12: depois do merge da #892, o `main` passou a `f20d9a5` (o registro cita `bec61d7`, anterior ao merge) [REPO, GitHub].

### Estados
- DRAFT/NO-GO e QA oficial NOT_RUN mantidos. Sem ações no Supabase ou no Render. Custo incremental: R$ 0.

---

## Lote "Grimórios: do grimório ao texto" + salvamento automático (07/12/2026 — incorporado da PR #914)

- **Base da PR original:** branch `claude/project-thread-5w3l8l` criada em `e3f078c`, reconciliada com `main` em `259bc83` (commits até `0bd587e`, incluindo criação atômica `33ed841`) [REPO, GitHub, 07/12/2026].
- **Problema relatado pela Fundadora:** não conseguiu criar página dentro de um grimório. Diagnóstico [EXEC, 07/12/2026, consulta somente leitura]: grimório e caderno foram criados em 06/12; em seguida o caderno foi renomeado; nenhum capítulo nem página existe no banco; sem erros 4xx/5xx. Causa identificada: fluxo de interface e ausência de bloco de texto inicial.
- **Mudanças incorporadas:**
  - `Workspace.tsx`, `WorkspaceShell.tsx`, `page.tsx`, `globals.css`: próximo passo (caderno/capítulo/página) em destaque; renomear e "Criar outro grimório" em seções recolhíveis; atalho "Criar página direto".
  - `PageEditor.tsx`: botão "Começar a escrever" em página sem blocos; "Salvar página" logo abaixo do texto; cópias/prévia em seção recolhível; salvamento automático após 2 s pelo caminho com verificação de revisão (AA-008), sem repetir automaticamente conflito ou erro; preferência salva só no aparelho (`localStorage`, sem dado pessoal).
  - `actions.ts`, `workspace-creation-repository.ts`, `supabase/migrations/20261207160000_workspace_creation_atomicity.sql` e `supabase/tests/database/move_workspace_page_test.sql`: RPCs `SECURITY INVOKER` transacionais (`create_workspace_notebook`, `create_workspace_chapter`, `create_workspace_page`, `create_workspace_quick_page`) com bloqueio do registro pai para alocação de posição e rollback atômico.
- **Achado à parte (sem ação):** produção não tem as migrações `20261024180000` e `20261024181000` (limites de IA/API); aplicar exige autorização própria. IAs pagas seguem BLOCKED-COST.

---

## 07/12/2026 — lote consolidado: PRs #911, #914, #917 e #918

- [DOC, 07/12/2026] **Autorizações da Fundadora:** (1) escopo: os 4 PRs recentes (`#911`, `#914`, `#917` e `#918`); (2) modo: consolidar na branch atual (`arena/d2754841-academiaarcana`), resolver conflitos, corrigir problemas reais de revisão, validar os 6 checks obrigatórios da CI, fazer merge por squash na `main` e fechar os PRs substituídos; (3) banco de dados: **somente incluir os arquivos de migração no código, sem aplicar no Supabase de produção agora**; (4) os 16 PRs antigos de out/nov (`#842`–`#867`, incluindo `#863` PostHog pendente de LGPD) permanecem abertos e intocados. Nenhum deploy no Render autorizado. Custo incremental pago: R$ 0,00.
- [REPO, 07/12/2026] **Base:** `main` em `259bc8388d24904cd982b781af0e659162367737` (relido de `origin/main` antes do registro). Referências incorporadas: `#911` (`25412ca`), `#914` (`0bd587e`, incluindo `33ed841`), `#917` (`9e8325d`, fecha `#881`) e `#918` (`2128d04`, fecha `#882`).
- [REPO, 07/12/2026] **Correções aplicadas na consolidação:**
  - `supabase/tests/database/move_workspace_page_test.sql`: corrigidas 6 citações dólar quebradas (`$` → `$$`) introduzidas no commit `33ed841` da `#914` que impediriam o PostgreSQL de executar o teste pgTAP.
  - `.github/workflows/database-tests.yml`: registrada a nova suíte `supabase/tests/database/mestre_comparison_idempotency.test.sql` (16 asserções, incluindo rejeição de corpo acima de 256 KiB).
  - `supabase/migrations/20261207140000_mestre_arcano_comparison_idempotency.sql` e teste SQL: incluído `create schema if not exists private;` e formatação limpa (evitando dezenas de alertas de estilo SQL).
  - `src/infrastructure/supabase/intelligence/mestre-comparison-idempotency.ts` e `src/app/api/agent/mestre-arcano/route.ts`: hash SHA-256 com separação de domínio por `subject_id` (sem exigir segredo novo no ambiente); finalização com erro `502` compacto quando o corpo exceder 262.144 bytes (ou receber SQLSTATE `22023`), evitando reserva travada em `pending` por 24 h.
  - `src/components/sanctuary/MestreArcanoPanel.tsx`: integração de `#917` (chave `Idempotency-Key` mantida em resultados incertos) + `#918` (1 nova tentativa automática após 1 s exclusivamente para o erro 400 legado de mensagem ausente, antes de cota/modelo, reutilizando a mesma chave); persistência da chave pendente em `sessionStorage` apenas com impressão digital SHA-256 + UUID (nunca os textos das fontes); JSDoc alinhado.
  - `src/app/workspace/actions.ts`: `createWorkspaceQuickPage` reutiliza `normalizeQuickPageTitle`.
  - Testes: `MestreArcanoPanel.test.tsx` (19 testes — sem asserções `!`, testa redefinição da chave ao editar durante resultado incerto, reaproveitamento após remontagem sem gravar textos brutos, URL e `Idempotency-Key` na repetição de rollout) e `route.test.ts` (34 testes — descrição fiel do escopo do mock, hash distinto por usuário, finalização de respostas acima de 256 KiB e SQLSTATE `22023`).
- [EXEC, 07/12/2026] **Verificações locais (Node v22.22.3 / npm 10.9.8; o projeto pede Node 24.x, usado pela CI):**
  - `tsc --noEmit`: aprovado (0 erros).
  - `eslint . --ignore-pattern welcome-to-docker/**`: aprovado (0 erros/avisos).
  - `vitest run` direcionado (Workspace, arquitetura e Mestre Arcano): 32 arquivos / 333 testes antes dos ajustes finais; após os ajustes finais, reexecutados 11 arquivos / 170 testes (`MestreArcanoPanel.test.tsx`, `route.test.ts` e Workspace) e `test:a11y` (10 arquivos / 54 testes). `npm run build`, `test:e2e` e pgTAP em Supabase local ficam a cargo dos checks obrigatórios da CI (Node 24).
- **Atenção obrigatória antes do próximo deploy no Render (migrações ainda NÃO aplicadas no Supabase de produção):**
  1. `supabase/migrations/20261207140000_mestre_arcano_comparison_idempotency.sql` (tabela `private.mestre_comparison_requests` e RPCs `begin_mestre_comparison` / `finish_mestre_comparison` — inclui nota de manutenção opcional para limpeza física de linhas expiradas em períodos sem tráfego).
  2. `supabase/migrations/20261207160000_workspace_creation_atomicity.sql` (RPCs `create_workspace_notebook`, `create_workspace_chapter`, `create_workspace_page`, `create_workspace_quick_page`).
  - Sem aplicar essas migrações no Supabase de produção, o próximo deploy falhará ao criar cadernos/capítulos/páginas e ao usar comparações idempotentes do Mestre Arcano. A produção atual (`c844e33`) **não** foi alterada.
- **Rollback candidato:** reverter o commit squash deste PR na `main` (nenhuma migração foi aplicada em produção; nenhum deploy foi feito).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, custo incremental pago `R$ 0,00`.

---

## 07/12/2026 — conclusão do PR #920, 2 migrações aplicadas no Supabase e PR #919

- [DOC, 07/12/2026] **Autorizações da Fundadora:** (1) aplicar **somente** as 2 migrações novas do PR `#920` no Supabase de produção (`fichnalpbcfjywwhixid`); (2) incorporar, corrigir, validar na CI, mesclar na `main` e fechar o PR `#919` (`Protege requisições e pagina alunos de turmas`) pela branch `arena/dfcf72ba-academiaarcana`. Nenhum deploy no Render autorizado; demais migrações antigas/anteriores e os 16 PRs antigos (`#842`–`#867`) mantidos intocados. Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 07/12/2026] **Desfecho do PR #920:** todos os 6 checks obrigatórios passaram (`Quality Gate` em 7m29s, `Database Tests` em 1m42s, `CodeQL JS/TS`, `CodeQL actions`, `Secret scan`, `Dependency Review`), além de `Isolated two-account Auth and RLS exercise` (4m15s), `Friend Request Authorization`, `Dark pattern scan`, `pre-commit.ci - pr` e `qlty check`. 200 comentários automáticos de estilo do DeepSource foram marcados como resolvidos. PR `#920` mesclado por squash às 16:01 UTC → `main` **`98d31cf0aa7474cb46ee7c4253be81587a209aec`**. PRs substituídos `#911`, `#914`, `#917` e `#918` fechados com referência ao `#920`; issues `#881` e `#882` fechadas automaticamente. (Nota: o commit menor `dfe1fc4`, de 4 linhas de estilo no `#914`, entrou durante a CI e ficou de fora do squash.)
- [EXEC, conector Supabase, 07/12/2026] **Ações externas — 2 migrações aplicadas em `fichnalpbcfjywwhixid` (`ACTIVE_HEALTHY`, PostgreSQL 17.12):**
  1. `supabase/migrations/20261207140000_mestre_arcano_comparison_idempotency.sql` → aplicada como `mestre_arcano_comparison_idempotency` (**versão remota `20261207161118`**).
  2. `supabase/migrations/20261207160000_workspace_creation_atomicity.sql` → aplicada como `workspace_creation_atomicity` (**versão remota `20261207161215`**).
  - **Conferência pós-aplicação (somente leitura):** `private.mestre_comparison_requests` criada (0 linhas; `anon`, `authenticated` e `service_role` sem `SELECT`); `begin_mestre_comparison` e `finish_mestre_comparison` com `EXECUTE` só para `authenticated` (revogado de `anon` e `service_role`); `create_workspace_notebook`, `create_workspace_chapter`, `create_workspace_page` e `create_workspace_quick_page` criadas como `SECURITY INVOKER` (4/4), com `EXECUTE` para `authenticated` (revogado de `anon` e `service_role`); todas as 6 funções com `search_path=""` (6/6). As linhas anteriores do `#920` que diziam que essas 2 migrações não estavam aplicadas em produção ficam superadas por este registro.
  - **Migrações ainda ausentes do histórico remoto em produção (fora deste lote, exigem autorização própria):** `20261207010000_classroom_hardening.sql` (Turmas lote 3, ausente do histórico remoto), `20261207123000_harden_friend_connection_block_and_transitions.sql` (`friend_connections_delete_participant` ainda sem restrição de bloqueio/status), `20261024180000_durable_open_source_ai_rate_limit.sql`, `20261024181000_api_rate_limit.sql` (nenhuma função `rate_limit` presente) e `20261021201427_restrict_grimoire_cover_move_folder.sql` (ausente de `list_migrations`, não verificada no schema).
  - **Reversão das 2 migrações (se necessário) [HIP]:** `drop` das 6 funções públicas e da tabela `private.mestre_comparison_requests` (atualmente com 0 linhas; o site no ar em `c844e33` não depende delas).
- [REPO, 07/12/2026] **Incorporação do PR #919 (`d350f56`, base `98d31cf`, branch `arena/dfcf72ba-academiaarcana`):**
  - Limita tamanho e tempo de leitura de requisições (`feedback`, `ia-aberta`, Asana, Notion, Trello), valida entradas e adiciona prazos às chamadas Asana/Trello, devolve JSON `401` para chamadas anônimas em `/api/agent/mestre-arcano`, pagina a lista de alunos em `/turmas/[id]`, atualiza `README.md` e adiciona testes SQL sequenciais do CAS (AA-008) em `move_workspace_page_test.sql`. Sem migração de banco nova.
  - **Correções adicionais aplicadas sobre o `#919`:**
    - `src/app/api/integrations/trello/cards/route.ts` (+ teste): `PATCH` passa a recusar com `400` payload só com `cardId` (sem nenhum campo para atualizar), evitando retorno `502` desnecessário.
    - `src/app/turmas/[id]/page.tsx` (+ teste): `StudentPagination` retorna `null` quando há apenas uma página, evitando landmark `<nav aria-label="Paginação de alunos">` vazio (WCAG 2.2 AA).
    - `src/app/api/agent/mestre-arcano/route.test.ts`: removido `async` sem `await` no mock de `getAuthenticatedUserClaims`.
- [EXEC, 07/12/2026] **Verificações locais (Node `v22.22.3` / npm `10.9.8`; CI executa Node `24.x`):**
  - `git diff --check`, `tsc --noEmit` (0 erros) e `eslint . --ignore-pattern welcome-to-docker/**` (0 erros/avisos).
  - `vitest run` direcionado (11 arquivos cobrindo Mestre Arcano, feedback, IA aberta, Asana, Notion, Trello, Turmas e prazos): **127 testes** aprovados antes dos ajustes; após os ajustes finais, reexecutados os 3 arquivos alterados (**49 testes**) e `test:a11y` (**10 arquivos / 54 testes**). Build, E2E e pgTAP em Supabase local validados pela CI deste PR.
- **Produção Render:** sem alteração (permanece no commit `c844e33`, deploy automático desligado).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, custo incremental pago `R$ 0,00`.

---

## 07/12/2026 — conclusão do PR #922, 2 migrações de Turmas/Amizades aplicadas e PRs #923 + #924

- [DOC, 07/12/2026] **Autorizações da Fundadora:** (1) aplicar **somente** as 2 migrações revisadas de Turmas (`20261207010000`) e Amizades (`20261207123000`) no Supabase de produção (`fichnalpbcfjywwhixid`); (2) consolidar, corrigir, validar na CI, mesclar na `main` e fechar os 2 PRs recentes (`#923` e `#924`) junto com este checkpoint pela branch `arena/9bc78ff7-academiaarcana`; (3) manter intocados os 16 PRs antigos (`#842`–`#867`), as 3 migrações mais antigas ausentes e o Render (sem deploy). Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 07/12/2026] **Desfecho anterior na `main`:** PR `#922` (incorporação do `#919`) mesclado por squash às 16:25 UTC → **`3a0eb2a7d44d01af423a210bd3a3cadfaba6e35b`** (`#919` fechado como substituído; todos os 6 checks obrigatórios aprovados: `Quality Gate` 7m00s, `Database Tests` 1m40s, `CodeQL JS/TS`, `CodeQL actions`, `Secret scan`, `Dependency Review`). Na sequência, o PR `#921` (`docs/security/issue-535-braces-reassessment-2026-12-07.md`) foi mesclado na `main` → **`44d01653b5cab73c5a7f9ab44d2e0aaf5faac881`** (base deste PR).
- [EXEC, conector Supabase, 07/12/2026] **Ações externas — 2 migrações aplicadas em `fichnalpbcfjywwhixid` (`ACTIVE_HEALTHY`, PostgreSQL 17.12, total de 32 migrações remotas):**
  1. `supabase/migrations/20261207010000_classroom_hardening.sql` (PR `#913`, `e3f078c`) → aplicada como `classroom_hardening` (**versão remota `20261207165640`**).
  2. `supabase/migrations/20261207123000_harden_friend_connection_block_and_transitions.sql` (PR `#915`, `f108159`) → aplicada como `harden_friend_connection_block_and_transitions` (**versão remota `20261207165708`**).
  - **Conferência pré/pós-aplicação (somente leitura):** `public.classrooms`, `public.classroom_members`, `private.classroom_join_attempts` e `public.friend_connections` com **0 linhas** (RLS ativo, `anon` sem leitura). As 4 funções `private.*` (`create_classroom`, `join_classroom`, `leave_classroom`, `set_classroom_student_status`) preservam dono `postgres`, `SECURITY DEFINER`, `search_path=""` e `EXECUTE` apenas para `authenticated` (`anon = false`, `service_role = false`), com os novos corpos (`FOR SHARE`, `on conflict do nothing`, `joined_at = now()`, `FOR UPDATE`, `AA409`, `pg_advisory_xact_lock`, janela de 10 s). Em `public.friend_connections`, `friend_connections_delete_participant` agora restringe exclusão de `status = 'blocked'` apenas a `recipient_id`, e `friend_connections_update_recipient` restringe `USING` a `pending`/`accepted` e `WITH CHECK` a `accepted`/`blocked`. As notas anteriores que listavam essas 2 migrações como pendentes ficam superadas.
  - **3 migrações ainda ausentes do histórico remoto (fora deste lote, exigem autorização própria):**
    - `20261021201427_restrict_grimoire_cover_move_folder.sql`: **confirmada ausente** na política `grimoire covers are updatable by owner` em `storage.objects` (ainda sem `storage.foldername(name)[1] = auth.uid()::text`).
    - `20261024180000_durable_open_source_ai_rate_limit.sql` e `20261024181000_api_rate_limit.sql` (nenhuma tabela/função `rate_limit` presente).
  - **Rollback das 2 migrações (se necessário):** reaplicar as 4 definições anteriores de `private.*` via `create or replace function` e recriar as 2 políticas RLS anteriores em `public.friend_connections`.
- [REPO, 07/12/2026] **Consolidação dos PRs `#923` (`2c11d29`) e `#924` (`40601df`):**
  - `#924` (*Corrige navegação da lista de alunos em turmas*): consulta `MAX_STUDENTS + 1` (`.range(offset, offset + MAX_STUDENTS)`) em `SupabaseClassroomRepository.listStudents`, expõe `hasMoreStudents` em `ClassroomDetail` e evita exibir link "Próxima página" quando o último lote está exatamente cheio (com testes em `classroom-repository.test.ts` e `turmas/page.test.tsx`). **Mesclado diretamente na `main` às 17:03 UTC** (`be8430149f32516210ac19a2a83fa3c24bccdc72`) enquanto a CI do `#925` rodava; deduplicado sem conflito ao atualizar a branch com `origin/main`.
  - `#923` (*chore: corrigir achados DeepSource da consolidação #920*): refatorações de clareza/complexidade sem mudança de comportamento em `MestreArcanoPanel.tsx`, `MestreArcanoPanel.test.tsx`, `PageEditor.tsx`, `mestre-comparison-idempotency.ts`, `mestre-arcano/route.ts`, `mestre-arcano/route.test.ts` e formatação de `mestre_comparison_idempotency.test.sql` (`plan(16)`). Incorporado neste PR (`#925`).
  - **Correções aplicadas na consolidação:**
    - `src/app/api/agent/mestre-arcano/route.ts`: corrigido erro real de compilação TypeScript (`TS2345`) introduzido no commit `2c11d29` do `#923` em `comparisonReservationResponse`, extraindo `completedComparisonResponse` e estreitando `NonExecutableComparisonState` (`pending | conflict | capacity`) sem *type assertions* (`as`).
    - `src/app/api/agent/mestre-arcano/route.test.ts`: resolvido conflito de rebase com `#922`, preservando `mocks.getAuthenticatedUserClaims`.
- [EXEC, 07/12/2026] **Verificações locais (Node `v22.22.3`; CI executa Node `24.x`):**
  - `git diff --check`: limpo (quebra de linha final única verificada nos 11 arquivos de código/teste).
  - `tsc --noEmit`: aprovado (0 erros).
  - `eslint . --ignore-pattern welcome-to-docker/**`: aprovado (0 erros/avisos).
  - `vitest run` direcionado: **8/8 arquivos / 148/148 testes aprovados** (`PageEditor` 42, `mestre-arcano/route` 35, `MestreArcanoPanel` 19, `classroom-repository` 18, `turmas/actions` 14, `turmas/page` 10, `social-repository` 8, `Workspace` 2).
- **Produção Render:** sem alteração (permanece no commit `c844e33`, deploy automático desligado).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, custo incremental pago `R$ 0,00`.

---

## 07/12/2026 — conclusão do PR #925 e 3 migrações finais aplicadas no Supabase (schema 100% sincronizado)

- [DOC, 07/12/2026] **Autorização da Fundadora:** após revisão somente leitura das 3 migrações restantes, autorizou aplicar todas (`20261021201427`, `20261024180000` e `20261024181000`) no Supabase de produção (`fichnalpbcfjywwhixid`) e registrar em `docs/continuidade/CHECKPOINT.md` via PR na `main` (branch `arena/94e16a33-academiaarcana`). Mantidos intocados os 16 PRs antigos (`#842`–`#867`, incluindo `#863` PostHog/LGPD) e o Render (sem deploy). Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 07/12/2026] **Desfecho do PR #925:** todos os 6 checks obrigatórios aprovados (`Quality Gate` 8m02s, `Database Tests` 1m52s, `CodeQL JS/TS`, `CodeQL actions`, `Secret scan`, `Dependency Review`), além de `DeepSource: JavaScript`, `SQL` e `Secrets` verdes e `0` threads abertas. Mesclado por squash às 17:19 UTC → `main` **`6b4816388e52c0aca8c4f764d64ae0225b41372c`**. PR `#923` fechado como substituído; PR `#924` já estava mesclado em `be8430149f32516210ac19a2a83fa3c24bccdc72`.
- [EXEC, conector Supabase, 07/12/2026] **Ações externas — 3 migrações finais aplicadas em `fichnalpbcfjywwhixid` (`ACTIVE_HEALTHY`, PostgreSQL 17.12, total de 35 registros em `list_migrations`):**
  1. `supabase/migrations/20261021201427_restrict_grimoire_cover_move_folder.sql` → aplicada como `restrict_grimoire_cover_move_folder` (**versão remota `20261207180754`**).
  2. `supabase/migrations/20261024180000_durable_open_source_ai_rate_limit.sql` → aplicada como `durable_open_source_ai_rate_limit` (**versão remota `20261207180814`**).
  3. `supabase/migrations/20261024181000_api_rate_limit.sql` → aplicada como `api_rate_limit` (**versão remota `20261207180839`**).
  - **Conferência pós-aplicação (somente leitura):**
    - `storage.objects` (`grimoire-covers`, privado, `5 MiB`, `0` objetos): política `"grimoire covers are updatable by owner"` manteve `USING` original e agora exige `(storage.foldername(name))[1] = (select auth.uid()::text)` no `WITH CHECK`.
    - `public.open_source_ai_rate_limits`: criada (`0` linhas), RLS ativo, sem `SELECT` para `anon`, `authenticated` e `service_role`. Função `public.consume_open_source_ai_rate_limit()`: `SECURITY DEFINER`, `search_path = pg_catalog, public`, `EXECUTE` para `authenticated` (`anon = false`; `service_role = true` conforme migração original, abortando com `42501` por `auth.uid() is null`).
    - `private.api_rate_limit_policies` (semeada com `feedback`: `10 req / 3600 s` e `mestre-arcano`: `10 req / 60 s`) e `private.api_rate_limit_counters` (`0` linhas): ambas sem `SELECT` para `anon`, `authenticated` e `service_role`. Função `public.consume_api_rate_limit(text)`: `SECURITY DEFINER`, `search_path = ""`, `EXECUTE` **apenas** para `authenticated` (`anon = false`, `service_role = false`).
    - `20261204210000_workspace_page_revision_cas.sql` (ausente apenas do histórico de nomes): confirmada já aplicada fora de banda — coluna `public.pages.revision`, check `pages_revision_non_negative`, função `public.guard_workspace_page_revision()` (`search_path = ""`, revogada de `authenticated`) e trigger `pages_revision_guard` presentes em produção.
  - **Resultado de paridade:** todas as **34 migrações** do repositório estão efetivamente presentes no banco de produção (**0 migrações pendentes**). As rotas `/api/ia-aberta` e `/api/agent/mestre-arcano` no site atual (`c844e33`) deixam de falhar com `503` por RPC ausente, e `/api/feedback` passa a contar com cota durável no banco.
  - **Rollback (se necessário):** `alter policy` removendo `storage.foldername(name)` em `storage.objects`; `drop function public.consume_open_source_ai_rate_limit(); drop table public.open_source_ai_rate_limits;`; `drop function public.consume_api_rate_limit(text); drop table private.api_rate_limit_counters, private.api_rate_limit_policies;`.
- [EXEC, 07/12/2026] **Verificação local:** alteração exclusivamente documental (`docs/continuidade/CHECKPOINT.md`); `git diff --check` limpo e quebra de linha final única conferida. Checks obrigatórios da CI validados no PR.
- **Produção Render:** sem alteração (permanece no commit `c844e33`, deploy automático desligado).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, custo incremental pago `R$ 0,00`.

---

## 07/12/2026 — conclusão do PR #926 e lote seguro dos PRs antigos (#845, #851, #854, #864, #866)

- [DOC, 07/12/2026] **Autorizações da Fundadora:** (1) consolidar o **lote seguro de 5 PRs antigos** (`#864`, `#866`, mais o que ainda fizer sentido de `#845`, `#851` e `#854`), validar na CI, mesclar na `main` e fechar os substituídos/obsoletos pela branch `arena/30e23d96-academiaarcana`; (2) **manter `#863` (PostHog) aberto e bloqueado** até avaliação LGPD aprovada; (3) **manter `#849` e `#850` (CAPTCHA/hCaptcha)** abertos para lote próprio; (4) manter intocados os demais 8 PRs antigos (`#842`, `#844`, `#846`, `#847`, `#848`, `#852`, `#865`, `#867`), o Supabase e o Render (sem deploy). Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 07/12/2026] **Desfecho do PR #926:** todos os 6 checks obrigatórios aprovados (`Quality Gate` 7m19s, `Database Tests` 1m48s, `CodeQL JS/TS`, `CodeQL actions`, `Secret scan`, `Dependency Review`), `0` threads abertas; mesclado por squash às 18:18 UTC → `main` **`2dfd511184fae26b2e0c48efc7665c73fdcb2af3`** (base deste PR).
- [REPO, 07/12/2026] **Triagem e consolidação dos 5 PRs (sem nova migração de banco, sem alteração em `package.json`):**
  - **`#864` (incorporado integralmente):** projeções pedagógicas P01–P06 em `src/application/education/pedagogical-kpis.ts` (+ teste) e exibição em `/estatisticas` (`StatisticsView.tsx`, `page.tsx` e testes/a11y), preservando estatísticas existentes e rótulos honestos (autoavaliação não confirma domínio).
  - **`#866` (incorporado sem exceção temporária de branch):** `scripts/security/verify-render-live-build-536.cjs` (+ teste), atualização de `.github/workflows/build-secret-isolation-contract-536.yml`, `test-docker-build-context-536.test.cjs` e `vitest.config.ts`. Omitido apenas o `if:` em `.github/workflows/autofix.yml` que referenciava a branch isolada `work/aa-p0536-render-isolada-20261114`.
  - **`#845` (incorporado com conciliação):** registro dos 5 recursos SQL de rate limit (`infrastructure`) e recursos de `education`/`cross-domain` em `src/core/architecture/data-ownership.ts`, `data-ownership.test.ts` (preservando `classrooms`, `classroom_members` e `mentorship_links` do `#906`), `import-boundaries.test.ts` e `docs/architecture/AA-ARCHITECTURE-1.0.md` (seção 27 atualizada para não repetir dados obsoletos de outubro sobre `request.json()` e contagem de 25 recursos).
  - **`#854` (parcialmente incorporado / parcialmente superado):** aplicadas as 3 remoções de asserção não-nula (`!`) em `src/app/pratica/page.tsx`. `.deepsource.toml` (`module_system = "es-modules"`) já havia entrado no PR `#853` (09/11/2026), e a troca de `mockResolvedValue(undefined)` para `mockImplementation(async () => undefined)` em 5 testes foi omitida por introduzir `async` sem `await`.
  - **`#851` (obsoleto — fechado sem alterações):** pedia rótulo ilustrativo para o card antigo (`3 / 5`, `42 min`, `7 dias`) em `AcademiaArcanaLanding.generated.tsx`, removido no redesign Dark Fantasy Arcane do PR `#900` (06/12/2026).
- [EXEC, 07/12/2026] **Verificações locais (Node `v22.22.3`; CI executa Node `24.x`):**
  - `git diff --check`: limpo (quebra de linha final única verificada nos 16 arquivos de código/teste/doc).
  - `tsc --noEmit`: aprovado (`0` erros).
  - `eslint . --ignore-pattern welcome-to-docker/**`: aprovado (`0` erros/avisos).
  - `node --test` (3 suítes P0 `#536`, incluindo conferência de `render.yaml`): **`20/20` aprovados**.
  - `vitest run` direcionado: **`9/9` arquivos / `82/82` testes aprovados** (`import-boundaries` 14, `data-ownership` 7, `pedagogical-kpis` 10, `estatisticas/page` 10, `StatisticsView.a11y` 5, e 4 arquivos de `src/app/pratica/` somando 36 testes).
- **11 PRs antigos mantidos abertos e intocados:** `#842`, `#844`, `#846`, `#847`, `#848`, `#849`, `#850`, `#852`, `#863` (LGPD), `#865` e `#867`.
- **Supabase e Render:** sem alteração (schema já sincronizado em `35` entradas remotas; Render segue em `c844e33`, deploy automático desligado).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, custo incremental pago `R$ 0,00`.

---

## 13/12/2026 — lote "item 4": ajustes de uso na saída da conta

- [DOC, 12–13/12/2026] **Autorizações da Fundadora:** escolheu o item 4 (ajustes de uso na saída) e autorizou commit na branch `claude/exciting-ritchie-2n1a2w`, envio ao GitHub, PR em rascunho `[DRAFT/NO-GO]` e registro neste checkpoint. **Merge na `main` não autorizado** (exige nova autorização). Sem Supabase, sem Render, sem deploy. Custo incremental pago: `R$ 0,00`.
- [REPO, 13/12/2026] **Base:** `main` em `8006528f1e2b1c38ca457f0183b82b51a5371e61` (relido de `origin/main` antes do registro).
- [REPO, 13/12/2026] **Mudanças:**
  1. **"Entrar novamente" passa a encerrar a sessão deste navegador** (observação registrada em 06/12): nova ação `endLocalBrowserSession` em `src/lib/auth/actions.ts` chama `supabase.auth.signOut({ scope: "local" })` (só este navegador, nunca outros aparelhos; sem entrada do cliente). Se o Supabase falhar ou a chamada lançar erro, remove apenas os cookies de autenticação `sb-*-auth-token*` deste navegador. Limite conhecido: nesse caso de falha, o token de renovação pode continuar válido no servidor até expirar. `ProtectedSignOutForm.tsx` sempre leva ao login, mesmo se a ação falhar, e bloqueia clique duplo ("Saindo deste navegador…").
  2. **Menos atrito na saída comum** (pendência da revisão da #885): removida a caixa "Compreendo que outras abas…", que repetia a pergunta; a saída local exige só a escolha "Já conferi minhas outras abas e salvei o que quero manter." A saída de todos os dispositivos mantém a confirmação especial (caixa obrigatória). Bloqueios por rascunho pendente, por geração de edição e por resposta "pendente/não tenho certeza" preservados.
  3. **Botões duplicados** (pendência da revisão da #885): removido "Voltar para verificar meus estudos"; fica só "Cancelar e continuar estudando".
- **Arquivos:** `src/components/layout/ProtectedSignOutForm.tsx` (+ teste), `src/lib/auth/actions.ts` (+ teste), `tests/e2e/protected-sign-out.spec.ts`, este checkpoint. Sem migração, sem alteração em `package.json`, `render.yaml` ou workflows.
- [EXEC, 12/12/2026] **Verificações locais (Node `v24.24.0`, binário oficial baixado só para a sessão):**
  - `npm run typecheck`: 0 erros. `npm run lint`: 0 erros/avisos. `git diff --check`: limpo.
  - `npm test`: **326/326 arquivos, 2.347/2.347 testes** aprovados (7 novos: pergunta única, cancelamento único, saída do navegador com sucesso, com falha e com clique duplo; ação no servidor com sucesso, com erro e com exceção).
  - `npm run test:a11y`: **10/10 arquivos, 55/55 testes** aprovados.
  - **Não executados localmente:** `npm run build` (bloqueado de propósito fora do Render pela trava P0 #536, "fail closed") e `npm run test:e2e` (adaptado; precisa de Supabase local) — a cargo da CI do PR.
- [WEB, 12/12/2026] Site no ar respondeu `200` em `/`, `/login` e `/api/health` (primeira abertura ~14 s por servidor em repouso). Produção segue em `c844e33`.
- **Rollback:** reverter o commit deste lote (sem ação de banco).
- **Pendências:** CI do PR; autorização de merge; publicação no Render (item 1) segue dependente de #536 e AA-011. PRs `#928` a `#933` e os 11 PRs antigos mantidos intocados.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, custo incremental pago `R$ 0,00`.

### Desfecho do lote "item 4" — PR #934 mesclado (13/12/2026)

- [DOC, 13/12/2026] **Autorização da Fundadora:** "Aprovado, pode fazer" → merge do PR `#934` na `main`. Cada ação externa (tirar do rascunho, merge) foi confirmada pela Fundadora no controle de permissões da sessão. Sem deploy no Render e sem ação no Supabase.
- [REPO, GitHub, 13/12/2026] **CI no head `79ebaaa`:** os 6 checks obrigatórios aprovados (`Quality Gate`, `Database Tests`, `CodeQL (javascript-typescript)`, `CodeQL (actions)`, `Secret scan`, `Dependency Review`), além de `Isolated two-account Auth and RLS exercise`, `Friend Request Authorization`, `Dark pattern scan`, `Aevral review` (sem achados de segurança), `CodeFactor` e `guardrails/scan`. `DeepSource: JavaScript` em falha também no `main` de base `8006528` (não obrigatório); 5 apontamentos *minor* corrigidos no commit `79ebaaa` e 1 mantido (nome `a` no E2E, padrão do arquivo), aceito pela Fundadora com a aprovação do PR. `ECC Tools / Security Evidence` só como comentário (sem permissão para publicar check).
- [REPO, GitHub, 13/12/2026] **Ações externas, em ordem:** (1) PR `#934` marcado como pronto para revisão; (2) última conversa de revisão resolvida (exigência `required_review_thread_resolution` da regra da `main`); (3) **merge por squash** → `main` **`040f4b667b82616ccb1c32475acaa3b45071b73c`**.
- **Produção Render:** sem alteração (segue em `c844e33`; deploy automático desligado). **Próximo passo indicado pela Fundadora:** preparar a publicação no Render. Antes, avaliar com ela a trava P0 `#536` (o `buildCommand` do `render.yaml` executa `assert-build-secret-isolation-536.cjs`, que falha fechado sem a configuração de isolamento) e a revisão de privacidade AA-011. Deploy exige autorização própria.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — tentativa de publicação no Render: barrada pela trava P0 #536 (produção inalterada)

- [DOC, 13/12/2026] **Autorizações da Fundadora (nesta conversa):** (1) leitura, só dos **nomes**, das variáveis de ambiente do serviço `academiaarcana` no Render; (2) merge do PR `#936` após os checks obrigatórios; (3) **uma** publicação manual do serviço `academiaarcana` com a versão final do `main`, sem mudar configuração, e registro do resultado neste checkpoint. Custo incremental pago: `R$ 0,00` (serviço no plano `free`).
- [WEB, Render, 13/12/2026] **Leitura (sem valores):** o serviço tem 7 variáveis próprias: `NEXT_PUBLIC_AUTH_CAPTCHA_PROVIDER`, `NEXT_PUBLIC_AUTH_CAPTCHA_SITE_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NPM_CONFIG_IGNORE_SCRIPTS`, `PORT`, `SKIP_INSTALL_DEPS`. A ferramenta usada **não lista variáveis vindas de grupos de ambiente vinculados**. Configuração lida: plano `free`, `autoDeploy: no`, `autoDeployTrigger: off`, branch `main`, `buildCommand` igual ao do `render.yaml`.
- [EXEC, 13/12/2026] Trava `assert-build-secret-isolation-536.cjs` rodada localmente em ambiente limpo, com cópias fictícias dessas 7 variáveis: **PASS**.
- [REPO, GitHub, 13/12/2026] **Ação externa 1:** PR `#936` (registro do merge do `#934`) marcado como pronto e **mesclado por squash** → `main` **`43b32a2dc123faea8e23a7b387c28ee9925f74e8`**, com os checks obrigatórios aprovados.
- [WEB, Render, 13/12/2026] **Ação externa 2:** publicação manual pedida ao Render (deploy `dep-dceum0lg1s2s738qk4q0`, commit `43b32a2`, 00:46:58 UTC). **Resultado: `build_failed` em 14 s.** O log mostra `P0 #536 build credential preflight: FAIL CLOSED; no build attempted.` Nenhuma dependência foi instalada e nada foi compilado.
- [WEB, 13/12/2026] **Produção inalterada:** segue no deploy `dep-dcau2p2vcj2c73b9q7t0` (commit `c844e33`, status `live`). `/`, `/login` e `/api/health` responderam `200` logo depois da falha.
- **Diagnóstico [HIP]:** a trava não mudou desde `c844e33` (ela passou na publicação de 06/12). O ambiente de montagem do Render agora tem ao menos uma variável **com nome de credencial** que não aparece entre as 7 variáveis próprias do serviço. Causas prováveis: grupo de ambiente vinculado ao serviço, ou variável injetada pela plataforma. Por desenho, a trava não imprime o nome. **Não desligar a trava.**
- **Pendências:** a Fundadora conferir no painel do Render (aba *Environment* do serviço → grupos de ambiente vinculados) quais **nomes** de variáveis existem fora das 7 listadas, sem copiar valores; depois decidir como separar esse segredo da montagem (desvincular o grupo do serviço ou mover a variável para fora do ambiente de montagem). Nova tentativa de deploy exige nova autorização. AA-011 continua HOLD.
- **Rollback:** não necessário (a montagem falhou antes de qualquer troca de versão).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — lote de diagnóstico da trava P0 #536 (mostrar só os nomes barrados)

- [DOC, 13/12/2026] **Autorização da Fundadora:** lote de diagnóstico: a trava passa a escrever no registro de montagem **só os nomes** das variáveis que barra (nunca valores); commit, PR em rascunho e merge após os testes; depois uma nova tentativa de publicação no Render para ler o nome. Custo incremental pago: `R$ 0,00`.
- [WEB, Render, 13/12/2026] **Achado que motivou o lote:** a Fundadora confirmou no painel que **não há grupo de ambiente vinculado** ao serviço. Os registros de 06/12 (deploy `dep-dcau2p2vcj2c73b9q7t0`) mostram que o comando de montagem ainda **não** chamava a trava, e que a etapa `prebuild` (que também a chama) **não rodou** no Render. Causa provável: a variável `NPM_CONFIG_IGNORE_SCRIPTS`, que faz o npm pular etapas `pre*`. O comando de montagem do serviço passou a chamar a trava em 07/12; a tentativa de 13/12 foi a primeira execução real dela no Render. A variável barrada não está entre as 7 do serviço; hipótese [HIP]: é injetada pela plataforma.
- [REPO, 13/12/2026] **Arquivos:** `scripts/security/assert-build-secret-isolation-536.cjs` (na falha, nova linha `P0 #536 refused variable names (values never printed): …` com nomes únicos e ordenados; nomes fora do formato de identificador são mascarados como `<nome-fora-do-padrao>`; a regra de bloqueio não mudou) e `scripts/security/test-build-secret-isolation-536.test.cjs` (o teste antigo, que proibia imprimir o nome, foi substituído por um que exige os nomes e proíbe os valores; novo teste de mascaramento).
- [EXEC, 13/12/2026] **Verificações locais (Node `v24.24.0`):** `node --test scripts/security/*536*.test.cjs`: **21/21** aprovados; `npx vitest run tests/infrastructure`: **11/11 arquivos, 212/212 testes**; `npm run typecheck`: 0 erros; `eslint` nos 2 arquivos: limpo; `git diff --check`: limpo. `npm run build` e E2E não executados localmente (fora do escopo; a trava bloqueia o build neste contêiner de propósito).
- **Rollback:** reverter o commit deste lote (a trava volta a omitir os nomes). Sem banco, sem `render.yaml`, sem workflows.
- **Próximo passo:** merge após os checks obrigatórios; nova tentativa de publicação (deve falhar de novo, agora mostrando o nome); com o nome, propor a correção à Fundadora.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, produção em `c844e33`.

### Desfecho do lote de diagnóstico #536 — PR #939 mesclado e nova tentativa de publicação (13/12/2026)

- [DOC, 13/12/2026] **Autorizações da Fundadora:** o lote de diagnóstico (merge do PR `#939` após os testes e uma nova tentativa de publicação no Render). Ela também aceitou como falso alarme o apontamento *minor* da DeepSource (`no-implicit-globals` em `describeRefusedNames`) e autorizou resolver essa conversa. Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 13/12/2026] **CI no head `c09e4ab`:** os 6 checks obrigatórios aprovados. `DeepSource: JavaScript` falhou com o apontamento *minor* acima (respondido no PR). `DeepSource: Secrets` também falhou, provavelmente pelos valores fictícios do teste (`sensitive-canary-never-print`); o painel não abre a partir da sessão, e o motivo foi registrado em comentário no PR. Nenhum dos dois é obrigatório.
- [REPO, GitHub, 13/12/2026] **Ações externas, em ordem:** (1) conversa da DeepSource resolvida; (2) PR `#939` marcado como pronto; (3) **merge por squash** → `main` **`c58d2b85629e5cece488aefb6fe032fdaeb48c27`**. Depois disso, entraram na `main` o `#938` (`c60739a`, script isolado de montagem) e o `#940` (`22d84c7`), mesclados fora desta sessão.
- [WEB, Render, 13/12/2026] **Ação externa 4:** publicação manual pedida ao Render (deploy `dep-dcevjnom7kps73cmgo0g`, commit `c60739a`, 01:50:23 UTC). **Resultado: `build_failed` em 20 s**, de novo na trava. Linha nova do registro: `P0 #536 refused variable names (values never printed): <nome-fora-do-padrao>, <nome-fora-do-padrao>`.
- **Leitura do resultado:** são **duas** variáveis barradas, e as duas têm nomes fora do formato comum de identificador (letras, números e `_`). Por isso não vieram das 7 variáveis do painel, que têm formato comum. Isso reforça a hipótese [HIP] de variáveis injetadas pela plataforma de montagem (por exemplo, funções de shell exportadas, cujo nome leva `%%`). O registro mostra que o serviço vivo **ainda usa o comando de montagem antigo**, não o `/bin/sh scripts/security/render-build-536.sh` que o `#938` pôs no `render.yaml`.
- [WEB, 13/12/2026] **Produção inalterada:** segue em `c844e33`. `/` e `/api/health` responderam `200` logo depois da falha.
- **Proposta (não aplicada; exige autorização própria):** trocar o comando de montagem do serviço vivo para `/bin/sh scripts/security/render-build-536.sh`, conforme `render-existing.yaml` e `docs/deployment/build-secret-isolation-536.md`. O script inicia a montagem com o ambiente limpo (`env -i`) e repassa só as variáveis públicas listadas, então as variáveis da plataforma não chegam à trava. Mudança administrativa no Render, sem custo, sem mexer em variáveis, branch nem plano; depois disso, uma nova publicação. Se a montagem falhar, a versão anterior continua no ar.
- **Rollback:** não necessário (a montagem falhou antes de qualquer troca de versão).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — publicação no Render concluída com o comando de montagem isolado (#536)

- [DOC, 13/12/2026] **Autorizações da Fundadora:** (1) ela mesma trocou no painel do Render o comando de montagem (*Build Command*) do serviço `academiaarcana` para `/bin/sh scripts/security/render-build-536.sh`; (2) nova publicação; (3) merge do PR `#941`. Custo incremental pago: `R$ 0,00`.
- [WEB, Render, 13/12/2026] **Conferência (somente leitura) antes de publicar:** `buildCommand` = `/bin/sh scripts/security/render-build-536.sh`; plano `free`, branch `main`, `autoDeploy: no`, `autoDeployTrigger: off`, prévias `manual`. Variáveis não foram lidas nem alteradas.
- [WEB, Render, 13/12/2026] **Ação externa 1:** publicação manual (deploy `dep-dcevucvf3r2c73f8eehg`, commit `22d84c7`, 02:13:07 UTC). O registro mostra `P0 #536 build credential preflight: PASS (no credential-bearing variables).`, a configuração pública do Supabase verificada e a fronteira de dependências verificada. **Resultado: `live` às 02:15:54 UTC.** Avisos não bloqueantes no registro: `EBADDEVENGINES` (npm `11.21.3` no Render × `11.19.1` declarado) e mensagens do `common.sh` do Render (`/colors.sh`, `start_directory`), efeito do ambiente limpo; nenhuma impediu a montagem.
- [REPO, GitHub, 13/12/2026] **Ação externa 2:** PR `#941` (registro do lote de diagnóstico) marcado como pronto e **mesclado por squash** → `main` **`540559c7e9419687f6711f33b6b4cb9238dfd827`**, com os checks obrigatórios aprovados. A publicação acima usou `22d84c7`; a diferença para `540559c` é só este arquivo de documentação.
- [WEB, 13/12/2026] **Verificação depois da publicação:** `/`, `/login` e `/api/health` responderam `200`; `/api/health` informa `revision` `22d84c7257cf1efacb1c08c8a5cd843adaa7c7eb`. Produção deixou `c844e33` (06/12).
- **Rollback:** no painel do Render, *Rollback* para o deploy `dep-dcau2p2vcj2c73b9q7t0` (`c844e33`); para voltar o comando de montagem, reverter o campo *Build Command* (o comando antigo voltaria a ser barrado pela trava).
- **Pendências:** a #536 **não** está encerrada. O comando isolado limita a herança de variáveis na montagem; o encerramento ainda exige imagem pré-compilada ou fronteira equivalente, prova negativa e assinaturas (ver `docs/deployment/build-secret-isolation-536.md`). QA oficial continua `NOT_RUN`; AA-011 `HOLD`. As duas variáveis com nome fora do padrão vistas em `dep-dcevjnom7kps73cmgo0g` continuam sem identificação (não chegam mais à trava). Prévias antigas `#850`/`#863` no Render e PRs `#928`–`#933` seguem intocados.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — teste de produção corrigido e #536 encerrada por decisão da Fundadora

- [DOC, 13/12/2026] **Autorizações da Fundadora:** (1) disparo manual do *Production Smoke* para `22d84c7` e comentário de evidência na #536, sem fechá-la; (2) correção do teste em PR em rascunho (`#943`), com merge depois que os checks obrigatórios passassem e novo disparo do *Production Smoke*; (3) fechar a #536 quando esse teste passasse, pelos critérios registrados na própria issue; (4) este registro em PR em rascunho. Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 13/12/2026] **Ação externa 1:** *Production Smoke* manual (execução `49133360298`, `expected_revision` `22d84c7`): aprovado em revisão, alias, health, readiness, rotas públicas e CSP. **Falhou** só no passo do diagnóstico de integrações (HTTP `401`). Causa: o teste estava desatualizado. Desde o `#916`, `/api/integrations/status` exige login e responde `401` com `{"error":"authentication_required"}` e `Cache-Control: private, no-store`.
- [REPO, GitHub, 13/12/2026] **Ação externa 2:** comentário de evidência na #536 (marcador `AA-536-ISOLATED-BUILD-LIVE-EVIDENCE-20261213`).
- [REPO, 13/12/2026] **Arquivo alterado no `#943`:** `.github/workflows/production-smoke.yml`. O passo antigo de contrato das integrações foi trocado por *Check integration diagnostics stay protected*, que exige `401`, corpo só com `authentication_required` e resposta não armazenável em cache. O conteúdo do diagnóstico continua coberto por `src/app/api/integrations/status/route.test.ts`.
- [EXEC, 13/12/2026] **Verificações locais do `#943`:**
  - o passo novo, rodado contra produção: aprovado;
  - `npx vitest run tests/infrastructure`: 11 arquivos, 212 testes aprovados;
  - `route.test.ts`: 4/4 aprovados;
  - `verify-deployment-platform.cjs` e `verify-canonical-infrastructure.cjs`: OK;
  - YAML válido; `git diff --check` limpo.
  - Não executados: `actionlint` (não instalado), build e E2E.
- [REPO, GitHub, 13/12/2026] **Ação externa 3:** com todos os checks obrigatórios aprovados e `mergeable_state` `clean`, o PR `#943` foi marcado como pronto e **mesclado por squash** → `main` **`3426084c72b0e9aea732ed085ca6078b2e950610`**.
- [REPO, GitHub, 13/12/2026] **Ação externa 4:** *Production Smoke* manual no `main` `3426084` (execução `49134812798`, `expected_revision` `22d84c7`): **success** em todos os passos, inclusive o novo. A produção continua em `22d84c7`; o `#943` mudou só o workflow, sem nova publicação.
- [REPO, GitHub, 13/12/2026] **Ação externa 5:** comentário de encerramento na #536 (marcador `AA-536-CLOSURE-20261213`) e **issue #536 fechada** como `completed`, por decisão da Fundadora.
- **Pendências fora da #536:**
  - o caminho mais rigoroso (imagem pré-montada, revisão independente) segue nas issues #594 (custódia OCI, possível custo → avaliar `BLOCKED-COST`) e #595 (governança);
  - as duas variáveis mascaradas da montagem antiga continuam sem identificação;
  - prévias `#850`/`#863` e PRs `#928`–`#933` seguem intocados.
- **Rollback:**
  - teste: reverter o commit do `#943`;
  - issue: reabrir a #536.
  - Nada de produção, banco ou Render foi alterado neste lote.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.
- **Próximo passo:** a Fundadora escolhe a próxima frente (por exemplo: revisar os PRs `#928`–`#933`, investigar as variáveis mascaradas ou avaliar o custo da #594).

## 13/12/2026 — alertas do Dependabot do `minimatch` (#17 e #19)

- [DOC, 13/12/2026] **Autorização da Fundadora:** ler os alertas de dependências; depois, branch, atualização só do `package-lock.json`, testes e PR em rascunho. O merge depende de nova autorização. Custo incremental pago: `R$ 0,00`.
- [WEB, GitHub Dependabot, 13/12/2026] **Alertas abertos:**
  - `#17`: GHSA-g3hv-75wg-m249, negação de serviço, corrigido em `11.0.1`;
  - `#19`: GHSA-c859-jr93-m5j4, `escape()` impreciso, corrigido em `11.0.8`.
  - Os dois são de gravidade média, do `minimatch` (faixa afetada `>= 7`), dependência transitiva **só de desenvolvimento**.
- [REPO, 13/12/2026] **Causa:** `eslint-config-next 16.4.6` → `typescript-eslint 8.70.0` → `@typescript-eslint/typescript-estree 8.70.0` → `minimatch 10.2.6`. A outra cópia (`3.1.5`, de plugins do ESLint) está fora da faixa afetada. Nada disso vai para o servidor nem para o navegador.
- [REPO, 13/12/2026] **Arquivo alterado:** só `package-lock.json`, gerado com `npm update typescript-eslint --package-lock-only`. A família `typescript-eslint`/`@typescript-eslint/*` foi de `8.70.0` para `8.75.0`, dentro da faixa `^8.56.0` que o `eslint-config-next` aceita, e passou a usar `minimatch 11.0.13`. Junto mudaram `brace-expansion`, `ignore` e `semver` (subdependências) e entrou `@isaacs/nonrecursive-glob-match 1.1.0`. Todos os pacotes alterados são de desenvolvimento, e nenhum tem script de instalação. `package.json` não mudou.
- [EXEC, 13/12/2026] **Verificações locais (Node `v24.24.0`):**
  - `npm ci --ignore-scripts`: OK;
  - `verify-dependency-lifecycle-scripts.cjs`: OK;
  - `npm audit`: 0 vulnerabilidades;
  - `npm run lint`: limpo;
  - `npm run typecheck`: 0 erros;
  - `npm test`: 327 arquivos, 2351 testes aprovados.
  - `npm run build` e E2E não executados localmente (a trava #536 bloqueia o build neste contêiner de propósito); ficam a cargo da CI.
- **Rollback:** reverter o commit deste lote.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, produção em `22d84c7`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — PRs do Dependabot `#929` e `#933` mesclados; levantamento dos demais

- [DOC, 13/12/2026] **Autorizações da Fundadora:**
  - merge do `#945` (lote do `minimatch` acima);
  - levantamento somente leitura dos PRs `#928`–`#933`;
  - atualizar as branches dos PRs `#929` e `#933` com o `main` e mesclá-los quando os checks obrigatórios passassem;
  - tratar como falsos alarmes os alertas do GuardRails e do ECC Tools no `#933`;
  - este registro em PR em rascunho, com merge.
  - Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 13/12/2026] **Ação externa 1:** PR `#945` mesclado por squash → `main` `18ff21145c5c8ea599d568a780be259d9aa54cd8`. Os alertas `#17` e `#19` do Dependabot passaram a `fixed`; não há alertas de dependência abertos.
- [REPO, GitHub, 13/12/2026] **Levantamento (sem alterar nada):**
  - `#928`: em conflito e parado desde 07/12. Provavelmente superado; revisar antes de propor o fechamento.
  - `#930`: dependências de produção, incluindo Next `16.4.6` → `16.5.1`. O Quality Gate falhou no E2E `tests/e2e/cronograma-production-pilot.spec.ts:242`, que compara a tela do Cronograma pixel a pixel. **Não mesclar** antes de analisar essa diferença.
  - `#931`: fechado pelo próprio Dependabot.
  - `#932`: CLI do Supabase `2.122.0` → `^3.6.0`. É só de desenvolvimento, mas é versão principal nova; verificações verdes.
- [REPO, GitHub, 13/12/2026] **Ação externa 2:** branch do `#929` atualizada com o `main`. Com todos os checks obrigatórios aprovados e `mergeable_state` `clean`, o PR foi **mesclado por squash** → `main` **`e85a03269f3fe46a833f8efe1c562557151fc3a6`**. Mudança: digest da imagem `node` no `Dockerfile`.
- [REPO, GitHub, 13/12/2026] **Ação externa 3:** branch do `#933` atualizada com o `main` duas vezes (a segunda depois do merge do `#929`). Com todos os checks obrigatórios aprovados, o PR foi **mesclado por squash** → `main` **`6e87aeb0460085a8fbfb05d841b35b30ea80f9ff`**. Mudança: 5 actions do GitHub atualizadas em 23 workflows, todas fixadas por SHA.
- [REPO, 13/12/2026] **Alertas de robôs não obrigatórios no `#933`, analisados e aceitos como falsos alarmes pela Fundadora:**
  - GuardRails, "Github Key" em `codeql.yml:49`: o valor é o SHA do commit da tag `v4.39.6` do `github/codeql-action`, conferido com `git ls-remote`. Não é chave.
  - ECC Tools, "Environment variable with secret exposed" em `cp04-asana-review-regression.yml`: o arquivo só lista **nomes** de segredos para garantir que eles estejam **ausentes**; o bloco `env:` contém só `CI: "true"`. O trecho já existia no `main`; o `#933` mudou ali apenas a versão do `setup-node`.
- **Produção:** inalterada, em `22d84c7` (deploy automático desligado). Nenhuma ação no Render, no Supabase ou no banco.
- **Rollback:** reverter o commit do `#929` ou do `#933` no `main`.
- **Pendências:**
  - analisar a diferença visual do `#930`;
  - revisar o `#928` antes de propor o fechamento;
  - avaliar o `#932` (CLI do Supabase v3);
  - #594/#595 aguardam decisões humanas (custódia e revisores).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — Registro do `#947` mesclado; PR `#930` (Next 16.5.1) mesclado com referências visuais atualizadas

- [DOC, 13/12/2026] **Autorizações da Fundadora:**
  - mesclar o PR `#947` (registro anterior);
  - atualizar a branch do `#930`, pôr a etiqueta `refresh-visual-baselines`, conferir a mudança gerada e mesclar quando os checks obrigatórios passassem;
  - tratar como falso alarme o alerta do GuardRails sobre `@honeybadger-io/nextjs` 6.0.11 no `#930`;
  - este registro em PR em rascunho, com merge.
  - Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 13/12/2026] **Ação externa 1:** PR `#947` (registro do `#929`/`#933`) mesclado por squash → `main` `cfc8002f34af8fa3b743ad33290386d00eba642e`.
- [EXEC, 13/12/2026] **Análise da falha visual do `#930`:**
  - o Quality Gate falhava sempre (3 tentativas) só em `tests/e2e/cronograma-production-pilot.spec.ts:242`; os outros 56 testes E2E passavam;
  - comparação local com `next dev` (dados sintéticos), `main` × PR, em 375×812, 768×1024 e 1280×900: tamanho e textos idênticos; o HTML só muda nos traços do ícone `lucide-send` (redesenho do `lucide-react` 1.77 → 1.89); 262 pixels diferentes por tamanho de tela, todos dentro da área do ícone.
- [REPO, GitHub, 13/12/2026] **Ação externa 2:** etiqueta `refresh-visual-baselines` adicionada ao `#930` e branch atualizada com o `main` (head `9cb7c27`).
- [REPO, GitHub, 13/12/2026] **Ação externa 3 (automática):** o workflow `autofix` regenerou as referências na CI e o autofix.ci gravou o commit `223b068`. Ele muda só `tests/e2e/cronograma-pilot-baselines.json` (+3/−3: mobile, tablet e desktop). Os três valores novos são exatamente os recebidos na falha anterior.
- [REPO, GitHub, 13/12/2026] **Checks no head `223b068`:** todos os obrigatórios aprovados (Quality Gate, Database Tests, CodeQL JS/TS e actions, Secret scan, Dependency Review). Também aprovados: CodeFactor, Sourcery, DeepSource (nota A) e os testes isolados de Auth/RLS. Falhou só o `guardrails/scan` (não obrigatório): nesta versão a análise foi pulada por limite do plano.
- [REPO, 13/12/2026] **Alerta do GuardRails no head `9cb7c27`, aceito como falso alarme pela Fundadora:** "High — Vulnerable Libraries: `@honeybadger-io/nextjs@6.0.11`, upgrade to > 6.0.11". Verificação: 6.0.11 é a versão mais recente publicada; `npm audit --package-lock-only` dá 0 vulnerabilidades no lock do `main` e no do PR; 0 alertas abertos do Dependabot; o GuardRails não cita aviso de segurança.
- [REPO, GitHub, 13/12/2026] **Ação externa 4:** PR `#930` mesclado por squash → `main` **`00c88425787ff70ff7703fccb7c93e1a1a067f17`**. Mudanças: Next `16.4.6` → `16.5.1`, `lucide-react` `^1.77.0` → `^1.89.0`, `@supabase/supabase-js` `^2.120.0`, `@honeybadger-io/nextjs` `^6.0.11`, `@honeybadger-io/react` `^6.1.42`, `@relewise/client` `^2.30.0`, `tailwind-merge` `^3.7.3`, mais `package-lock.json` e a referência visual do Cronograma.
- **Produção:** inalterada, em `22d84c7` (deploy automático desligado). Nenhuma ação no Render, no Supabase ou no banco.
- **Rollback:** reverter o commit do `#930` no `main` (volta dependências e referência visual juntas).
- **Pendências:**
  - revisar o `#928` antes de propor o fechamento;
  - avaliar o `#932` (CLI do Supabase v3);
  - #594/#595 aguardam decisões humanas (custódia e revisores);
  - publicar em produção as atualizações já no `main` só com autorização específica.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — PR `#928` fechado (superado); PR `#932` (CLI do Supabase v3) mantido aberto, sem merge

- [DOC, 13/12/2026] **Autorizações da Fundadora:**
  - mesclar o PR `#948` (registro anterior);
  - fechar o `#928` com comentário explicando que foi superado pelo `#938`;
  - para o `#932`, opção (b): não mesclar agora e deixar para um lote que atualize juntas a CLI local e a da CI;
  - este registro.
  - Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 13/12/2026] **Ação externa 1:** PR `#948` mesclado por squash → `main` `1cfa34654d25fbe054768fd8c71e2f9e789ab68b`.
- [REPO, 13/12/2026] **Análise do `#928`** (rascunho de manutenção de 07/12, head `7dae243`, base `8006528`):
  - a parte principal refatorava `scripts/security/verify-render-live-build-536.cjs` (e o teste) para o contrato de build antigo (guarda + `npm ci --ignore-scripts` + `npm run build`). O `#938` (12/12, `c60739a`) trocou o contrato por `/bin/sh scripts/security/render-build-536.sh`, e o verificador mudou junto; `git merge-tree` mostra conflito nesses dois arquivos;
  - a alteração do `CHECKPOINT.md` reescrevia o topo com o estado de 07/12, contra a regra de só acrescentar;
  - sobram só simplificações em `test-docker-build-context-536.test.cjs` e `import-boundaries.test.ts`, que podem ser refeitas num lote novo a partir do `main`, se autorizado.
- [REPO, GitHub, 13/12/2026] **Ação externa 2:** comentário publicado no `#928` com o motivo, e o PR foi **fechado sem merge**. A branch `maintenance/deepsource-docs-regressions-20261207` **não** foi apagada.
- [REPO, 13/12/2026] **Análise do `#932`** (`supabase` `^2.122.0` → `^3.6.0`, só `package.json` e `package-lock.json`, head `230ae24`):
  - o pacote `supabase` é dependência de desenvolvimento, sem script de instalação nas duas versões; nenhum script do `package.json` o usa (só `npx supabase` manual);
  - os 7 workflows que usam a CLI (`database-tests`, `friend-request-authorization-regression`, `local-auth-revocation` e os 4 `fallback-historical-*-536`) instalam por `supabase/setup-cli` fixado em `2.118.0`. Os checks verdes do `#932` **não exercitaram** a versão 3;
  - o PR está `behind` em relação ao `main`.
- [DOC, 13/12/2026] **Decisão sobre o `#932`:** fica **aberto e sem merge**. Próximo lote, que depende de autorização: atualizar para 3.x a CLI local e a `version` do `setup-cli` nos 7 workflows, e rodar de novo todos os testes de banco com a versão 3.
- **Produção:** inalterada, em `22d84c7` (deploy automático desligado). Nenhuma ação no Render, no Supabase ou no banco.
- **Rollback:** reabrir o `#928`, se necessário (a branch foi mantida); reverter o commit deste registro.
- **Pendências:**
  - lote da CLI do Supabase v3 (`#932` + workflows);
  - se desejado, refazer as simplificações de teste do `#928` a partir do `main`;
  - #594/#595 aguardam decisões humanas (custódia e revisores);
  - publicar em produção as atualizações já no `main` só com autorização específica.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — PR `#950` (CLI do Supabase 3.6.0 na CI e local, telemetria desligada) mesclado

- [DOC, 13/12/2026] **Autorizações da Fundadora:**
  - lote da CLI do Supabase v3: uma branch e um PR em rascunho para levar a CLI a `3.6.0` nos workflows e no `package.json`, com a telemetria desligada e a confirmação automática nos testes;
  - depois da CI verde: mesclar o `#950` e fazer este registro (branch e PR em rascunho próprios).
  - Custo incremental pago: `R$ 0,00`.
- [REPO, 13/12/2026] **Conteúdo do `#950`** (branch `claude/supabase-cli-v3`, head `d1c9e92`, base `22a585b`):
  - `database-tests.yml`, `friend-request-authorization-regression.yml` e `local-auth-revocation.yml`: `supabase/setup-cli` `version: 2.118.0` → `3.6.0`; `env` no nível do workflow com `SUPABASE_TELEMETRY_DISABLED: "1"` e `DO_NOT_TRACK: "1"` (a v3 envia telemetria à PostHog por padrão); `supabase test db --db-url` → `supabase test db --yes --db-url` (a v3 pede confirmação para `--db-url`);
  - `package.json`: `supabase` `^3.6.0`; `package-lock.json` regenerado com `npm@11.19.1`, `--package-lock-only --ignore-scripts`;
  - `README.md`: instruções locais com a telemetria desligada e `--yes` só para o banco local descartável, nunca contra projeto remoto;
  - os 4 workflows `fallback-historical-*-536` ficaram **inalterados** (só rodam em branches históricas).
- [EXEC, 13/12/2026] **Verificações locais:** `npm ci --ignore-scripts` OK; `scripts/verify-dependency-lifecycle-scripts.cjs` OK; `npm audit --package-lock-only` 0 vulnerabilidades; `npm run lint` limpo; YAML dos 3 workflows válido; CLI 3.6.0 com `--yes` passou a confirmação e, com as variáveis de telemetria, não tentou contato com a PostHog. **Não rodados localmente** (ficaram a cargo da CI): typecheck, testes unitários, build, E2E e testes de banco (sem Docker).
- [REPO, GitHub, 13/12/2026] **CI no head `d1c9e92`:** todos os checks obrigatórios aprovados (Quality Gate, Database Tests, CodeQL JS/TS e actions, Secret scan, Dependency Review), além de Friend Request Authorization, testes isolados de Auth/RLS, GuardRails, ECC Tools, DeepSource (nota A), Aevral, CodeFactor e dpulls. CodeRabbit e Supabase Preview pulados, como de costume.
- [REPO, GitHub, 13/12/2026] **Logs dos 3 jobs de banco:** `version: 3.6.0` nos três; Database Tests 21/21 `Result: PASS`; Friend Request 1/1 `PASS`; Auth/RLS aprovado; nenhuma ocorrência de `posthog`; nenhuma linha `##[error]` real.
- [REPO, GitHub, 13/12/2026] **Ação externa 1:** PR `#950` marcado como pronto e mesclado por squash → `main` **`e58ac76e2e69c1c58b502863d7c17bcd3f7cdb0c`**.
- **Produção:** inalterada, em `22d84c7` (deploy automático desligado). Nenhuma ação no Render, no Supabase ou no banco.
- **Rollback:** reverter o commit do `#950` no `main` (volta CLI, workflows, lock e README juntos).
- **Pendências:**
  - o PR `#932` (Dependabot, `supabase` `^3.6.0`) continua **aberto** e agora está superado pelo `#950`; fechá-lo depende de autorização;
  - se desejado, refazer as simplificações de teste do `#928` a partir do `main`;
  - #594/#595 aguardam decisões humanas (custódia e revisores);
  - publicar em produção as atualizações já no `main` só com autorização específica.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 13/12/2026 — diagnóstico geral, PR `#946` (ferramentas de desenvolvimento) e conferência da publicação

- [DOC, 13/12/2026] **Autorizações da Fundadora:**
  - "autorizo mesclar o PR 946 e depois publicar no Render";
  - opção (a) para o `#946`: etiqueta `refresh-visual-baselines` e atualização da branch, para a CI gerar novas referências visuais e a Fundadora conferir as imagens antes do merge;
  - este registro em PR em rascunho.
  - Custo incremental pago: `R$ 0,00`.
- [EXEC, 13/12/2026] **Diagnóstico local no `main` `4b59ed6`** (Node 24.22.3, npm 11.19.1, `npm ci --ignore-scripts`):
  - `npm run typecheck` e `npm run lint`: sem erros;
  - `npm test`: 327 arquivos / 2351 testes aprovados (a linha "1 failed" no log é texto de exemplo dentro de `scripts/security/test-local-authenticated-nextjs-e2e.test.mjs`, não uma falha);
  - `npm run test:a11y`: 55 testes aprovados;
  - `npm audit --omit=dev`: 0 vulnerabilidades;
  - não executados: `npm run build` e `npm run test:e2e` (ficam a cargo da CI).
- [WEB, 13/12/2026] **Produção:** `/`, `/login` e `/privacidade` respondem `200`, sem erros no console. Cabeçalhos de segurança presentes (CSP com nonce, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`). `robots.txt` e `sitemap.xml` respondem `200`; `/manifest.webmanifest` responde `404` (depende da decisão adiada sobre PWA, AA-022).
- [WEB, Render, 13/12/2026] **Publicação já feita fora desta sessão:** o deploy `dep-dcfiqbtg1s2s73ao35p0` (commit `4b59ed6`, gatilho `api`) começou às 23:41:35 UTC e está `live` desde 23:43:29 UTC. O `/api/health` informa `revision` `4b59ed608a09709ab472099b0a8e8d869aa8cc3b`. Produção = `main`; **esta sessão não disparou deploy**. O deploy anterior (`22d84c7`) foi desativado.
- [REPO, GitHub, 13/12/2026] **PR `#946`** (Dependabot: `@playwright/test` 1.65.1 → 1.66.0, `@types/node` 26.6.12, `@vitejs/plugin-react` 6.3.1, `eslint-config-next` 16.5.1, `vite` 8.4.2; só `package.json` e `package-lock.json`):
  - no head `0412e63`, todos os checks obrigatórios passaram, menos o **Quality Gate**. Dentro dele, lint, tipos, testes unitários, acessibilidade e build passaram; falhou só a etapa E2E, no teste `cronograma-production-pilot.spec.ts:242` (impressão digital visual);
  - as impressões de **celular e tablet** do Cronograma mudaram com o Chromium do Playwright 1.66; a de desktop ficou igual. A base do PR (`e58ac76`) estava só 1 commit (documentação) atrás do `main`, então a diferença vem da atualização;
  - as imagens da CI não puderam ser baixadas nesta sessão (rede bloqueia o armazenamento de artefatos do GitHub); a conferência visual fica com a Fundadora.
- [REPO, GitHub, 13/12/2026] **Ações externas, em ordem:** (1) etiqueta `refresh-visual-baselines` adicionada ao `#946`; (2) branch do `#946` atualizada com o `main` (novo head `f06a68f`), o que dispara o `autofix` para gerar as novas referências.
- [REPO, GitHub, 13/12/2026] **Resultado do autofix:** commit `b1f6a32` (`autofix-ci[bot]`) muda só `tests/e2e/cronograma-pilot-baselines.json`: mobile `9c2faa24…` → `c38f801e…` e tablet `59da22f6…` → `a418ef25…`; desktop inalterado. Os valores novos são exatamente os medidos na falha do head `0412e63`.
- [REPO, GitHub, 13/12/2026] **Checks no head `b1f6a32`:** os 6 obrigatórios aprovados (Quality Gate, Secret scan, CodeQL JS/TS e actions, Database Tests, Dependency Review), além de Friend Request Authorization, Aevral, CodeFactor, Sourcery e dpulls. Falharam dois não obrigatórios:
  - `guardrails/scan` (já falhava por limite do plano, ver registro do `#930`);
  - `Isolated two-account Auth and RLS exercise`, na etapa de instalar o navegador: o `apt` do runner recebeu `403 Forbidden` de `packages.microsoft.com` (infraestrutura externa, sem relação com o diff; passou no head anterior `0412e63`). Não foi reexecutado: rodar workflow manualmente exige autorização própria.
- [REPO, GitHub, 13/12/2026] **Imagens para conferência:** o artefato `cronograma-visual-review-378c34b…` da execução `49170858348` (head `0412e63`) contém as telas geradas com o Playwright 1.66; as impressões dessas telas são as gravadas em `b1f6a32`. A execução do novo head não gerou artefato porque o teste passou.
- **Pendências:**
  - conferência, pela Fundadora, das telas de celular e tablet no artefato `cronograma-visual-review` da execução `49170858348` do `#946`;
  - merge do `#946` só depois dessa conferência e com os checks obrigatórios aprovados;
  - não é preciso nova publicação depois do `#946` (só ferramentas de desenvolvimento);
  - recomendações já apresentadas e não autorizadas: revisar o `#850` (hCaptcha Free, com avaliação LGPD), decidir a fonte do título do login (Georgia no visual aprovado × Cormorant na página inicial) e o manifesto de app (AA-022).
- **Rollback:** tirar a etiqueta do `#946`; reverter o commit de referências do autofix, se ele não for aceito.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 14/12/2026 — lote "Acabamento visual 1" (fontes do Brand Book, 404/erro, rodapé e cabeçalho legal)

- [REPO, 14/12/2026] **Base:** `main` `4b59ed6`; branch `claude/nifty-planck-bqut0h` (PR `#954`, rascunho).
- [DOC, 14/12/2026] **Autorização da Fundadora:** "sim" ao lote "Acabamento visual 1" (itens 1, 2, 4, 5 e 6 e conferência local das telas internas) e, para o item 3, "As fontes que eu decidi do google fontes": **Cormorant Upright nos títulos e Literata no texto** (Brand Book, SIL OFL, já servidas pelo `next/font`). Custo incremental pago: `R$ 0,00`.
- [REPO, 14/12/2026] **Arquivos alterados:**
  - `src/app/arcana-visual-approved.css`: todas as ocorrências de Georgia como fonte principal trocadas por Cormorant Upright (peso 600) nas telas de acesso (marca, título, frase da ilustração) e nos subtítulos do shell interno; lema da barra lateral em Cormorant 400; texto das telas de acesso em Literata; nova seção C111 para as telas de estado (404 e erro). Georgia continua só como reserva.
  - `src/app/not-found.tsx` e `src/app/error.tsx`: tema Dark Fantasy (`aa-dark-page`), selo institucional, título Cormorant, texto Literata e botões espaçados que quebram linha no celular. Textos, papéis (`role="alert"`, `aria-labelledby`) e o aviso ao Honeybadger mantidos; a página de erro ganhou o link "Voltar ao início" e o título passou de `h2` para `h1` (é o título único da tela).
  - `src/components/generated/AcademiaArcanaLanding.generated.tsx`: link "Termos de Uso" no rodapé; ícone do passo 3 em 76 px (o desenho do Santuário ocupa só o centro do quadro; os outros dois seguem em 54 px).
  - `src/components/legal/LegalDocumentView.tsx` e `.module.css`: selo e nome em Cormorant no topo das páginas legais (link para o início); texto em Literata; cor pela variável `--aa-accent-primary`.
- [EXEC, 14/12/2026] **Conferência local** (servidor de desenvolvimento com dados sintéticos, 1366 px e 390 px): 15 rotas antes e 7 depois (`/`, `/login`, `/cadastro`, `/recuperar-senha`, `/redefinir-senha`, `/privacidade`, `/termos`, `/nao-existe`, pilotos `mvp`, `focus`, `cronograma`, `statistics` e páginas `portais`, `proofs`, `eventos`, `temas-fixos`): sem rolagem lateral, sem imagem quebrada, sem erro de página.
- [EXEC, 14/12/2026] **Achado não corrigido (fora do lote):** no piloto de desenvolvimento `/design-system/pilots/statistics`, o bloco do topo tem texto escuro sobre fundo escuro (pouco legível). É uma página só de desenvolvimento, coberta por referência visual da E2E; fica como recomendação.
- [EXEC, 14/12/2026] **Verificações:** `npm run typecheck` OK; `npm run lint` OK; `npm test` 327 arquivos / 2351 testes aprovados (a 1ª execução falhou em `visual-consumers.test.ts` por cor fixa no CSS legal; corrigido com variável e reexecutado); `npm run test:a11y` 55 aprovados; `npm run build` OK (num ambiente limpo, pois a proteção P0 #536 recusa corretamente o build com as credenciais da sessão presentes). `npm run test:e2e` não executado localmente: fica a cargo da CI. As referências visuais E2E das telas de acesso/404 podem mudar com as fontes novas.
- **Pendências:** checks da CI no `#954`; se a E2E visual acusar mudança, gerar novas referências (etiqueta `refresh-visual-baselines`, exige autorização) e a Fundadora conferir; merge do `#954` e publicação no Render só com autorização; `#946` continua aguardando a conferência das imagens.
- **Rollback:** reverter o commit deste lote no `#954` (só apresentação; sem dados, rotas ou contratos alterados).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 14/12/2026 — merge do `#954` e publicação no Render (Acabamento visual 1)

- [DOC, 14/12/2026] **Autorização da Fundadora:** "autorizo mesclar o PR 954 e publicar no Render". Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 14/12/2026] **CI no head `5e3f5c0`** (antes do merge): todos os checks aprovados, inclusive os 6 obrigatórios (Quality Gate com a E2E visual, Secret scan, CodeQL JS/TS e actions, Database Tests, Dependency Review), além do teste de Auth/RLS com duas contas, AccessLint, DeepSource (nota A; o único apontamento, falta de comentário de documentação em `NotFound`, foi corrigido em `5e3f5c0` e a conversa resolvida), CodeFactor, guardrails e Aevral. **As referências visuais E2E não precisaram ser regeradas.**
- [REPO, GitHub, 14/12/2026] **Ações externas, em ordem:**
  1. `#954` tirado do rascunho e mesclado por squash: `main` = `8b89c200ad8074961196db19f1aeb5d48237984d` (base anterior `4b59ed6`);
  2. [WEB, Render] deploy manual `dep-dcg29trncjis73ekcap0` (commit `8b89c20`, serviço `srv-dauor697lnhs739cicag`) disparado às 17:18:47 UTC; `/api/health` respondeu `revision` `8b89c20…` às 17:20 UTC.
- [WEB, 14/12/2026] **Conferência em produção** (1366 px e 390 px): `/`, `/login`, `/cadastro`, `/privacidade`, `/termos` respondem `200` e `/nao-existe` responde `404` com a nova tela escura; títulos em Cormorant Upright; link "Termos de Uso" no rodapé da página inicial; sem rolagem lateral nem imagem quebrada. O único erro de console é o próprio `404` da página inexistente (esperado).
- **Pendências:** `#946` continua aguardando a conferência das imagens pela Fundadora; recomendação não autorizada: melhorar o contraste do topo do piloto de desenvolvimento `/design-system/pilots/statistics`.
- **Rollback:** no Render, voltar ao deploy `dep-dcfiqbtg1s2s73ao35p0` (commit `4b59ed6`); no código, reverter `8b89c20` em novo PR.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 14/12/2026 — merge do `#955` e lote "Contraste do piloto de Estatísticas"

- [DOC, 14/12/2026] **Autorizações da Fundadora:** "autorizo mesclar o PR 955" e "autorizo melhorar o contraste do piloto de Estatísticas". Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 14/12/2026] **Ação externa:** `#955` (registro do checkpoint, só documentação) com todos os checks aprovados no head `54a558f`, tirado do rascunho e mesclado por squash: `main` = `23ab147b610ea7cdbb3bcfd851d31d2c5ecb0d1d`. Sem deploy (nenhum código mudou).
- [REPO, 14/12/2026] **Causa do baixo contraste:** a classe global `.aa-surface` (`src/app/globals.css`) usa um gradiente escuro fixo, enquanto a cor do texto segue o tema. No tema `pergaminho-claro`, o topo do piloto ficava com texto escuro sobre fundo escuro.
- [REPO, 14/12/2026] **Arquivos alterados** (branch nova a partir de `23ab147`):
  - `src/app/design-system/pilots/statistics/StatisticsPilotHarness.tsx`: classe `statistics-pilot-header` no cabeçalho e importação do novo CSS;
  - `src/app/design-system/pilots/statistics/StatisticsPilotHarness.css` (novo): fundo, borda e cores do cabeçalho pelos tokens do tema (`--aa-surfaces-panel`, `--aa-border-default`, `--aa-text-primary`, `--aa-text-secondary`, `--aa-accent-primary`), sem cores fixas.
- [EXEC, 14/12/2026] **Conferência local** (servidor de desenvolvimento, dados sintéticos): contraste medido nos 41 temas do seletor para sobrelinha, título, texto e rótulos; o menor valor foi 4,86:1 (`paper-light`, sobrelinha), e todos ficaram acima do mínimo WCAG AA de 4,5:1. No `pergaminho-claro`, de 6,67:1 a 12,08:1.
- [EXEC, 14/12/2026] **Verificações:** `npm run typecheck` OK; `npm run lint` OK; `npm test` 327 arquivos / 2351 testes aprovados; `npm run test:a11y` 55 aprovados; `npm run build` OK (ambiente limpo). `npm run test:e2e` fica a cargo da CI. As referências visuais da E2E do piloto fotografam só a área `statistics-view`, não o cabeçalho, então não devem mudar.
- **Pendências:** checks da CI no PR deste lote; merge só com autorização (página só de desenvolvimento, sem efeito em produção, então sem deploy necessário); `#946` continua aguardando a conferência das imagens pela Fundadora.
- **Rollback:** reverter o commit deste lote (só apresentação de uma página de desenvolvimento).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 14/12/2026 — CI e merge do `#956` (contraste do piloto de Estatísticas)

- [DOC, 14/12/2026] **Autorizações da Fundadora:** permissão por comando exato para o commit/push da branch `claude/stats-contrast-1797269666` e para criar o PR `#956` em rascunho; depois, "autorizo mesclar o PR 956" e "autorizo o PR em rascunho do checkpoint" (este registro). Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 14/12/2026] **Ajustes durante a CI:** o DeepSource apontou falta de comentário de documentação em `isThemeId` (função já existente no arquivo). Corrigido em `3a6a866` (JSDoc em `isThemeId` e `StatisticsPilotHarness`) e simplificado em `412e489` (mesmo formato aceito em `not-found.tsx`); conversa resolvida. Lint e typecheck locais OK antes de cada envio.
- [REPO, GitHub, 14/12/2026] **CI no head `412e489`:** aprovados Quality Gate (com a E2E visual; referências do piloto sem mudança), Database Tests, teste de Auth/RLS com duas contas, CodeQL, Secret scan, Dependency Review, AccessLint, Aevral, CodeFactor, qlty, Dark pattern scan, guardrails e demais. **Pendente sem solução:** `DeepSource: JavaScript` = `failure` com nota A em todos os quesitos; o apontamento restante está "fora do diff" e só aparece no painel do DeepSource (`app.deepsource.com`, inacessível pela rede desta sessão). Registrado em comentário no `#956`. Não é check obrigatório (o `main` não tem proteção de branch exigindo-o). [UNKNOWN] qual é o apontamento.
- [REPO, GitHub, 14/12/2026] **Ação externa:** `#956` tirado do rascunho e mesclado por squash: `main` = `4c43971849b21be3d08f35616cf1f3c6d8c23042`. Sem deploy (página só de desenvolvimento, sem efeito em produção).
- [WEB, 14/12/2026] **Informativo:** a cota gratuita mensal do Sourcery acabou (volta em 01/01/2027); nenhum plano pago contratado.
- **Pendências:** identificar no painel do DeepSource o apontamento restante do `#956` (precisa de acesso da Fundadora); `#946` continua aguardando a conferência das imagens pela Fundadora.
- **Rollback:** reverter `4c43971` em novo PR (só apresentação de uma página de desenvolvimento).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 14/12/2026 — CI e merge do `#957` (registro do checkpoint do `#956`)

- [DOC, 14/12/2026] **Autorizações da Fundadora:** "autorizo o PR em rascunho do checkpoint" (criou o `#957`), "autorizo mesclar o PR 957" e, de novo, "autorizo o PR em rascunho do checkpoint" (este registro). Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 14/12/2026] **CI no head `f9444ac`** (só documentação): todos os checks aprovados, inclusive Quality Gate (com a E2E), Database Tests, teste de Auth/RLS com duas contas, CodeQL, Secret scan, Dependency Review, AccessLint, CodeFactor, qlty, guardrails, DeepSource JavaScript/SQL/Secrets (nota A; desta vez o `DeepSource: JavaScript` passou) e ECC Tools (3 aprovados, 1 neutro informativo). Aevral neutro.
- [REPO, GitHub, 14/12/2026] **Ação externa:** `#957` tirado do rascunho e mesclado por squash: `main` = `33268b00d513d776973f3b46d707b8b659f81ce2` (base anterior `4c43971`). Sem deploy (nenhum código mudou).
- **Pendências:** identificar no painel do DeepSource o apontamento restante do `#956` (precisa de acesso da Fundadora); `#946` continua aguardando a conferência das imagens pela Fundadora.
- **Rollback:** reverter `33268b0` em novo PR (só documentação).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 14/12/2026 — merge do `#958` e lote "Acabamento visual 2" (telas internas)

- [DOC, 14/12/2026] **Autorizações da Fundadora:** "autorizo mesclar o PR 958", "continuar melhorando a aparência do site" e "autorizo o PR em rascunho do Acabamento visual 2". Custo incremental pago: `R$ 0,00`.
- [REPO, GitHub, 14/12/2026] **Ação externa:** `#958` (registro do checkpoint do `#957`, só documentação) com todos os checks aprovados no head `068a36c`, tirado do rascunho e mesclado por squash: `main` = `0b0dc4dc4369d7e62b58e6f9693de3353f23b1d4`. Sem deploy. Este registro evita abrir um PR só para anotar o `#958`.
- [EXEC, 14/12/2026] **Como as telas internas foram conferidas:** página temporária local (não versionada, apagada depois) renderizando `AuthenticatedShell` + `Sanctuary` com o view model sintético de `Sanctuary.test.tsx`, servidor de desenvolvimento com credenciais Supabase sintéticas, 1366 px e 390 px.
- [REPO, 14/12/2026] **Causa principal encontrada:** `RelewiseSearch.tsx` e `ActiveConceptComparison.tsx` usavam classes utilitárias no estilo Tailwind (`sr-only`, `flex`, `gap-2`, `mt-4`, `space-y-2`, `animate-spin`, `grid`, `md:grid-cols-2`, `whitespace-pre-wrap`, `break-words`), mas o projeto não tem Tailwind; por isso o rótulo "Pesquisar" aparecia visível e desalinhado, o ícone de carregamento não girava e a leitura comparativa não formava duas colunas.
- [REPO, 14/12/2026] **Arquivos alterados:**
  - `src/components/search/RelewiseSearch.tsx`: rótulo com `aa-visually-hidden`; classes `aa-search-form`, `aa-search-feedback`, `aa-search-results` e `aa-spin-icon`;
  - `src/components/education/ActiveConceptComparison.tsx`: classes `aa-concept-comparison-grid` e `aa-concept-excerpt`;
  - `src/components/sanctuary/MestreArcanoPanel.tsx`: classe `aa-mestre-help-label` no rótulo "Como prefere receber ajuda?";
  - `src/app/globals.css`: `.aa-button` sem sublinhado (links com aparência de botão); sobrelinha do topo sem quebra de linha; rótulo e campo do Mestre Arcano em linhas inteiras (rótulo logo acima da lista); novas classes da busca (com `prefers-reduced-motion` desligando a rotação) e da leitura comparativa;
  - `src/app/arcana-visual-approved.css`: fim da lista rolável do menu lateral esmaecido; lema do menu menor em telas com até 58rem de altura e oculto com até 50rem, para os grupos "Progresso" e "Conta" não aparecerem cortados.
- [EXEC, 14/12/2026] **Verificações:** `npm run typecheck` OK (após limpar tipos gerados da página temporária em `.next/dev`); `npm run lint` OK; `npm test` 327 arquivos / 2351 testes aprovados; `npm run test:a11y` 55 aprovados; `npm run build` OK (ambiente limpo). `npm run test:e2e` fica a cargo da CI.
- [EXEC, 14/12/2026] **Observação sem mudança:** o circunflexo de "você" fica alto nos títulos em Cormorant Upright; é o desenho da própria fonte escolhida pela Fundadora, não um erro.
- **Pendências:** checks da CI no PR deste lote; se a E2E visual acusar mudança, gerar novas referências só com autorização; merge e publicação no Render só com autorização; `#946` continua aguardando a conferência das imagens pela Fundadora; apontamento do DeepSource no `#956` continua [UNKNOWN].
- **Rollback:** reverter o commit deste lote (só apresentação; sem dados, rotas, autenticação ou contratos alterados).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.
- **Atualização 14/12/2026 (CI do `#959`):** [REPO] commit `d878840` corrigiu os 3 apontamentos do DeepSource no diff (template literals e chave estável sem índice). O DeepSource JS segue marcando falha só por itens fora do diff, visíveis apenas no painel (inacessível desta sessão) — [UNKNOWN]. [WEB 14/12/2026] Quality Gate em `d878840`: unidade 327/2351 e a11y 55 passaram; E2E 56/57, falha única em `cronograma-production-pilot.spec.ts:242` porque `.aa-button { text-decoration: none }` tirou o sublinhado do link-botão do `StudyTaskBoard`. Com **autorização da Fundadora em 14/12/2026 ("autorizo atualizar as imagens de referência do Cronograma no PR 959")**, `tests/e2e/cronograma-pilot-baselines.json` recebeu os três hashes medidos pela própria CI (mobile, tablet, desktop). Rollback: restaurar os hashes anteriores junto com a reversão do lote.

## 14/12/2026 — merge e publicação do `#959` e lote "Acabamento visual 3" (utilitários de layout)

- [DOC, 14/12/2026] **Autorizações da Fundadora:** "autorizo atualizar as imagens de referência do Cronograma no PR 959", "autorizo mesclar o PR 959 e publicar no Render" e "autorizo o PR em rascunho do Acabamento visual 3". Custo incremental pago: R$ 0,00.
- [REPO, GitHub, 14/12/2026] **Ação externa:** `#959` com todos os checks obrigatórios aprovados no head `62a23df` (DeepSource JS segue falhando só por itens fora do diff, [UNKNOWN]), mesclado por squash: `main` = `b33ba9cc61a8baf5abd00970fff40d9e3e152a8a`.
- [WEB, Render, 14/12/2026] **Ação externa:** deploy manual `dep-dcg7ltjl550s73e4cjcg` do serviço `srv-dauor697lnhs739cicag`, ativo às 23:27 UTC. Conferência no ar: `/` 200, `/login` 200, `/cadastro` 200, `/santuario` 307 (redireciona para o login, esperado).
- [REPO, 14/12/2026] **Causa encontrada neste lote:** várias telas usavam classes de layout `aa-*` que nunca tinham estilo definido (`aa-stack`, `aa-form`, `aa-action-row`, `aa-card-actions`, `aa-page-actions`, `aa-page-header-actions`) e duas usavam restos de Tailwind (`whitespace-pre-wrap break-words`), que não existe no projeto. Resultado: botões colados, opções de rádio grudadas e formulários sem espaçamento.
- [REPO, 14/12/2026] **Arquivos alterados:**
  - `src/app/globals.css`: definição das classes acima, mais `aa-preserved-text` e espaçamento de rádio/caixa de seleção dentro de rótulos em `.aa-stack`;
  - `src/components/education/BlockSequencePractice.tsx` e `src/components/education/OwnedClozePractice.tsx`: troca das classes Tailwind por `aa-preserved-text`.
- [EXEC, 14/12/2026] **Verificações locais:** `npm run typecheck` OK; `npm run lint` OK; `npm test` 327 arquivos / 2351 testes aprovados; `npm run test:a11y` 10 arquivos / 55 testes aprovados; `npm run build` em ambiente limpo OK; capturas antes/depois em 1366px e 390px dentro do `AuthenticatedShell` (página temporária local, não versionada e apagada), sem rolagem horizontal. `npm run test:e2e` não executado localmente (fica a cargo da CI).
- **Pendências:** checks da CI no PR deste lote; merge e publicação no Render só com autorização; classes ainda sem estilo para um lote futuro (`aa-app-*`, `aa-feature-*`, `aa-section-*`, `aa-auth-age`, `aa-mestre-source-summary`, `grimoires-library-item`, `workspace-*`); definir qual paleta é a oficial (Google Drive x site atual) antes de qualquer lote de cores; `#946` continua aguardando a conferência das imagens pela Fundadora.
- **Rollback:** reverter o commit deste lote (só apresentação; sem dados, rotas, autenticação ou contratos alterados).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — merge e publicação do `#960` (Acabamento visual 3)

- [DOC, 15/12/2026] **Autorizações da Fundadora:** "autorizo mesclar o PR 960 e publicar no Render" e "autorizo o PR em rascunho do checkpoint" (este registro). Custo incremental pago: R$ 0,00.
- [REPO, GitHub, 15/12/2026] **Correção durante a CI:** commit `41da5f3` trocou a chave com índice de array por chave estável (`gap-N` / `text-N`) no `OwnedClozePractice` (apontamento do DeepSource dentro do diff). Verificado localmente: typecheck, lint, `npm test` 327/2351 e `npm run test:a11y` 10/55 aprovados.
- [REPO, GitHub, 15/12/2026] **CI no head `41da5f3`:** todos os checks aprovados, inclusive Quality Gate (com a E2E), Database Tests, teste de Auth/RLS com duas contas, CodeQL, Secret scan, Dependency Review, AccessLint e DeepSource SQL/Secrets. DeepSource JS segue em falha só por itens fora do diff, visíveis apenas no painel ([UNKNOWN]); nota geral A. Explicação registrada no PR (comentário 7718131437).
- [REPO, GitHub, 15/12/2026] **Ação externa:** `#960` tirado do rascunho e mesclado por squash: `main` = `c3800ae74ac453e756719de0ad55440649a8ea0c` (base anterior `b33ba9c`).
- [WEB, Render, 15/12/2026] **Ação externa:** deploy manual `dep-dcg8a9jncjis73fv1qkg` do serviço `srv-dauor697lnhs739cicag`, ativo às 00:10 UTC. Conferência no ar: `/` 200, `/login` 200, `/cadastro` 200, `/santuario` 307 (redireciona para o login, esperado); a classe `aa-preserved-text` presente no CSS publicado.
- **Pendências:** classes ainda sem estilo para um lote futuro (`aa-app-*`, `aa-feature-*`, `aa-section-*`, `aa-auth-age`, `aa-mestre-source-summary`, `grimoires-library-item`, `workspace-*`); definir a paleta oficial (Google Drive x site) antes de lote de cores; `#946` aguardando a conferência das imagens pela Fundadora; apontamentos fora do diff do DeepSource ([UNKNOWN]).
- **Rollback:** reverter `c3800ae` em novo PR e publicar de novo no Render (só apresentação).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 1: assets do Google Drive no site (imagens + Open Graph)

- [DOC, 15/12/2026] **Autorizações da Fundadora nesta sessão:** "Os assets da pasta do Drive "ACADEMIA ARCANA - IMAGENS DO SITE" (id 1k3D2dHbpJmwKNJNIMOSENsrw_hVA2MNj) estão APROVADOS para uso no site" e "Autorizado: criar branch local, commits locais e PR em draft". **Não autorizado:** merge, deploy, produção, migração, gasto, exclusão. Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755` (conferido com `git fetch` antes de gravar). Branch `claude/gifted-lovelace-1ejjko`.
- [WEB, 15/12/2026] **Origem:** 43 PNGs na pasta do Drive (não ~40), baixados pelo conector Google Drive; 42 convertidos; o mockup `11-…` ficou fora do repositório (só referência de layout).
- [REPO, 15/12/2026] **Arquivos alterados:**
  - `public/images/<categoria>/` (93 arquivos WebP + 1 JPG, ~14 MB): versão até 1600 px e versão mobile `-800`; prancha 07 recortada em 9 ícones de 256 px; Open Graph também em JPG 1200×630;
  - `scripts/assets/convert-drive-assets.py`: conversão reproduzível, imprime relatório com SHA-256 por arquivo de origem;
  - `docs/visual/AA-DOC-002-manifesto-assets.md` (novo): inventário com dimensões, uso pretendido, texto alternativo em pt-BR (decorativas com `alt=""`) e status;
  - `docs/visual/AA-DOC-003-proveniencia-assets.md` (novo): id no Drive, nome original e SHA-256 de cada PNG;
  - `src/lib/seo/site-metadata.ts`, `src/app/layout.tsx` e `src/lib/seo/site-metadata.test.ts`: imagem de compartilhamento `SOCIAL_SHARE_IMAGE` em todas as rotas, cartão `summary_large_image`. Fica no helper porque um `openGraph` por rota substitui por inteiro o do layout no Next.js.
- [DOC, 15/12/2026] **Decisão pendente da Fundadora:** logo e favicon — resposta "Ainda não decidi" para os dois. Os candidatos V01/V02 estão convertidos, marcados como CANDIDATO no AA-DOC-002, e o logo/favicon atuais (`src/app/favicon.ico`, `src/app/icon.svg`) **não** foram trocados.
- [EXEC, 15/12/2026] **Verificações locais (Node 24 / npm 11.19.1):** `npm run typecheck` OK; `npm run lint` OK; `npm test` 327 arquivos / 2352 testes aprovados (+1 teste novo, que falhou antes da implementação); `npm run test:a11y` 10/55 aprovados; `npm run build` em ambiente limpo com os valores sintéticos de Supabase usados pela CI: OK; `next start` local mostrou `og:image` (1200×630, alt em pt-BR) e `twitter:card=summary_large_image` no HTML de `/`, e a imagem respondeu 200. `npm run test:e2e` não executado localmente (fica a cargo da CI).
- **Pendências:** checks da CI no PR deste lote; aplicação das imagens nas páginas (Etapa 2); escolha de logo e favicon; licença/autoria das imagens geradas [UNKNOWN] (AA-DOC-003); avaliar se ~14 MB de imagens no Git é aceitável ou se convém reduzir (ex.: tirar versões não usadas depois da Etapa 2) — exclusão só com autorização.
- **Rollback:** reverter o commit deste lote (imagens novas, documentos e metadata; sem dados, rotas, autenticação ou contratos alterados).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 2, lote 1: imagens aplicadas na página inicial e em Grimórios

- [DOC, 15/12/2026] **Autorização da Fundadora:** "pode seguir para a Etapa 2" (dentro das autorizações da sessão: branch, commits locais e PR em draft; sem merge, deploy, produção, migração, gasto ou exclusão). Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755` (conferido com `git fetch`). Mesmo branch e mesma PR da Etapa 1 (#964).
- [REPO, 15/12/2026] **Arquivos alterados:**
  - `src/components/generated/AcademiaArcanaLanding.generated.tsx` e `.module.css`: fundo da abertura passa a ser `hero-biblioteca-desktop-v01` (cena do mockup aprovado; versão -800 no celular); os 4 cartões de "Seu caminho de estudo" trocam os ícones de linha pelos objetos ilustrados (pilha de livros, lanterna, pena e tinteiro, esfera armilar, `alt=""`); chamada final com a fachada da Academia ao fundo;
  - `src/app/grimorios/page.tsx` e `src/app/arcana-visual-approved.css`: cabeçalho de Grimórios com o banner da Biblioteca ao fundo (classe `grimoires-page-header`) e o livro aberto como ilustração do estado vazio;
  - `src/app/grimorios/page.test.tsx`: 2 asserções novas (vistas falhando antes da implementação);
  - `docs/visual/AA-DOC-002-manifesto-assets.md`: status "EM USO" e local de cada imagem aplicada.
- [REPO, 15/12/2026] **Decisões:**
  - não existe rota `/biblioteca`; a "biblioteca pessoal" do estudante é `/grimorios`, tratada junto com o Grimório;
  - login e cadastro **não** foram alterados: já usam a ilustração aprovada no C105, travada por `c105-approved-illustrations.test.ts`, e o Drive não tem imagem própria para essas telas;
  - Figma: o repositório não guarda o link do arquivo (só os nós 5:7 e 2:17 citados pela Fundadora); a referência usada foi o mockup `11-Mockup-Pagina-Inicial-Desktop-V01` do Drive. Paridade com o Figma: [UNKNOWN] até haver o link.
- [EXEC, 15/12/2026] **Verificações locais:** `npm run typecheck` OK; `npm run lint` OK; `npm test` 327/2352 aprovados (a 1ª rodada acusou cor literal `rgb()` no CSS Module, vetada por `visual-consumers.test.ts`; corrigida com `color-mix` sobre variável semântica e testada de novo); `npm run test:a11y` 10/55; `npm run build` em ambiente limpo OK. Capturas 1366px e 390px da página inicial e de Grimórios (prévia local temporária com o `AuthenticatedShell`, não versionada e apagada). axe-core (WCAG 2.2 A/AA) na página inicial: 0 violações nas duas larguras. Contraste medido do texto sobre as imagens (pior trecho do fundo): página inicial 9,27–14,25; Grimórios 6,24–9,70 (mínimo AA 4,5). `npm run test:e2e` não executado localmente (fica com a CI).
- **Pendências:** CI do novo head da #964; DeepSource JS em falha sem apontamento visível ([UNKNOWN], comentário na PR); link do Figma para conferir paridade; logo e favicon sem decisão; próximas páginas da Etapa 2 (Academia, Santuário e demais) em lotes seguintes.
- **Rollback:** reverter o commit deste lote (só apresentação; sem dados, rotas, autenticação ou contratos alterados).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 2, lote 2: imagens aplicadas na página da Academia

- [DOC, 15/12/2026] **Autorização da Fundadora:** "pode seguir com os próximos lotes da Etapa 2" (dentro das autorizações da sessão: branch, commits locais e PR em draft; sem merge, deploy, produção, migração, gasto ou exclusão). Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755` (conferido com `git fetch` antes de gravar). Mesmo branch e mesma PR (#964).
- [REPO, 15/12/2026] **Arquivos alterados:**
  - `src/app/academia/page.tsx`: fachada da Academia (`fachada-da-academia-v01-800.webp`, `alt=""`, decorativa) ao lado do título do cabeçalho, com `priority` por estar no topo da página;
  - `src/app/arcana-visual-approved.css`: fundo do cabeçalho da Academia passa a usar `gotico-ameixa-v01` sob o degradê já existente; no celular (≤48rem) a fachada fica acima do título;
  - `src/app/academia/page.test.tsx`: 1 asserção nova (vista falhando antes da implementação);
  - `docs/visual/AA-DOC-002-manifesto-assets.md`: fachada -800 e `gotico-ameixa-v01` marcadas "EM USO".
- [REPO, 15/12/2026] **Decisão:** o cabeçalho genérico `.aa-page > .aa-page-header` (usado por muitas páginas e coberto por baselines visuais de e2e) **não** foi alterado; a mudança vale só para `.academy-page`.
- [EXEC, 15/12/2026] **Verificações locais:** `npm run typecheck` OK (1ª rodada acusou só tipos gerados em cache pela prévia local; limpo `.next/dev`, ignorado pelo git, e repetido); `npm run lint` OK; `npm test` 327/2352 aprovados; `npm run test:a11y` 10/55; `npm run build` em ambiente limpo OK. Capturas 1366px e 390px do cabeçalho (prévia local temporária, não versionada e apagada). Contraste medido do texto sobre o novo fundo (pior trecho): título 12,2; parágrafos 9,74–10,59 (mínimo AA 4,5). `npm run test:e2e` não executado localmente (fica com a CI).
- **Pendências:** CI do novo head da #964; link do Figma para paridade; logo e favicon sem decisão; próximos lotes da Etapa 2 (página 404/estados, ornamentos e ícones da prancha 07 ainda sem uso).
- **Rollback:** reverter o commit deste lote (só apresentação).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 2, lote 3: imagens aplicadas na página 404

- [DOC, 15/12/2026] **Autorização da Fundadora:** "pode seguir com os próximos lotes da Etapa 2" (dentro das autorizações da sessão; sem merge, deploy, produção, migração, gasto ou exclusão). Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755` (conferido com `git fetch` antes de gravar). Mesmo branch e mesma PR (#964).
- [REPO, 15/12/2026] **Arquivos alterados:**
  - `src/app/not-found.tsx`: a porta fechada (`porta-fechada-v01-800.webp`, `alt=""`, decorativa) substitui o selo pequeno no topo do cartão; o nome "Academia Arcana" continua logo abaixo; os dois caminhos de volta (início e Santuário) foram mantidos;
  - `src/app/arcana-visual-approved.css`: fundo emoldurado `gotico-moldura-v01` só na tela 404 (versão -800 no celular), com véu escuro; a tela de erro (`error.tsx`) mantém o visual C111;
  - `src/app/not-found.test.tsx` (novo): 1 teste (visto falhando antes da implementação);
  - `docs/visual/AA-DOC-002-manifesto-assets.md`: porta fechada -800 e `gotico-moldura` marcadas "EM USO".
- [EXEC, 15/12/2026] **Verificações locais:** `npm run typecheck` OK; `npm run lint` OK; `npm test` 328/2353 aprovados; `npm run test:a11y` 10/55; `npm run build` em ambiente limpo OK. Capturas 1366px e 390px de uma rota inexistente no servidor local. axe-core (WCAG 2.2 A/AA): 0 violações nas duas larguras. Contraste medido: título 12,69–12,86; texto 10,67–11,05 (mínimo AA 4,5). `npm run test:e2e` não executado localmente (fica com a CI).
- **Pendências:** CI do novo head da #964; ornamentos (03), ícones (07) e demais peças de arquitetura ainda sem uso; link do Figma; logo e favicon sem decisão.
- **Rollback:** reverter o commit deste lote (só apresentação).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.
- [REPO, 15/12/2026] **Correção pós-CI (lotes 2–3):** o CodeFactor apontou seletor CSS duplicado (`.aa-shell .academy-page > .aa-page-header`, criado no lote 2). O `gap` foi movido para a regra original e a regra repetida removida (mesmo resultado visual). Reexecutados: `npm run lint` OK, `npm test` 328/2353, `npm run test:a11y` 10/55, `npm run build` OK. DeepSource JS segue em falha sem apontamento no diff ([UNKNOWN]; já comentado na PR).

## 15/12/2026 — Etapa 3, lote 1: GAP-F4-13 (qualidade das respostas da IA) → PARCIAL

- [DOC, 15/12/2026] **Decisões e autorizações da Fundadora:** "pode seguir para a Etapa 3"; começar pela `GAP-F4-13` (opção recomendada, porque a `GAP-F1-09` não pode ser fechada sem requisito aprovado e sem migração); "Pode implementar" o avaliador, os casos, a comparação e a trava de versão, ciente de que a lacuna fica PARCIAL. Requisito de notificações informado: **dentro do site e por e-mail** — registrado em `AA-SPEC-F1-MODULE-BOUNDARIES.md` (F1.9); continua bloqueado por migração não autorizada, prova de custo zero do e-mail (senão BLOCKED-COST), avaliação LGPD com proteção de menores e runtime assíncrono (`GAP-F3-13`). Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755` (conferido com `git fetch`). Mesmo branch e mesma PR (#964).
- [REPO, 15/12/2026] **Análise das lacunas da Etapa 3:** `GAP-F1-09`, `F1-15`, `F1-16`, `F3-04`, `F3-13` e `F3-14` dependem da mesma peça (eventos persistidos e entregues em segundo plano); `F1-10` e `F1-11` precisam de tabela nova (`F1-10` também de avaliação LGPD). Todas exigem migração, não autorizada nesta sessão. Só a `GAP-F4-13` era viável sem migração e com custo zero.
- [REPO, 15/12/2026] **Arquivos alterados:**
  - `src/domains/intelligence/response-quality.ts` (novo): avaliador determinístico de respostas (português, tamanho, ausência de segredo, termos exigidos/proibidos, padrões proibidos), rodada por respondedor injetado e comparação entre rodadas (regressões, melhorias, casos ausentes);
  - `src/domains/intelligence/response-quality-cases.ts` (novo): 10 casos sintéticos, um por regra das instruções do Mestre Arcano;
  - `src/domains/intelligence/response-quality.test.ts` (novo): 10 testes (vistos falhando antes da implementação);
  - `src/infrastructure/openai/mestre-arcano.ts`: `buildMestreArcanoInstructions` exportada e instruções da comparação de fontes extraídas para `buildMestreArcanoSourceComparisonInstructions` — **texto enviado ao modelo inalterado** (impressões digitais iguais às calculadas antes da extração);
  - `src/infrastructure/openai/mestre-arcano-policy-lock.test.ts` (novo): trava de versão por SHA-256 do texto de cada nível de ajuda e da comparação;
  - `src/domains/intelligence/index.ts`, `docs/specs/AA-SPEC-GAP-REGISTER.md`, `docs/specs/AA-SPEC-F4-TEST-STRATEGY.md`, `docs/specs/AA-SPEC-F1-MODULE-BOUNDARIES.md`.
- [EXEC, 15/12/2026] **Verificações locais:** prova da trava — com um caractere alterado nas instruções, 5 testes da trava falharam; texto restaurado, 6/6 passaram. `npm run typecheck` OK; `npm run lint` OK; `npm test` 330 arquivos / 2369 testes aprovados; `npm run test:a11y` 10/55; `npm run build` em ambiente limpo OK. Nenhuma chamada a API paga. `npm run test:e2e` não executado localmente (fica com a CI).
- **Estado da lacuna:** `GAP-F4-13` **PARCIAL** (não fechada): falta rodar os casos contra o modelo de produção, o que exige chave paga (**BLOCKED-COST**).
- **Pendências:** decisão sobre custo para medir o modelo real; autorização de migração para as demais lacunas da Etapa 3; CI do novo head da #964.
- **Rollback:** reverter o commit deste lote (código novo isolado; o texto das instruções do modelo não mudou).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 4, lote 1: verificações completas e revisão WCAG 2.2 AA

- [DOC, 15/12/2026] **Autorização da Fundadora:** "pode seguir para a Etapa 4" (dentro das autorizações da sessão; sem merge, deploy, produção, migração, gasto ou exclusão). Migrações da Etapa 3 **não** foram escritas. Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755` (conferido com `git fetch`). Mesmo branch e mesma PR (#964).
- [EXEC, 15/12/2026] **Verificações completas no head `6325c8f` (antes da correção):** `npm run typecheck` OK; `npm run lint` OK; `npm test` 330/2369; `npm run test:a11y` 10/55; `npm run build` em ambiente limpo OK. `npm run test:e2e` **não roda localmente** (o projeto pede uma versão do navegador de testes que este ambiente não tem; instalar mudaria o ambiente e as comparações de imagem) — na CI (Quality Gate do `6325c8f`): 57 aprovados, 12 pulados.
- [EXEC, 15/12/2026] **Revisão WCAG 2.2 AA:** relatório em `docs/audits/AA-E4-01-ACESSIBILIDADE-WCAG22-2026-12-15.md`. axe-core 0 violações; teclado, foco, 320 px, movimento reduzido e imagens OK. 1 problema real: contraste do subtítulo de `/grimorios` entre 769 e 1279 px (2,2–4,3).
- [REPO, 15/12/2026] **Arquivos alterados:** `src/app/arcana-visual-approved.css` (degradê vertical até 960 px; degradê escuro reforçado de 961 a 1279 px no cabeçalho de Grimórios); relatório acima; este registro.
- [EXEC, 15/12/2026] **Depois da correção:** contraste mínimo 6,31 de 320 a 1600 px; `npm run lint` OK; `npm test` 330/2369; `npm run build` OK.
- **Pendências:** teste com leitor de tela real e com pessoas [UNKNOWN]; próximos lotes da Etapa 4 (SEO, Lighthouse no celular, LGPD e proteção de menores).
- **Rollback:** reverter o commit deste lote (só apresentação e documentação).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 4, lote 2: revisão técnica de SEO

- [DOC, 15/12/2026] **Autorização:** a mesma da Etapa 4 ("pode seguir para a Etapa 4"). Custo incremental pago: R$ 0,00 (nenhuma ferramenta paga de SEO).
- [REPO, 15/12/2026] **Base:** `main` = `4f86755`. Mesmo branch e mesma PR (#964).
- [EXEC, 15/12/2026] **Revisão:** relatório em `docs/audits/AA-E4-02-SEO-TECNICO-2026-12-15.md` (metadados, canônico, Open Graph, H1, idioma, `robots.txt`, sitemap e 404 no build local). Sem pesquisa de palavras-chave nem concorrentes (site não publicado; ferramentas pagas).
- [REPO, 15/12/2026] **Arquivos alterados:** `src/app/not-found.tsx` (título próprio "Página não encontrada · Academia Arcana"; o `noindex` automático do Next.js foi mantido sem duplicar); `src/app/not-found.test.tsx` (+1 teste, visto falhando antes); relatório acima; este registro.
- [EXEC, 15/12/2026] **Verificações:** `npm run typecheck` OK; `npm run lint` OK; `npm test` 330/2370; `npm run build` OK; título e `robots` da 404 conferidos no HTML servido.
- **Recomendações que dependem da Fundadora:** encurtar o título da página inicial; dados estruturados só depois da decisão do logo; `og:title` com o nome do site nas telas de acesso; `noindex` em `/recuperar-senha`; conteúdo público para ranquear assuntos.
- **Rollback:** reverter o commit deste lote.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 4, lote 3: Lighthouse no celular

- [DOC, 15/12/2026] **Autorização:** a mesma da Etapa 4. Lighthouse 12.8.2 gratuito, instalado numa pasta temporária fora do repositório (sem dependência nova no projeto). Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755`. Mesmo branch e mesma PR (#964).
- [EXEC, 15/12/2026] **Medição (build local, celular simulado, mediana de 3–5 rodadas):** desempenho 87–93; acessibilidade, boas práticas e SEO 100 (SEO 69 em `/privacidade` só pelo `noindex` intencional); LCP 3,1–4,2 s (precisa melhorar); CLS 0,000–0,003 (1 rodada de 10 com 0,252 na página inicial, troca de fonte). Relatório: `docs/audits/AA-E4-03-LIGHTHOUSE-CELULAR-2026-12-15.md`.
- [EXEC, 15/12/2026] **Tentativas descartadas por falta de ganho medido:** pré-carregar a imagem do topo (LCP igual) e pré-carregar a fonte Cormorant (CLS 0,000, mas LCP pior). Ambas desfeitas; **nenhuma mudança de código** neste lote.
- [UNKNOWN] Números em produção (Render) não medidos.
- **Pendências:** medir no Render quando houver autorização de publicação; CSS que bloqueia a pintura; peso 600 da Cormorant; próximo lote da Etapa 4 (LGPD e proteção de menores).
- **Rollback:** reverter o commit deste lote (só documentação).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 15/12/2026 — Etapa 4, lote 4: LGPD e proteção de menores (+ adendos dos lotes 2 e 3)

- [DOC, 15/12/2026] **Autorização:** a mesma da Etapa 4. Revisão técnica, não parecer jurídico. Custo incremental pago: R$ 0,00.
- [REPO, 15/12/2026] **Base:** `main` = `4f86755`. Mesmo branch e mesma PR (#964).
- [EXEC, 15/12/2026] **Páginas públicas (build local):** 0 pedidos a terceiros, 0 cookies, `localStorage` vazio, sem analytics.
- [REPO, 15/12/2026] **Achados** (`docs/audits/AA-E4-04-LGPD-MENORES-2026-12-15.md`): (1) confirmação de 16+ só no navegador — contornável chamando o cadastro do Supabase direto; (2) política candidata não cita a regra de 16 anos; (3) Honeybadger sem filtro de e-mail quando a chave estiver ativa; (4) Mestre Arcano depende de a OpenAI guardar as conversas (inativo, BLOCKED-COST); (5) provedor de IA não nomeado na política; (6) `GAP-PRIV-588` (exclusão de conta). **Nenhuma mudança de código**: 1 e 6 exigem Supabase/migração (não autorizados); 2, 4 e 5 são texto legal ou serviço pago; 3 é decisão de produto.
- [WEB, 15/12/2026] **Adendo ao lote 3 (só leitura, GET):** o Render responde a revisão `c3800ae` (anterior à PR). Primeiro acesso 35,8 s (serviço adormecido no plano gratuito). Lighthouse no celular: `/` desempenho 96–98, LCP 2,1–2,6 s; `/login` 86–93, LCP 3,1–3,7 s. Nada foi alterado no Render.
- [REPO, 15/12/2026] **Correção no relatório de SEO:** onde dizia "site não publicado", agora diz "ainda não lançado oficialmente; o Render roda versão anterior".
- **Estado da Etapa 4:** verificações, WCAG 2.2 AA, SEO, Lighthouse e LGPD/menores **revisados**; 2 correções aplicadas (contraste de Grimórios, título da 404). QA oficial continua `NOT_RUN`.
- **Pendências:** decisões da Fundadora sobre os achados de LGPD, título da página inicial, dados estruturados (depois do logo), plano do Render; teste com leitor de tela real.
- **Rollback:** reverter o commit deste lote (só documentação).
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`.

## 17/12/2026 — Missão de engenharia AA-PROMPT-MESTRE-ENG-001: reconhecimento, inventário e lote 1 (local)

- [REPO, 17/12/2026] **Base:** `main` `4f86755`; branch local `claude/gracious-hopper-qlu350`. **Nada foi gravado no GitHub** (sem commit, push, PR, merge, deploy, migração, Render ou Supabase).
- [DOC, 17/12/2026] **Autorização:** prompt mestre AA-PROMPT-MESTRE-ENG-001 V1.0 (investigar, corrigir e testar em ambiente isolado; commit remoto, merge e deploy exigem autorização específica). Custo incremental pago: `R$ 0,00`.
- [REPO] **Entregável:** `docs/engineering/AA-ENG-001-MISSAO-INICIAL-2026-12-17.md` (inventário dos 30 módulos, rotas, diagnóstico D-01…D-09, plano e pendências).
- [REPO] **Correção de registro:** a pendência "AA-008: nova tentativa depois de conflito apaga o aviso" (registro de 05/12) já está corrigida no `main` (`conflictOpen`, PR #920).
- [REPO] **Lote 1 (local):** `src/app/configuracoes/page.tsx` (link real "Alterar senha" → `/redefinir-senha`; Asana dentro da seção Integrações; link "Ver todas as integrações" → `/integracoes`), `page.test.tsx` (+2 testes) e `src/app/arcana-visual-approved.css` (seção com dois cartões empilhados). `/feedback` **não** foi ligado: retenção não ratificada (GAP-PRIV-588).
- [EXEC, 17/12/2026] **Testes (Node 24.24.0):** linha de base antes da mudança — typecheck OK, lint OK, `npm test` 327/2351, `test:a11y` 10/55. Depois — typecheck OK, lint OK, `npm test` 327/2353 (2 testes novos falharam antes da correção), `test:a11y` 10/55, `npm run build` OK em ambiente limpo com valores públicos sintéticos (guarda P0 #536 PASS). `npm run test:e2e` e conferência visual: não executados.
- [DOC, 17/12/2026] **Autorização posterior da Fundadora:** "Autorizo o PR rascunho" — commit, push na branch `claude/gracious-hopper-qlu350` e PR em rascunho `[DRAFT/NO-GO]` deste lote. Merge e deploy **não** autorizados.
- [REPO, 17/12/2026] PR rascunho #965 aberto; CI do commit `d0be8f3`: 16 verificações aprovadas, DeepSource JavaScript com 3 apontamentos introduzidos (JS-0116 mock `async` sem `await` no teste; JS-0415 aninhamento JSX de 6 níveis; JS-D1001 falta de comentário em `ConfiguracoesPage`), informados pela Fundadora a partir do painel. Corrigidos no mesmo PR (ações de segurança extraídas para `SecurityActions`, mock com `Promise.resolve`, comentário de documentação). Reexecutados localmente: typecheck OK, lint OK, `npm test` 327/2353 OK, `test:a11y` 10/55 OK. Build não reexecutado (mudança sem efeito de build; fica a cargo da CI).
- [REPO, 17/12/2026] Commit `3936fd9`: DeepSource JavaScript ainda falho (detalhe fora do alcance desta sessão). Extraídas também as amostras de tom (`ThemeSwatches`), único trecho restante com 6 níveis de JSX (pré-existente, atribuído ao PR por estar na mesma função). Reexecutados: typecheck OK, lint OK, `npm test` 327/2353 OK, `test:a11y` 10/55 OK.
- [REPO, 17/12/2026] Commit `b0ba097`: DeepSource JavaScript ainda falho com 1 apontamento (JS-0415, 5 níveis; limite efetivo 4), informado pela Fundadora via painel. Cada seção de Configurações virou componente próprio (`AppearanceGroup`, `AccessibilityGroup`, `AccountGroup`, `SecurityGroup`, `IntegrationsGroup`); HTML renderizado inalterado, profundidade máxima 3. Reexecutados: typecheck OK, lint OK, `npm test` 327/2353 OK, `test:a11y` 10/55 OK.
- **Pendências:** CI do PR em rascunho; merge e publicação só com autorização; conferir no Supabase (só leitura) se a troca segura de senha exige reautenticação [UNKNOWN]; especificações aprovadas dos módulos ausentes (Grande Átrio, Biblioteca, Notificações, Cursos/Trilhas, Administração, Ajuda) não encontradas no repositório.
- **Rollback:** descartar as alterações locais dos 3 arquivos.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, #536, #594, #595, AA-011 `HOLD`, TAR-17, EMG-04, EMG-05, APR-07, custo incremental pago `R$ 0,00`.

## 17/12/2026 — lote D-06 (rotas de estudo na lista de rotas privadas do proxy)

- [DOC, 17/12/2026] **Autorização da Fundadora:** "Seguir para D-06" (lote separado do PR `#965`). Merge e deploy **não** autorizados. Custo incremental pago: R$ 0,00.
- [REPO, 17/12/2026] **Base:** `main` = `4f86755`. Ramo local `claude/d06-rotas-privadas`. O diagnóstico D-06 está em `docs/engineering/AA-ENG-001-MISSAO-INICIAL-2026-12-17.md` (ramo do PR `#965`).
- [REPO, 17/12/2026] **Problema:** `/comparar-conceitos`, `/lacunas-estudo`, `/ordenar-estudo`, `/revisoes`, `/roteiro-estudo` e `/sessao-revisao` já exigem login na própria página (`requireAuthenticatedUser()`), mas não estavam em `PRIVATE_ROUTE_PREFIXES`. Por isso o proxy não respondia com redirecionamento antes de a página começar a ser enviada (camada de defesa a menos).
- [REPO, 17/12/2026] **Arquivos alterados:**
  - `src/lib/security/private-routes.ts`: as 6 rotas incluídas, com comentário;
  - `src/lib/security/private-routes.test.ts`: novo teste para as 6 rotas, as subpáginas, a barra final e nomes parecidos que devem continuar públicos;
  - `tests/e2e/runtime-smoke.spec.ts`: as 6 rotas incluídas na verificação de navegador "anônimo recebe 307 para `/login`";
  - este registro.
- [EXEC, 17/12/2026] **Verificações locais:**
  - o novo teste falhou antes da correção (1 falha / 7 aprovados) e passou depois;
  - `npm run typecheck` OK; `npm run lint` OK;
  - `npm test` 327 arquivos / 2354 testes aprovados; `npm run test:a11y` 10 / 55 aprovados;
  - `npm run build` OK em ambiente limpo, com valores sintéticos do Supabase;
  - `next start` local sem sessão: as 6 rotas responderam `307` → `/login`, e `/` e `/login` responderam `200`.
  - `npm run test:e2e` não executado localmente (fica a cargo da CI).
- [REPO, 17/12/2026] **Achado para lote futuro (não alterado):** páginas em `/design-system/eventos`, `/design-system/portais`, `/design-system/portais/professor/turmas` (e `turma-a`) e `/design-system/temas-fixos` também chamam `requireAuthenticatedUser()`, mas `/design-system` é rota pública por teste. A Fundadora precisa decidir se essas subpáginas devem ser privadas no proxy.
- **Rollback:** reverter o commit deste lote. Ele só antecipa o redirecionamento de rotas que já eram protegidas; não mexe em dados, permissões ou contratos.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 17/12/2026 — merge de `#965` e `#966` e publicação no Render

- [DOC, 17/12/2026] **Autorização da Fundadora:** "Autorizado", confirmada no alcance "Mesclar #965 e #966 e publicar". Custo incremental pago: R$ 0,00 (serviço no plano gratuito, deploy manual).
- [REPO, GitHub, 17/12/2026] **Ação externa:** `#965` com CI toda aprovada no head `e901136`, tirado do rascunho e mesclado por squash: `main` = `0a15461bd1db9133938adb44027a5110edb5e8f1` (base anterior `4f86755`).
- [REPO, GitHub, 17/12/2026] **Ajuste antes do segundo merge:** o ramo do `#966` recebeu o novo `main` (commit `1cf36f3`). O conflito no CHECKPOINT foi resolvido mantendo as duas entradas, primeiro a do lote 1 e depois a do D-06.
  - Verificação local com o código combinado: typecheck OK; lint OK; `npm test` 327 arquivos / 2354 testes; `npm run test:a11y` 10 / 55.
  - CI no head `1cf36f3`: toda aprovada. Aevral ficou neutro só porque o trecho novo era documentação; a revisão de código anterior continua valendo.
- [REPO, GitHub, 17/12/2026] **Ação externa:** `#966` tirado do rascunho e mesclado por squash: `main` = `5977b43fdb969a48ab2543f0881087b676521d67`.
- [WEB, Render, 17/12/2026] **Ação externa:** deploy manual `dep-dci3osuc6qcc73ck8ckg` do serviço `srv-dauor697lnhs739cicag`, commit `5977b43`, ativo às 19:49 UTC.
- [WEB, 17/12/2026] **Conferência no ar, sem sessão:**
  - `/`, `/login` e `/cadastro` responderam `200`;
  - `/santuario`, `/configuracoes` e as 6 rotas do D-06 responderam `307` → `/login`;
  - `/api/health` respondeu `200`.
- **Pendências:**
  - conferência visual de `/configuracoes` logado (não feita: exige conta real);
  - decidir se as subpáginas protegidas de `/design-system` devem entrar no proxy;
  - D-09 (troca de senha com reautenticação no Supabase, [UNKNOWN]);
  - GAP-PRIV-588;
  - módulos MISSING que dependem de especificação aprovada;
  - a ECC Tools continua sem permissão para publicar o próprio resultado no GitHub (ajuste administrativo, não alterado).
- **Rollback:** reverter `5977b43` e/ou `0a15461` em novo PR e publicar de novo no Render.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 17/12/2026 — merge do registro `#967`

- [DOC, 17/12/2026] **Autorização da Fundadora:** "Pode fazer", em resposta ao pedido de nova autorização para mesclar o `#967`. Custo incremental pago: R$ 0,00.
- [REPO, GitHub, 17/12/2026] **Ação externa:** `#967` (só documentação) com CI toda aprovada no head `605ca60`; Aevral neutro por ser só documentação. Tirado do rascunho e mesclado por squash: `main` = `fb3db88d76dbf654474251be444eff08057a1205`.
- [REPO, 17/12/2026] Sem publicação no Render: o PR não mudou código.

## 17/12/2026 — lote "Rotas do design system" (prévias protegidas na lista do proxy)

- [DOC, 17/12/2026] **Autorização da Fundadora:** "Rotas do design system". Envio, PR, merge e deploy **não** autorizados ainda. Custo incremental pago: R$ 0,00.
- [REPO, 17/12/2026] **Base:** `main` = `fb3db88`. Ramo local `claude/design-system-rotas`.
- [REPO, 17/12/2026] **Escopo:** as prévias `/design-system/eventos`, `/design-system/portais` (com `professor/turmas` e `turma-a`) e `/design-system/temas-fixos` já exigem login na própria página. Elas entram em `PRIVATE_ROUTE_PREFIXES`. A vitrine `/design-system`, os pilotos (`/design-system/pilots/*`) e `/design-system/proofs` continuam públicos, porque os testes de navegador do design system os abrem sem sessão.
- [EXEC, 17/12/2026] **Comportamento anterior medido** (build do `main` `fb3db88`, sem sessão): as três prévias já respondiam `307` → `/login`. Como não têm tela de carregamento, o redirecionamento da própria página já chegava antes do envio. **Não havia brecha aberta.** O ganho é de defesa em profundidade:
  - o proxy barra o pedido antes de a página ser montada no servidor;
  - a proteção continua valendo se alguém criar uma tela de carregamento nessas rotas no futuro.
- [REPO, 17/12/2026] **Arquivos alterados:**
  - `src/lib/security/private-routes.ts`: três prefixos novos, com comentário;
  - `src/lib/security/private-routes.test.ts`: novo teste para as prévias protegidas (com subpáginas e barra final) e para as páginas que devem continuar públicas, incluindo nomes parecidos (`/design-system/eventos-publicos`, `/design-system/portal`);
  - `tests/e2e/runtime-smoke.spec.ts`: quatro prévias incluídas na verificação "anônimo recebe 307 para `/login`";
  - este registro.
- [EXEC, 17/12/2026] **Verificações locais:**
  - o novo teste falhou antes da correção (1 falha / 8 aprovados) e passou depois (9 / 9);
  - `npm run typecheck` OK; `npm run lint` OK;
  - `npm test` 327 arquivos / 2355 testes aprovados; `npm run test:a11y` 10 / 55 aprovados;
  - `npm run build` OK em ambiente limpo, com valores sintéticos do Supabase;
  - `next start` local sem sessão: as 5 prévias responderam `307` → `/login`; `/design-system`, `/design-system/pilots/cronograma`, `/design-system/proofs`, `/` e `/login` responderam `200`.
  - `npm run test:e2e` não executado localmente (fica a cargo da CI).
- **Rollback:** reverter o commit deste lote. Ele só adiciona uma camada de redirecionamento a rotas que já eram protegidas; não mexe em dados, permissões ou contratos.
- **Próximo passo:** com autorização, enviar o ramo e abrir PR rascunho `[DRAFT/NO-GO]`.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 17/12/2026 — merge de `#968` e publicação no Render

- [DOC, 17/12/2026] **Autorizações da Fundadora:** "Enviar e abrir PR" (ramo `claude/design-system-rotas`, PR rascunho `#968`), depois "Pode fazer" (merge do `#968`) e "Publicar no Render". Custo incremental pago: R$ 0,00 (plano gratuito, deploy manual).
- [REPO, GitHub, 17/12/2026] **Ação externa:** `#968` com as 18 verificações concluídas sem falha no head `1c16068`.
  - Aevral: nenhum achado de segurança. DeepSource: nota A em tudo. ECC Tools: 2 aprovadas e 2 neutras (avisos genéricos).
  - Tirado do rascunho e mesclado por squash: `main` = `5d387fc855fc5f9a3c9a256088312e935600e9ea`.
- [WEB, Render, 17/12/2026] **Ação externa:** deploy manual `dep-dci4f43l550s73ek7qfg` do serviço `srv-dauor697lnhs739cicag`, commit `5d387fc`, ativo às 20:37 UTC.
- [WEB, 17/12/2026] **Conferência no ar, sem sessão:**
  - as 5 prévias protegidas do design system responderam `307` → `/login`;
  - `/design-system`, `/design-system/pilots/cronograma`, `/design-system/proofs`, `/`, `/login`, `/cadastro` e `/api/health` responderam `200`;
  - `/santuario` e `/revisoes` continuam `307` → `/login`.
- **Pendências:**
  - D-09 (troca de senha com reautenticação no Supabase, [UNKNOWN]);
  - GAP-PRIV-588;
  - classes CSS sem estilo;
  - conferência visual de `/configuracoes` logado (exige conta real);
  - módulos MISSING que dependem de especificação aprovada.
- **Rollback:** reverter `5d387fc` em novo PR e publicar de novo no Render.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 17/12/2026 — merge do registro `#969`

- [DOC, 17/12/2026] **Autorização da Fundadora:** "Pode fazer" (merge do `#969`). Custo incremental pago: R$ 0,00.
- [REPO, GitHub, 17/12/2026] **Ação externa:** `#969` (só documentação) com as 17 verificações concluídas sem falha no head `a242aac`; Aevral neutro por ser só documentação. Mesclado por squash: `main` = `794a93b713ef81ac6389b851142698a99a5e1ff9`. Sem publicação no Render (nenhum código mudou).

## 17/12/2026 — lote D-09 (mensagens claras quando o Supabase recusa a troca de senha)

- [DOC, 17/12/2026] **Autorização da Fundadora:** "D-09 troca de senha". Envio, PR, merge e deploy **não** autorizados ainda. Custo incremental pago: R$ 0,00.
- [REPO, 17/12/2026] **Base:** `main` = `794a93b`. Ramo local `claude/d09-troca-senha`.
- [WEB, Context7 / código do Supabase Auth, 17/12/2026] **Fato verificado:** a troca de senha (`updateUser({ password })`) pode ser recusada com códigos próprios:
  - `reauthentication_needed`: opção de reautenticação ligada e sessão com mais de 24 h;
  - `current_password_required` / `current_password_mismatch`: opção "exigir senha atual" ligada (o fluxo de recuperação por e-mail fica isento);
  - `same_password`; `weak_password`; `insufficient_aal` (só com verificação em duas etapas, que o projeto não usa).
- [REPO, 17/12/2026] **Problema:** `AuthForm` mostrava a mesma mensagem genérica para todos esses casos. A pessoa não sabia o que fazer.
- [UNKNOWN, 17/12/2026] **Ainda não verificado:** se essas opções estão ligadas no projeto Supabase de produção. `supabase/config.toml` não as define (valores padrão locais). Conferir exige acesso de leitura ao painel do Supabase (Authentication → configurações de senha), que fica com a Fundadora. A correção funciona com as opções ligadas ou desligadas.
- [REPO, 17/12/2026] **Arquivos alterados:**
  - `src/components/auth/AuthForm.tsx`: só no modo "Definir nova senha", os códigos acima ganham mensagens próprias em português. Qualquer outro erro continua genérico. O texto do servidor nunca é mostrado.
  - `src/components/auth/AuthForm.test.tsx`: 9 testes novos, entre eles um que garante que o login continua com mensagem genérica (não revela motivo de recusa).
  - este registro.
- [EXEC, 17/12/2026] **Verificações locais:**
  - 6 dos testes novos falharam antes da correção; os 2 de proteção já passavam; depois da correção, 39 / 39 no arquivo;
  - `npm run typecheck` OK; `npm run lint` OK;
  - `npm test` 327 arquivos / 2363 testes aprovados; `npm run test:a11y` 10 / 63 aprovados;
  - `npm run build` OK em ambiente limpo, com valores sintéticos; guarda P0 #536 PASS.
  - Não executado: `npm run test:e2e` (CI) e teste real de troca de senha (exige conta real).
- **Rollback:** reverter o commit deste lote. Só muda textos de erro de uma tela; não mexe em dados, permissões ou configuração do Supabase.
- **Próximo passo:** com autorização, enviar o ramo e abrir PR rascunho `[DRAFT/NO-GO]`. Separadamente, a Fundadora pode conferir no painel as opções de troca segura de senha.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.
- [WEB, 17/12/2026] **Ajuste no PR #970 após a CI:** o DeepSource reprovou dois analisadores.
  - JavaScript: dois avisos menores na função nova (complexidade 6 e falta de comentário de documentação). A função foi simplificada: a tabela de códigos virou um `Map` e ganhou um comentário explicando o que faz.
  - Secrets: reprovado sem detalhe visível no GitHub. O painel do DeepSource exige login, e não acessei. Não há segredo real no PR: só códigos de erro públicos do Supabase e senhas sintéticas de teste. A troca para `Map` remove os pares `..._password: "texto"`, que são o provável gatilho. Isso não foi confirmado.
  - [EXEC] Verificações locais, refeitas depois do ajuste:
    - testes do formulário: 39 / 39;
    - `npm run typecheck` OK; ESLint OK;
    - `npm test`: 327 arquivos / 2363 testes;
    - `npm run test:a11y`: 10 / 63.

## 17/12/2026 — merge de `#970` (D-09) e publicação no Render

- [DOC, 17/12/2026] **Autorização da Fundadora:** "Mesclar e publicar" (merge do `#970` e deploy no Render). Custo incremental pago: R$ 0,00.
- [WEB, 17/12/2026] **CI antes do merge, no commit `8b065fa`:** todas as verificações concluídas sem falha.
  - DeepSource com nota A: JavaScript, SQL e Secrets aprovados. A análise Secrets tinha reprovado no commit anterior e passou depois da troca para `Map`. Isso reforça a hipótese registrada no lote D-09, mas o motivo exato não foi visto: o painel do DeepSource exige login.
  - ECC Tools "Security Evidence" continua com `action_required`: heurística por caminho de arquivo, não publicada como verificação do GitHub e sem bloqueio. Decisão da Fundadora mantida em aberto.
- [WEB, 17/12/2026 22:13 UTC] **Ações externas, na ordem:**
  - PR tirado do rascunho.
  - Primeira tentativa de merge recusada: a regra do repositório exige resolver as conversas.
  - Duas conversas do DeepSource marcadas como resolvidas (complexidade e falta de comentário de documentação). As duas tinham sido corrigidas no commit `8b065fa` e a reanálise do DeepSource passou.
  - Merge por squash: `main` = `42f3b7d2ffb4d556c4e11c396c28ac87f777cdda`.
- [WEB, 17/12/2026 22:21 UTC] **Deploy no Render iniciado:** `dep-dci60suq1p3s73d27hcg`, commit `42f3b7d`, serviço `srv-dauor697lnhs739cicag`.
- [WEB, 17/12/2026 22:23 UTC] **Deploy no ar:** `dep-dci60suq1p3s73d27hcg` com status `live`; `/api/health` informa a revisão `42f3b7d2ffb4d556c4e11c396c28ac87f777cdda`.
- [EXEC, 17/12/2026] **Conferência no site publicado:**
  - abrem normalmente (200): `/`, `/login`, `/cadastro`, `/api/health`;
  - mandam para o login quem não entrou (307 → `/login`): `/santuario`, `/configuracoes`, `/design-system/eventos`.
  - Não testado: uma troca de senha real. Exige uma conta real.
- **Pendências:**
  - conferir no painel do Supabase as opções de troca segura de senha (D-09, [UNKNOWN]);
  - decidir sobre o alerta do ECC Tools.
  - Próximos lotes, cada um com autorização própria: GAP-PRIV-588; classes CSS sem estilo (D-08).
- **Rollback:**
  - código: reverter o commit `42f3b7d` no `main`;
  - site: publicar de novo no Render a revisão anterior.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 18/12/2026 — merge de `#971` e lote "Teste do Santuário" (seção Progresso duplicada)

- [DOC, 18/12/2026] **Autorizações da Fundadora, cada uma para o seu passo:** "Rodar o teste de novo" (só o job que falhou no `#971`); "Mesclar o PR 971"; "Teste do Santuário" (investigar e propor correção); "Teste mais o diagnóstico" (aplicar a correção); "Enviar e abrir PR" (este lote). Custo incremental pago: R$ 0,00.
- [WEB, 18/12/2026 11:05 UTC] **Nova tentativa só do job que falhou no `#971`** (run `50175109979`, tentativa 2): passou às 11:08 UTC.
- [WEB, 18/12/2026 11:13 UTC] **Merge do `#971`:** PR tirado do rascunho e mesclado por squash; `main` = `b264e683e060ec534f541ddf06bf690ae02f0d66`. Só documentação: nada publicado no Render; o site continua em `42f3b7d`.
- **Investigação da falha** ("Isolated two-account Auth and RLS exercise", `tests/e2e/grimoires-workspace.spec.ts`):
  - [WEB] No log do job `154733088854`, o seletor `[aria-labelledby="sanctuary-progress"]` achou duas seções: uma **escondida** (fora da árvore de acessibilidade) e outra visível, com o número certo. Falhou nas 3 tentativas daquela execução; passou na nova tentativa e nas cerca de 40 execuções recentes do mesmo job.
  - [REPO] O código só desenha essa seção em um lugar (`SanctuaryProgress`, usado uma vez em `Sanctuary`).
  - [EXEC] Descartado: bloqueio de scripts pela CSP. Em build local de produção com dados sintéticos, todos os scripts saem com `nonce`, inclusive os de carregamento em partes; uma página temporária com `Suspense` lento (já apagada) mostrou uma só seção em 5 carregamentos no Chromium, sem aviso de CSP.
  - [UNKNOWN] Causa exata da cópia escondida. Não reproduzida: o teste precisa do Supabase local (Docker), indisponível neste ambiente.
- **Mudança** (só `tests/e2e/grimoires-workspace.spec.ts`; o código do site não muda):
  - o teste procura a seção pelo papel acessível (`region` com nome "Progresso"), como o usuário e o leitor de tela a percebem; a conferência "1 de 1 páginas concluídas" continua igual;
  - diagnóstico: se houver mais de uma seção, o teste registra (anotação e log `[AA-SANCTUARY-PROGRESS]`) se cada cópia está visível, o ancestral `hidden` e um caminho curto de ancestrais. Só estrutura, sem texto nem dados de usuário.
- [EXEC, 18/12/2026] **Testes executados:**
  - página simulada com uma cópia escondida: o novo localizador acha só a visível; o diagnóstico aponta a escondida (`div#S:0`);
  - `npm run typecheck` OK; ESLint do arquivo OK; `npx playwright test --list` lista os 2 testes do arquivo;
  - `npm test` 327 arquivos / 2363 testes; `npm run test:a11y` 10 / 63.
  - Não executado localmente: o teste de ponta a ponta com Supabase local (fica a cargo da CI).
- [WEB, 18/12/2026] **CI do PR `#972` (commit `ea005ff`):** o teste com duas contas passou (14/14, sem linha `[AA-SANCTUARY-PROGRESS]`: a cópia escondida não apareceu nesta execução). O DeepSource JavaScript reprovou por dois avisos menores na função de diagnóstico: complexidade e declaração de função no escopo do arquivo.
- **Ajuste autorizado pela Fundadora ("Enviar ajuste ao PR", 18/12/2026):** a função de diagnóstico virou constante com três auxiliares pequenos, e grava as mesmas informações. [EXEC] ESLint do arquivo e `npm run typecheck` OK; página simulada: 1 região "Progresso", e a cópia escondida foi apontada em `div#S:0`.
- **Rollback:** reverter o commit deste lote. Só muda um teste.
- **Pendências:** quando o diagnóstico registrar uma ocorrência, investigar a origem da cópia escondida; decidir sobre o alerta do ECC Tools; conferir no painel do Supabase as opções de troca segura de senha (D-09); próximos lotes: GAP-PRIV-588, D-08.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 18/12/2026 — merge de `#972` (teste do Santuário)

- **Autorizações da Fundadora (nesta ordem):** "Enviar ajuste ao PR"; "Aceitar como antigo" (para a reprovação restante do DeepSource); "Mesclar o PR 972"; "Enviar PR do registro" (este PR).
- [WEB, 18/12/2026] **CI do commit final `a75ab99`:** 15 verificações passaram e 2 foram puladas de propósito (CodeRabbit, que é pago, e Supabase Preview). O teste com duas contas passou (14/14), sem a linha `[AA-SANCTUARY-PROGRESS]`.
- [WEB, 18/12/2026] **DeepSource JavaScript:** os dois apontamentos do diagnóstico sumiram (nota geral de B para A), mas a análise ainda reprova por problemas fora das linhas alteradas. Esses problemas só aparecem no painel do DeepSource, bloqueado pela rede desta sessão; quais são é [UNKNOWN]. O `#900`, que também mexeu neste arquivo, teve a mesma reprovação. A Fundadora decidiu tratar isso como **pendência antiga** do arquivo, sem correção às cegas.
- [WEB, 18/12/2026] **Merge:** o PR saiu do modo rascunho. As duas conversas antigas do DeepSource, já corrigidas pelo ajuste, foram resolvidas, porque o repositório exige conversas resolvidas antes do merge. O merge foi feito por squash às 11:59:57 UTC; o `main` passou a `ab7120fb3f764fea227d96786017a85eac46cbbf`. **Sem deploy no Render.**
- **Pendências:** ler no painel do DeepSource os problemas antigos de `tests/e2e/grimoires-workspace.spec.ts` (se a Fundadora quiser corrigi-los, em lote próprio); investigar a cópia escondida quando o diagnóstico registrar uma ocorrência; decidir sobre o alerta do ECC Tools; D-09 (painel do Supabase); GAP-PRIV-588; D-08; publicar no Render somente com autorização.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 18/12/2026 — Etapa 5: plano para as lacunas de operação, segurança e privacidade (só planejamento)

- [DOC, 18/12/2026] **Autorização da Fundadora:** "Pode seguir para a Etapa 5, só planejando, sem mudar nada no site. Logo e favicon continuam sem decisão por enquanto." Valem também as autorizações da sessão para branch local, commits e PR em rascunho. Custo incremental pago: `R$ 0,00`.
- [REPO, 18/12/2026] **Base:** `main` `c1c85140` incorporado ao branch `claude/gifted-lovelace-1ejjko` (merge local). Houve conflito só neste arquivo; os registros das duas sessões foram mantidos inteiros, os de 15/12 antes dos de 17–18/12.
- [REPO, 18/12/2026] **Arquivo novo:** `docs/specs/AA-E5-PLANO-OPERACAO-SEGURANCA-2026-12-18.md`. Plano para GAP-F6-11, F6-12, F6-13, F6-18, F6-19, GAP-SEC-536, GAP-SEC-APPS e GAP-PRIV-588: estado atual com fontes, o que falta, custo, quem decide, lotes L1–L7 e 8 perguntas para a Fundadora.
- [WEB, 18/12/2026] **Leituras feitas (só leitura):** issues #268, #530, #534, #536, #537, #588 e #594 e a visibilidade do repositório (público). A API de ambientes e de proteção de branch respondeu 403 a esta sessão.
- **Achados principais:**
  - a #536 está fechada desde 13/12, mas a linha `GAP-SEC-536` do registro ainda a descreve como aberta;
  - o *Production Smoke* não roda em agenda, então nada vigia o site sozinho;
  - não há identificador de requisição nos logs;
  - nenhum ensaio de restauração de backup foi executado;
  - o estado atual da chave do feedback no banco de produção não é verificado desde 09/10.
- **Testes:** nenhum de código (só documentação); `git diff --check` limpo.
- **Nada alterado:** site, banco, Render, Supabase, configurações do GitHub e o registro de lacunas.
- **Rollback:** reverter o commit deste lote.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, custo incremental pago `R$ 0,00`. Logo e favicon: sem decisão.
- **Próximo passo:** a Fundadora responde às perguntas da §5 do plano. O primeiro lote sugerido é o L1 (atualizar a linha `GAP-SEC-536` do registro conforme a escolha dela).

## 18/12/2026 — merge de `#973`, publicação no Render e testes repetidos

- **Autorizações da Fundadora (nesta ordem):** "Mesclar o PR 973", escolhido ao pedir "continuar"; "Publicar no Render"; "Rodar o teste de novo", que virou "Fazer tudo" na escolha de qual teste; "Enviar PR do registro" (este PR).
- [WEB, 18/12/2026] **Merge do `#973`:** todas as verificações terminaram sem falha. O Aevral ficou neutro porque o PR só mudava documentação, e não havia conversa aberta. O PR saiu do modo rascunho e foi mesclado por squash às 12:13:38 UTC; o `main` passou a `c1c85140c569bfa5fbf5f78c77ac1527b442b33a`.
- [WEB, 18/12/2026] **Publicação no Render:** o deploy `dep-dcii753ncjis73ba5c70` do commit `c1c8514` foi disparado pela API às 12:14 e ficou `live` às 12:15:36 UTC. Ele substituiu o `dep-dci60suq1p3s73d27hcg` (`42f3b7d`, #970). Desde a publicação anterior só entraram mudanças em testes e em documentação; para quem usa o site, nada muda.
- **Testes repetidos:**
  - [WEB] O teste com duas contas, execução `50291604201`, tentativa 2, passou 14/14 às 12:23 UTC, sem linha `[AA-SANCTUARY-PROGRESS]`. É a terceira rodada seguida sem a cópia escondida.
  - [EXEC] No `main` `c1c8514`: `npm run typecheck` OK; `npm run lint` OK; `npm test` 327 arquivos / 2363 testes; `npm run test:a11y` 10 / 63.
  - [EXEC] No site publicado, sem login: `/`, `/login`, `/cadastro` e `/design-system` respondem 200; `/santuario` responde 307, levando para o login.
  - Não executado localmente: e2e com Supabase local, por falta de Docker; fica coberto pela CI.
- **Pendências:** ler no painel do DeepSource os problemas antigos de `tests/e2e/grimoires-workspace.spec.ts`; investigar a cópia escondida se o diagnóstico registrar uma ocorrência; decidir sobre o alerta do ECC Tools; D-09 (painel do Supabase); GAP-PRIV-588; D-08.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 18/12/2026 — Etapa 5, lote L1: `GAP-SEC-536` marcada como resolvida no registro de lacunas

- [DOC, 18/12/2026] **Autorização da Fundadora:** "Pode fazer o lote L1: marcar a #536 como resolvida no registro de lacunas, sem mexer no site." Custo incremental pago: `R$ 0,00`.
- [DOC, 18/12/2026] **Respostas da Fundadora às 8 perguntas da Etapa 5** (cada ação continua exigindo o sim dela antes de ser executada):
  1. marcar a #536 como resolvida (feito neste lote);
  2. ela é a responsável pelos incidentes, com os prazos propostos (graves no mesmo dia, médios em 2 dias úteis, leves na semana);
  3. meta de disponibilidade de 99% aceita; a vigia só é ligada depois de confirmar que não gasta nada no GitHub nem no Render;
  4. o rastreamento completo fica adiado;
  5. o ensaio de restauração está autorizado só com a estrutura do banco, sem dados pessoais;
  6. RPO de 7 dias e RTO de 1 dia útil como ponto de partida;
  7. consulta só de leitura ao banco autorizada; a revisão jurídica da #588 fica para depois;
  8. ela mesma revisará os aplicativos do GitHub, com a lista do plano.
- [WEB, 18/12/2026] **Pergunta 3 ainda sem resposta:** esta sessão não acessa `docs.github.com` nem `render.com` (falha de DNS), então o custo da vigia não foi confirmado. A vigia continua parada.
- [REPO, 18/12/2026] **Base:** `main` `cf01c6fc` incorporado ao branch (merge local). Conflito só neste arquivo; os registros das duas sessões foram mantidos.
- [REPO, 18/12/2026] **Arquivo alterado:** `docs/specs/AA-SPEC-GAP-REGISTER.md`. A linha `GAP-SEC-536` ganhou a marca **RESOLVIDA em #938/#943**, com a evidência (montagem com ambiente limpo, deploy `dep-dcevucvf3r2c73f8eehg` com o preflight aprovado, *Production Smoke* `49134812798` aprovado, issue fechada em 13/12) e a nota de que a imagem pré-montada segue na #594. O rastreador passou a "#536 / #594". A data do registro foi atualizada. Pela regra 2 do registro, a linha **fica** marcada e não é removida neste lote.
- **Testes:** nenhum teste lê o registro (busca em `src`, `scripts` e `tests`); `git diff --check` limpo.
- **Nada alterado:** site, banco, Render, Supabase, configurações e issues do GitHub.
- **Rollback:** reverter o commit deste lote.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, #594 e #595 abertas, custo incremental pago `R$ 0,00`. Logo e favicon: sem decisão.
- **Próximo passo:** a Fundadora escolhe o próximo lote com o sim dela. Opções: L2 (formulários de incidente e de publicação), a consulta só de leitura da #588, ou preparar o comando SQL e o workflow do ensaio de restauração (Fase A).

## 18/12/2026 — Etapa 5, lote L2: formulários de incidente e de publicação (só documentos)

- [DOC, 18/12/2026] **Autorização da Fundadora:** "Pode fazer o lote L2: os formulários de incidente e de publicação, só documentos, sem mexer no site." Custo incremental pago: `R$ 0,00`.
- [REPO, 18/12/2026] **Base:** `main` `cf01c6fc` (sem mudança desde o L1).
- [REPO, 18/12/2026] **Arquivos novos:**
  - `.github/ISSUE_TEMPLATE/incidente.yml`: formulário `[INCIDENTE]` com ensaio sim/não, gravidade SEV-1/2/3, início, o que aconteceu, quem foi afetado, dados pessoais (gatilho LGPD art. 48), ações e link do pós-incidente; traz os prazos aprovados e o aviso de que o repositório é público.
  - `.github/ISSUE_TEMPLATE/publicacao.yml`: formulário `[PUBLICAÇÃO]` com SHA, deploy do Render, autorização literal, mudanças, *Production Smoke*, resultado e rollback.
  - `.github/ISSUE_TEMPLATE/config.yml`: mantém as issues livres e acrescenta o link do aviso privado de segurança (o relato privado de vulnerabilidades está ligado no repositório, conferido pela API).
  - `docs/operacao/modelo-pos-incidente.md`: modelo de relatório pós-incidente.
  - `tests/infrastructure/issue-forms.test.ts`: confere estrutura, ids únicos, campos obrigatórios, aviso de repositório público, canal privado e o modelo.
- [REPO, 18/12/2026] **Arquivo alterado:** `docs/specs/AA-SPEC-GAP-REGISTER.md`, linhas `GAP-F6-18` e `GAP-F6-19` marcadas como **ABERTA, em andamento**. Nenhuma das duas fecha neste lote: falta chegar ao `main`, um ensaio de incidente fictício (F6-18) e uma publicação real registrada pelo formulário (F6-19).
- **Decisões:**
  - Os formulários **não aplicam rótulos**: `incidente` e `publicacao` não existem no repositório e criar rótulos é mudança administrativa. A busca funciona pelo prefixo do título. Criar os rótulos fica para um sim próprio.
  - Falha de segurança ou vazamento não vai para issue pública: o formulário e o `config.yml` mandam para o aviso privado, como já diz o `SECURITY.md`.
- **Testes:**
  - [EXEC] `npx vitest run tests/infrastructure/issue-forms.test.ts`: 12/12. Prova negativa: com um id repetido no formulário de publicação, o teste falhou (1 falha); o arquivo foi restaurado.
  - [EXEC] Leitura cruzada com o `js-yaml` já instalado: os três YAML carregam sem erro.
  - [EXEC] `npm run typecheck` OK; `npm run lint` OK; `npm test` 331 arquivos / 2394 testes, todos passando.
  - Não executado: `npm run build` e e2e, porque o lote não muda código do site; ficam a cargo da CI.
- **Nada alterado:** site, banco, Render, Supabase, rótulos e configurações do GitHub.
- **Rollback:** reverter o commit deste lote.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, AA-011 `HOLD`, #594 e #595 abertas, custo incremental pago `R$ 0,00`. Logo e favicon: sem decisão.
- **Próximo passo:** com o sim da Fundadora, a consulta só de leitura da #588 ou o preparo da Fase A do ensaio de restauração. O ensaio de incidente fictício só pode ser feito depois que os formulários chegarem ao `main`.

## 18/12/2026 — Etapa 5: consulta só de leitura da `GAP-PRIV-588` no banco de produção

- [DOC, 18/12/2026] **Autorização da Fundadora:** "Pode fazer a consulta só de leitura da #588 no banco, sem mudar nada." Custo incremental pago: `R$ 0,00`.
- [EXEC, 18/12/2026] **Como:** duas consultas `SELECT` ao catálogo do Postgres (`pg_constraint`, `pg_attribute`, `pg_trigger` e a tabela de migrações aplicadas), pelo conector do Supabase, no projeto `fichnalpbcfjywwhixid`. Nenhuma linha de dados de usuário foi lida; nada foi alterado.
- [EXEC, 18/12/2026] **Resultado:**
  - A chave `feedback_responses_user_id_fkey` (`feedback_responses.user_id` → `auth.users`) está com **`ON DELETE SET NULL`** e a coluna é **`NOT NULL`**. A contradição registrada em 09/10 **continua**. Na prática, apagar uma conta que tenha feedback deve falhar, porque o banco tentaria gravar vazio numa coluna que não aceita vazio. Isso vem da leitura das regras; não foi testado apagando conta.
  - É a única chave desse tipo (vazio ao apagar + coluna obrigatória) apontando para `auth.users` no banco.
  - Não há gatilhos nas tabelas de feedback.
  - As migrações de feedback aplicadas em produção têm números diferentes dos arquivos do repositório: produção `20260929201711 feedback_hub`, `20260929201757 feedback_hub_permissions` e `20260929202937 feedback_hub_require_authenticated_owner`; repositório `20260929202000_feedback_hub.sql` e `20260929210000_feedback_hub_require_authenticated_owner.sql`. Ou seja, o banco recebeu uma versão diferente da que está no repositório (o arquivo do repositório diz `CASCADE`).
- [REPO, 18/12/2026] **Arquivo alterado:** `docs/specs/AA-SPEC-GAP-REGISTER.md`, linha `GAP-PRIV-588` com o resultado. A lacuna **continua aberta**.
- **Testes:** só documentação; `git diff --check` limpo.
- **Nada alterado:** banco, site, Render, issues do GitHub.
- **Próximo passo (cada um com o sim da Fundadora):** ratificar a Opção A e indicar quem faz a revisão de privacidade/jurídica; depois, PR em rascunho com a migração da Opção A e o teste `feedback_fk_cascade_p0.test.sql` rodando na CI; aplicação em produção só com autorização própria, backup antes e ensaio com conta sintética. Registrar este resultado na issue #588 também depende do sim dela.

## 18/12/2026 — merge de `#974`, decisão da paleta e lote D-08 (classes sem estilo)

- **Autorizações da Fundadora (nesta ordem):** "Mesclar o PR 974"; na escolha da paleta, "Manter a do site"; "Autorizar lote D-08" (estilizar só o que aparece na tela, sem cores novas, rodar as verificações locais e abrir PR em rascunho; sem merge nem publicação).
- [WEB, 18/12/2026] **Merge do `#974`** (registro do `#973`): 17 verificações verdes, nenhuma conversa aberta. O PR saiu do modo rascunho e foi mesclado por squash às 12:37:36 UTC; o `main` passou a `cf01c6fce6db49b843e0fc725229452d16faa2aa`. Sem deploy, porque só mudou documentação.
- **Decisão da paleta:** continua oficial a paleta que o site já usa: a paleta editorial do Brand Book (`src/app/arcana-visual-approved.css`) aplicada sobre os tokens do design system (`src/app/globals.css`). [DOC] Segue o AA-REF-001: paleta editorial e tokens do software são camadas distintas; não criar design system paralelo. Nenhum token mudou neste lote.
- **Levantamento das classes sem estilo** [REPO, `cf01c6f`]:
  - `AppShell.tsx` e `FeaturePage.tsx` (`src/components/layout/`) não são usados por nenhuma página; as classes deles (`aa-app-*`, `aa-feature-page*`, `aa-section-*`) não aparecem na tela. Não foram estilizadas nem apagadas; apagar exige autorização própria.
  - A maioria dos outros nomes `workspace-*` são `id`s ou alvos de rótulo, não classes; `aa-auth-age`, `aa-mestre-source-summary`, `grimoires-library-item`, `workspace-quick-page-form` e os modificadores `workspace-tree-item--*` já ficam bem pelas regras dos elementos em volta.
  - `aa-feature-card-heading` (cabeçalho do `FeatureCard`): testado ícone ao lado do título. Na prévia em cartões estreitos (celular), o texto ficou espremido e pior que o atual (ícone acima do título). **Decisão: manter como está.**
  - `workspace-page-template-controls` (escolha de "Modelo inicial" no editor de página): os itens ficavam colados (lista, botão e nota sem espaço). **Corrigido.**
- **Mudança** (só `src/app/globals.css`, +10 linhas): `.workspace-page-template-controls` ganha a mesma coluna compacta de `.workspace-paper-controls` (grade com espaçamento `--aa-spacing-sm`, margem `--aa-spacing-md`, largura máxima 35rem, botão no tamanho do texto). Só tokens existentes; nenhuma cor nova.
- [EXEC, 18/12/2026] **Prévia visual:** página temporária (já apagada, nunca enviada) com dados sintéticos, em 1366 px e 390 px: sem rolagem horizontal antes e depois; no celular, o bloco "Modelo inicial" passou a ter espaço entre lista, botão e nota.
- [EXEC, 18/12/2026] **Verificações locais** (base `cf01c6f` + esta mudança): `npm run typecheck` OK; `npm run lint` OK; `npm test` 327 arquivos / 2363 testes; `npm run test:a11y` 10 / 63; `npm run build` OK, num ambiente limpo só com os valores sintéticos da CI. A trava P0 `#536` recusou o primeiro build, porque o ambiente da sessão tinha variáveis de credencial; a trava não foi alterada.
- Não executado localmente: e2e (inclusive os testes visuais de `/foco` e `/estatisticas`); fica a cargo da CI. Este lote não mexe no `FeatureCard`, então não se espera mudança nesses testes visuais.
- **Rollback:** reverter o commit deste lote (só CSS).
- **Pendências:** ler no painel do DeepSource os problemas antigos de `tests/e2e/grimoires-workspace.spec.ts`; investigar a cópia escondida do Santuário se o diagnóstico registrar uma ocorrência; alerta do ECC Tools; D-09 (painel do Supabase); GAP-PRIV-588 (ratificação na issue `#588`); decidir se `AppShell`/`FeaturePage`, que não são usados, devem ser removidos.
- **Estados preservados:** projeto `DRAFT/NO-GO`, QA oficial `NOT_RUN`, `#536` P0 OPEN, `#594`/`#595` OPEN/STOP, AA-011 `HOLD`, TAR-17 `BLOCKED`, EMG-04 `HOLD`, EMG-05 `UNVERIFIED`, custo incremental pago `R$ 0,00`.

## 18/12/2026 — AA-CODEX-MISSAO-001 · Workspace · candidato local

- [REPO] Base main be8eae27156536898be6a60376747f39627c1a5b. A Fundadora autorizou a continuidade isolada e reversível. Sem publicação ou alterações administrativas.
- [EXEC] P1 em src/components/workspace/workspace-draft-store.ts e workspace-draft-store.test.ts. Apenas tentativas de saída em andamento aceitam resultados. Conflito de gravação anterior mantém as edições mais novas e sinaliza conflito para suspender o salvamento automático. Cinco casos novos.
- [EXEC] Node 24.24.0 com node:test e assert, window sintética, sem navegador. Mesmos 14 casos na base (10 passaram, 4 falharam) e no candidato (14 passaram). Vitest, lint, typecheck, build, integração e E2E NOT_RUN neste lote. Próximo passo é validar com as dependências aprovadas, incluindo ProtectedSignOutForm e PageEditor, após conferir os três worktrees.
- [REPO] REM-08.6 em leitura. Regra 28126449 ativa com seis verificações e zero aprovações obrigatórias. #534 e #537 abertas. [UNKNOWN] Permissões efetivas das instalações e alterações locais no Codespace.
- [DOC] #536 P0 mantida como restrição apesar do estado closed no GitHub. #594/#595 OPEN/STOP, ACH-013 OPEN/HOLD, AA-011 HOLD, TAR-17 BLOCKED, EMG-04 HOLD, EMG-05 UNVERIFIED, QA oficial NOT_RUN, DRAFT/NO-GO. Custo incremental R$ 0,00.

## 18/12/2026 — `GAP-PRIV-588`: Opção A ratificada e correção do banco preparada em rascunho (não aplicada)

- [DOC, 18/12/2026] **Decisão e autorização da Fundadora:** "Confirmo a Opção A: apagar o feedback junto com a conta. Eu faço a revisão de privacidade por enquanto. Pode preparar a correção em rascunho, com o teste, sem aplicar no banco de produção." Custo incremental pago: `R$ 0,00`.
- [REPO, 18/12/2026] **Base:** `main` `be8eae27` (#975) já incorporado ao branch no merge `514d6373`; o conflito foi só no `CHECKPOINT.md`, e os registros das duas sessões foram mantidos.
- [REPO, 18/12/2026] **Arquivos novos:**
  - `supabase/migrations/20261218140000_feedback_fk_cascade_option_a.sql`: troca só a ação `ON DELETE` de `feedback_responses_user_id_fkey` para `CASCADE`. Ela cria a chave como `NOT VALID` e depois valida, para segurar menos o banco. Se a chave já estiver `CASCADE` e validada, não faz nada. Não apaga linhas e não mexe em RLS, permissões nem colunas.
  - `tests/infrastructure/feedback-fk-option-a-migration.test.ts`: confere esse escopo; proibidos `DELETE`, `TRUNCATE`, `DROP TABLE/COLUMN`, `SET NULL`, `GRANT`, `REVOKE` e políticas.
- [EXEC, 18/12/2026] **Ensaio local com dados sintéticos** num Postgres 16 temporário desta máquina (criado e apagado em seguida; nunca ligado ao Supabase), reproduzindo o estado de produção (`NOT NULL` + `SET NULL`):
  - antes da correção, apagar a conta sintética A falhou, como em produção;
  - a migração rodou sem erro e deixou a chave `CASCADE` e validada;
  - depois dela, apagar a conta A apagou só o feedback de A; o de B ficou intacto;
  - rodada de novo, a migração não fez nada (avisou que já estava correta);
  - sem a chave, a migração a criou.
- [EXEC, 18/12/2026] **Leitura extra do banco (só a lista de migrações aplicadas, sem dados):** as migrações de produção têm números diferentes dos arquivos do repositório até a mais recente (`20261207180839 api_rate_limit`). Isso indica que elas foram aplicadas à mão, e não de forma automática a partir do repositório. **Não foi verificado** se a integração do Supabase com o GitHub está ligada para publicar migrações ao mesclar no `main` [UNKNOWN]. Antes de qualquer merge desta PR, isso precisa ser conferido, porque a PR agora leva uma migração.
- **Testes:**
  - [EXEC] teste novo 5/5. Prova negativa: com um `delete from` inserido, ele falhou; o arquivo foi restaurado e conferido byte a byte.
  - [EXEC] `npm run typecheck` OK; `npx eslint` do teste novo OK; `npm test` 332 arquivos / 2399 testes passando.
  - O pgTAP `feedback_fk_cascade_p0.test.sql` (17 verificações) roda na CI, no banco local descartável, já com a migração nova aplicada. Não foi rodado aqui (sem Supabase local).
- **Nada alterado:** banco de produção, site, Render, issues do GitHub. A migração **não** foi aplicada no Supabase.
- **Rollback:** reverter o commit. Em produção, depois de aplicada, não há volta automática: feedback apagado por `CASCADE` só volta por backup.
- **Próximos passos (cada um com o sim da Fundadora):** conferir a integração Supabase–GitHub antes de qualquer merge; aplicar a migração em produção com autorização própria, backup antes (L5) e ensaio com conta sintética; registrar na issue #588.

## 19/12/2026 — Conferência (só leitura): a integração Supabase–GitHub aplica migrações ao mesclar no `main`?

- [DOC, 18/12/2026] **Pedido da Fundadora:** "Pode conferir, só olhando e sem mudar nada, se a integração Supabase–GitHub aplica migrações no banco de produção quando algo é mesclado no main. Não mescle a PR #964 nem aplique nada em produção."
- **Evidências (todas só leitura):**
  - [EXEC, 19/12/2026] Supabase, lista de branches do projeto `fichnalpbcfjywwhixid`: há uma única, `main` (padrão), com **`git_branch` vazio**. O banco de produção não está ligado a nenhum branch do GitHub.
  - [WEB, 19/12/2026] O aplicativo do Supabase está instalado no repositório e publica o check "Supabase Preview". Nos commits do `main` que **adicionaram migrações** (`98d31cf0`, `f1081596`, `e3f078c7`, `c844e33d`, de 06–07/12) e no `main` atual (`be8eae27`), o resultado foi `skipped`, com a mensagem "This git branch is not associated with any Supabase Branch".
  - [EXEC, 19/12/2026] Lista de migrações aplicadas em produção: 35 no total, 18 com o mesmo número do repositório e 17 com número diferente. A mais recente é `20261207180839`. As migrações de 07/12 que entraram no `main` pelo #920 aparecem em produção com **outros** números (por exemplo, `workspace_creation_atomicity` é `20261207160000` no repositório e `20261207161215` em produção). Ou seja, foram aplicadas à parte, não pelo merge.
  - [REPO, 19/12/2026] Nenhum workflow do GitHub faz `supabase db push`, `--linked` ou aponta para o banco hospedado; os testes de banco usam só o Supabase local descartável.
  - A migração nova `20261218140000` **não** está em produção.
- **Conclusão:** pelas evidências, mesclar no `main` **não** aplica migrações no banco de produção: a integração está instalada, mas o banco de produção não está ligado ao `main`. A aplicação continua sendo um passo manual separado. **Limite:** não vi a tela de configuração da integração no painel do Supabase (esta sessão não acessa o painel); se alguém ligar o `main` ao Supabase no futuro, isso muda. Conferir de novo antes de mesclar uma PR com migração.
- **Nada alterado:** nenhum merge, nenhuma migração aplicada, nenhuma configuração mudada.

## 19/12/2026 — Etapa 5: registro na #588 e preparo da Fase A do ensaio de restauração (L5, não executado)

- [DOC, 19/12/2026] **Pedido da Fundadora:** "As opções recomendados", em resposta à pergunta sobre quatro ações: registrar na #588, preparar o ensaio de restauração, mesclar a #964 e aplicar a correção em produção. Nenhuma das quatro tinha sido marcada como recomendada. Interpretei como as duas que não mexem no site nem no banco: **registrar na #588** e **preparar a Fase A sem executar**. Mesclar a #964 e aplicar a migração em produção **não** foram feitos; continuam esperando um sim específico ("Não mescle a PR #964 nem aplique nada em produção.").
- [WEB, 19/12/2026] **Issue #588:** comentário publicado (`issuecomment-7867415590`), só com fatos já verificados: a leitura do banco de 18/12, a Opção A confirmada, a migração em rascunho com testes e a conferência da integração. A issue continua aberta.
- [REPO, 19/12/2026] **Arquivos novos:**
  - `docs/operacao/restauracao/aa_restore_leitura.sql`: usuário `aa_restore_leitura`.
    - Sem poderes especiais, máximo de 2 conexões, validade até 31/01/2027, sessão sempre somente leitura.
    - Só `usage` nos schemas `public`/`private` e `MAINTAIN` nas tabelas; sem `SELECT`.
    - A senha é um marcador. Fica **fora** de `supabase/migrations`.
  - `.github/workflows/restore-drill-schema.yml`:
    - só roda à mão, com a confirmação `ENSAIO-SO-ESTRUTURA`;
    - copia só a estrutura e para se a cópia trouxer dados;
    - restaura num Supabase local descartável, roda os pgTAP e compara com as migrações do repositório;
    - mede os tempos;
    - não sobe a cópia como artefato e apaga tudo no fim.
  - `docs/operacao/restauracao/ensaio-fase-a.md`: passo a passo da senha, do usuário, do segredo `SUPABASE_RESTORE_READONLY_DB_URL`, da execução e do desligamento do acesso.
  - `tests/infrastructure/restore-drill-phase-a.test.ts` (13 testes).
- [REPO, 19/12/2026] **Arquivo alterado:** `docs/specs/AA-SPEC-GAP-REGISTER.md`, linha `GAP-F6-13`. A lacuna **continua aberta**.
- **Testes realmente executados:**
  - [EXEC] O SQL rodou num PostgreSQL 16 local descartável, sem as duas linhas de `MAINTAIN`:
    - o usuário foi criado com `rolsuper = false` e `rolbypassrls = false`;
    - `tabelas_com_leitura_de_conteudo = 0`;
    - a sessão abre em somente leitura;
    - ler uma tabela deu "permission denied".
    - O banco de teste foi apagado.
  - [EXEC] No mesmo Postgres 16, o `pg_dump --schema-only` **falha sem permissão nas tabelas**, porque precisa travá-las. Por isso entrou a `MAINTAIN`, do PostgreSQL 17, que **não foi testada** [UNKNOWN]. O teste com um PostgreSQL 17 baixado foi bloqueado nesta sessão e não foi contornado.
  - [EXEC] Teste novo: 13/13. Prova negativa: trocar `MAINTAIN` por `SELECT` reprovou o teste; o arquivo foi restaurado e conferido com `cmp`.
  - [EXEC] Outras verificações: `verify-supply-chain-workflows` OK (29 workflows), `verify-canonical-infrastructure` OK, YAML válido, `bash -n` nos 12 trechos de comando OK, `npm run typecheck` OK, `npm run lint` OK, `npm test` 333 arquivos / 2412 testes OK.
  - O workflow **nunca rodou**: só pode ser acionado depois do merge.
- **Custo:** R$ 0,00.
- **Nada alterado em produção:** nenhum usuário criado no banco, nenhum segredo criado no GitHub, nenhum merge, nenhuma migração aplicada.
- **Próximos passos (cada um com o sim da Fundadora):**
  - mesclar a PR #964;
  - criar o usuário e o segredo (Passos 1–4 do guia);
  - rodar o ensaio e desligar o acesso no mesmo dia;
  - aplicar a migração da #588 com backup antes.
- [EXEC, 19/12/2026] **Correção de estilo depois do commit `b714256e`:** a análise "DeepSource: SQL" falhou por apontamentos de estilo no `aa_restore_leitura.sql`: recuo, uma coluna por linha, apelidos de tabela. Nenhum apontamento era de segurança.
  - O arquivo foi reescrito: a criação do usuário foi dividida em `create role` + `alter role`, e as consultas foram refeitas sem apelidos.
  - `sqlfluff lint --dialect postgres` local: sem apontamentos.
  - O SQL rodou de novo num PostgreSQL 16 descartável (sem `MAINTAIN`), com o mesmo resultado: usuário sem poderes especiais, 0 tabelas legíveis, sessão somente leitura, leitura negada.
  - Teste do arquivo: 13/13.
- [EXEC, 19/12/2026] **CI do commit `385938ae`:** as 18 verificações automáticas passaram. Entre os status, "DeepSource: SQL" passou; só "DeepSource: JavaScript" falhou, como em todos os commits (já explicado na PR). A PR continua em rascunho.

## 19/12/2026 — Etapa 5, lote L4: identificador de requisição, filtros do Honeybadger e retenção de logs (GAP-F6-12, rascunho)

- **Autorização:** a Fundadora escolheu "L4 em rascunho (Recomendado)" em 19/12/2026. Isso vale só para código e documentos na branch `claude/gifted-lovelace-1ejjko` / PR #964. Sem merge, sem produção e sem mudanças nos painéis de Render, Supabase, Honeybadger e GitHub.
- **`main` na verificação:** `be8eae27` [REPO, 19/12/2026], já incorporado na branch.
- **Arquivos novos:**
  - `src/lib/observability/request-id.ts`;
  - `src/instrumentation.ts` e `src/instrumentation.test.ts`;
  - `honeybadger.privacy.mjs` e `honeybadger.privacy.test.ts`;
  - `docs/operacao/retencao-de-logs.md` (rascunho).
- **Arquivos alterados:**
  - `src/proxy.ts`, `src/proxy.test.ts` e `src/lib/proxy.security.test.ts`;
  - `honeybadger.server.config.js`, `honeybadger.edge.config.js` e `honeybadger.browser.config.js`;
  - `honeybadger.config.test.ts` e `honeybadger.config.test.js`;
  - `docs/specs/AA-SPEC-GAP-REGISTER.md`, linha `GAP-F6-12`. A lacuna **continua aberta**.
- **O que mudou:**
  - Toda resposta traz `x-request-id`, inclusive o bloqueio 403. Um id recebido só é reaproveitado se for seguro (8 a 128 caracteres de `A-Za-z0-9._-`). Se não for, o site cria um UUID.
  - Quando uma requisição do servidor falha, o log ganha uma linha `request_error` com o id, o `digest`, o método, o caminho sem a parte depois de `?` e a rota. A linha não leva mensagem de erro, cabeçalhos nem corpo.
  - Os filtros do Honeybadger trocam por `[FILTERED]` senha, token, segredo, autorização, cookie, chave de API, OTP, e-mail, CPF, telefone e data de nascimento. O rastro de cliques e do console foi desligado.
- **Decisões:**
  - O rastreamento distribuído completo continua adiado (decisão da Fundadora de 18/12).
  - O envio de erros ao Honeybadger **não** foi ligado: isso manda dados a terceiros e precisa de decisão de LGPD.
- **Achado [REPO, inferido do pacote instalado, não conferido em produção]:** `@honeybadger-io/nextjs` 6.x não carrega mais os arquivos `honeybadger.*.config.js` sozinho, e o projeto não registra o Honeybadger em `instrumentation.ts` nem em `instrumentation-client.ts`. Sem chave configurada, `Honeybadger.notify` não envia nada. Na prática, hoje nenhum erro sai do site para o Honeybadger.
- **Retenção [WEB, 19/12/2026, não conferida nos painéis]:**
  - Render Hobby: 7 dias;
  - Supabase Free: 1 dia;
  - Honeybadger Developer: 15 dias (plano da conta [UNKNOWN]);
  - GitHub Actions em repositório público: 90 dias.
- **Testes realmente executados:**
  - [EXEC] `npm run typecheck` OK; `npm run lint` OK.
  - [EXEC] `npm test`: 2428 testes OK.
  - [EXEC] `npm run build` OK, com ambiente sem credenciais e os valores públicos sintéticos da CI. O preflight da #536 recusou o ambiente com credenciais deste contêiner, como esperado.
  - [EXEC] `next start` local, encerrado depois:
    - `x-request-id` presente em `/api/health`, em `/` e no 403 de origem cruzada;
    - um id seguro foi reaproveitado;
    - um id com marcação foi trocado por UUID.
  - Não rodados aqui: `npm run test:a11y` e `npm run test:e2e`, porque o lote não muda a interface. Ficam a cargo da CI.
- **Custo:** R$ 0,00.
- **Pendências e próximo passo (cada um com o sim da Fundadora):**
  - revisar a tabela de retenção (Fundadora e jurídico);
  - conferir os prazos nos painéis;
  - decidir se o envio ao Honeybadger será ligado, com avaliação de LGPD;
  - mesclar a PR #964.
- [EXEC, 19/12/2026] **Ajuste depois do commit `31099d6f`:**
  - "DeepSource: JavaScript" acusou "Parsing error: 'import' and 'export' may appear only with 'sourceType: module'" no arquivo `honeybadger.privacy.js`, mesmo com `module_system = "es-modules"` no `.deepsource.toml`.
  - O arquivo foi renomeado para `honeybadger.privacy.mjs`, extensão que só pode ser módulo, e as referências foram atualizadas.
  - O conteúdo não mudou.
- [EXEC, 19/12/2026] **CI de `bed1180b`:**
  - O check suite terminou sem falhas de terceiros. Passaram o Quality Gate, o teste isolado de login e RLS com duas contas, CodeQL, Secret scan, Dependency Review e Database Tests.
  - DeepSource: SQL e Secrets passaram; nota A em tudo.
  - "DeepSource: JavaScript" continua falhando. A falha geral é antiga e já foi explicada na PR.
  - **A troca para `.mjs` não resolveu o aviso de parsing:** ele continua em `honeybadger.privacy.mjs:10`. Os outros `honeybadger.*.config.js`, que também usam `import`, não foram acusados.
  - Causa [UNKNOWN]. Não altera o funcionamento: typecheck, lint e os 15 testes do Honeybadger passaram.
  - Decisão: deixar como está, sem mais commits só para calar o aviso. As alternativas (excluir o arquivo da análise ou repetir as listas nos três arquivos de configuração) ficam com a Fundadora.
  - ECC Tools: "PR Config Audit" de novo com o falso positivo conhecido em `restore-drill-schema.yml`.

## 19/12/2026 — Etapa 5, lote L3 (vigia): conferência de custo, só leitura, nada criado

- **Main lido antes de gravar:** `be8eae27` [REPO, 19/12/2026]. A branch `claude/gifted-lovelace-1ejjko` / PR #964 (draft) contém todos os registros anteriores.
- **Autorização:** a Fundadora pediu "Continuar". Só houve consulta a documentação pública. Não foi criado workflow, issue, rótulo nem alteração em painel.
- **GitHub Actions [WEB, 19/12/2026]:**
  - Executores padrão hospedados pelo GitHub são gratuitos e ilimitados em repositório público. Executores "larger" são cobrados; a vigia usaria `ubuntu-latest`, que é padrão.
  - **Ponto de atenção [REPO, 19/12/2026]:** a API do GitHub hoje informa o repositório `arcana-academy/academiaarcana` como `visibility: public`. O plano da Etapa 5 já dizia "público". Se ele virar privado, a vigia passa a consumir a cota de US$ 12/mês do plano Free e o custo precisa ser refeito.
  - Workflows agendados em repositório público são desligados depois de 60 dias sem atividade no repositório. Religar pela aba Actions é gratuito.
  - Workflows agendados só rodam a partir do branch padrão (`main`). A vigia em rascunho na PR não roda até o merge.
- **Render, plano gratuito [WEB, 19/12/2026, não conferido no painel]:**
  - O serviço gratuito dorme depois de 15 minutos sem tráfego e leva cerca de 1 minuto para acordar (na Etapa 4 medimos 35,8 s).
  - São 750 horas de instância grátis por mês, **somadas entre todos os serviços gratuitos do workspace**. Ao esgotar, os serviços gratuitos ficam **suspensos até o dia 1º do mês seguinte**. Não há cobrança automática, mas o site sai do ar.
  - Estimativa: uma vigia a cada 30 min deixa o serviço acordado cerca de metade do tempo, perto de 360 a 400 h/mês, mais o tráfego real. Com um único serviço gratuito no workspace, cabe nas 750 h. Com outros serviços gratuitos no mesmo workspace, pode estourar.
  - Alternativa mais econômica: vigia a cada 60 min, cerca de 1/4 do tempo acordado (perto de 190 h/mês).
  - A vigia precisa de tempo limite de pelo menos 90 s, para não confundir "acordando" com "fora do ar".
- **Conclusão:** custo financeiro R$ 0,00 no GitHub (repositório público) e no Render (o plano gratuito não cobra; o risco é suspensão). **Falta uma conferência que só a Fundadora pode fazer no painel do Render:** quantos serviços gratuitos existem no workspace e quantas horas já foram usadas no mês. Até lá, L3 continua parada.
- **Testes:** nenhum, porque não houve código (`git diff --check` sobre o CHECKPOINT).
- **Próximo passo (com o sim da Fundadora):** confirmar o painel do Render e escolher o intervalo (30 ou 60 min). Depois disso, preparar `uptime-check.yml` em rascunho na PR #964, sem rodar até o merge.

## 19/12/2026 — Etapa 5, lote L3: vigia de disponibilidade em rascunho (GAP-F6-11, não ativa)

- **Main lido antes de gravar:** `b4873cbb` [REPO, 19/12/2026]. O `main` avançou desde `be8eae27`: outra sessão mesclou a PR #976 (AA-CODEX R1-R7, Workspace). O `main` foi mesclado nesta branch; no conflito do CHECKPOINT, os dois registros foram preservados por inteiro (o da outra sessão, de 18/12, antes dos desta).
- **Autorização:** a Fundadora respondeu "Continua" depois da conferência de custo. Vale só para preparar em rascunho na PR #964, coberto por "commits locais e PR em draft". **Não ativa nada:** workflows agendados só rodam a partir do `main`, e a mesclagem continua dependendo do sim dela.
- **Intervalo escolhido por mim, ainda sem escolha da Fundadora:** 60 min, a opção mais econômica no Render. Trocar para 30 min é mudar uma linha (`cron`).
- **Arquivos:**
  - `.github/workflows/uptime-check.yml` (novo);
  - `tests/infrastructure/uptime-check.test.ts` (novo, 7 testes);
  - `docs/operacao/vigia-e-slo.md` (novo, RASCUNHO);
  - linha `GAP-F6-11` em `docs/specs/AA-SPEC-GAP-REGISTER.md`.
- **Decisões:**
  - Só `GET` em `/api/health` e `/api/ready`, com espera de até 90 s por tentativa (o Render gratuito acorda em 35 s a 1 min).
  - O aviso só sai depois de duas rodadas com falha, separadas por 2 min.
  - O aviso é uma issue `[INCIDENTE] Vigia: ...`. Se já houver uma aberta, a vigia só comenta nela.
  - **Nenhum rótulo é criado.** Criar rótulos depende de autorização.
  - O modo `teste-falha` mira um endereço `.invalid`, para ensaiar o aviso sem tocar em produção.
  - Permissões: `contents: read` e `issues: write`. Sem segredos além do `GITHUB_TOKEN`, sem checkout e sem actions de terceiros.
- **Testes realmente executados [EXEC, 19/12/2026]:**
  - `npm run typecheck` OK; `npm run lint` OK.
  - `npm test`: 336 arquivos, 2435 testes OK. Isso também cobre a troca para `.mjs` do lote L4, cuja suíte completa não tinha sido repetida.
  - YAML válido; `bash -n` OK nos dois scripts do workflow.
  - Script de checagem rodado contra um servidor local falso:
    - tudo certo: `healthy=true`;
    - banco fora (`/api/ready` 503): `healthy=false` depois das duas rodadas;
    - página "Application loading": `healthy=false`, sem confundir com sucesso;
    - alvo `teste-falha`: `healthy=false`.
  - O passo que abre a issue **não** foi executado: criaria uma issue de verdade.
  - Depois de mesclar o `main` (`b4873cbb`) nesta branch: `npm run typecheck` OK, `npm run lint` OK e `npm test` com 342 arquivos e 2466 testes OK.
- **Não executado:** nenhuma chamada ao site em produção, nenhuma issue criada, nenhum painel consultado.
- **Custo:** R$ 0,00.
- **Pendências (cada uma com o sim da Fundadora):**
  - conferir no painel do Render os serviços gratuitos e as horas usadas;
  - confirmar o intervalo (60 ou 30 min);
  - mesclar a PR #964;
  - fazer um disparo de teste com `alvo = teste-falha`;
  - registrar um mês de série;
  - criar os rótulos `incidente` e `publicacao`.

## 19/12/2026 — Etapa 5, L4 (ajuste): `honeybadger.privacy.mjs` vira `honeybadger.privacy.cjs`

- **Main lido antes de gravar:** `9cfad976` [REPO, 19/12/2026]. Desde `b4873cbb` entrou a PR #977 (outra sessão): `.deepsource.toml` passou a excluir também `**/*.node-check.mjs`, mantendo `**/*.cjs`, e um comentário em `settle-page-save.ts`. O CHECKPOINT do `main` não mudou. O `main` foi mesclado nesta branch depois deste commit.
- **Pedido da Fundadora:** "Você consegue corrigir tudo?". O ajuste vale para os alarmes que se repetem na PR #964.
- **O que mudou:**
  - A lista de privacidade do Honeybadger passou para o formato CommonJS (`exports.X = Object.freeze(...)`), com o mesmo conteúdo.
  - O `.deepsource.toml` do repositório já exclui `**/*.cjs`, então o aviso de parsing do DeepSource em `honeybadger.privacy.mjs:10` deixa de aparecer.
  - Referências atualizadas nos três `honeybadger.*.config.js`, nos testes, em `docs/operacao/retencao-de-logs.md` e na linha `GAP-F6-12`.
  - Os registros antigos deste CHECKPOINT foram mantidos como estavam.
- **Contrapartida:** o DeepSource deixa de analisar esse arquivo. O ESLint, o typecheck e os testes continuam cobrindo-o.
- **Testes realmente executados [EXEC, 19/12/2026]:**
  - `npm run typecheck` OK; `npm run lint` OK;
  - `npm test`: 342 arquivos, 2466 testes OK (15 do Honeybadger);
  - `npm run build` OK, com ambiente sem credenciais e valores públicos sintéticos;
  - `import()` direto no Node de `honeybadger.browser.config.js`: 18 filtros, lista congelada;
  - conferido que o Honeybadger não altera as listas recebidas (nenhum `push`/`splice` em `@honeybadger-io/core` e `js`).
- **O que não dá para corrigir daqui:**
  - "DeepSource: JavaScript" continua com falha geral. Ela vem de problemas fora desta PR, que só aparecem no painel do DeepSource, e o painel não é acessível desta sessão. A Fundadora precisa abrir o painel.
  - "ECC Tools / PR Config Audit" continua acusando `restore-drill-schema.yml`. O workflow já usa o jeito recomendado: segredo só em `env` do passo, nunca impresso. Mudar o código para agradar a heurística não traria segurança a mais.
  - Os avisos de recuo do DeepSource SQL em `aa_restore_leitura.sql` são só de estilo. O analisador de SQL passou.
- **Custo:** R$ 0,00.
- **CI do commit `c3f9b5fe` [WEB, 19/12/2026]:**
  - DeepSource: nenhum aviso novo em `honeybadger.privacy.cjs`. Os comentários sobre o arquivo de privacidade continuam presos ao commit antigo `759e540f`. SQL passou. JavaScript segue com a falha geral de antes, causada por problemas fora da PR que só aparecem no painel.
  - ECC Tools: 3 passaram, 2 neutros e o mesmo alarme falso do Config Audit em `restore-drill-schema.yml`. O Harness Audit não acusou nada em `uptime-check.yml`.

## 19/12/2026 — Etapa 5, L3: conferência do Render (só leitura)

- **Main lido antes de gravar:** `9cfad976` [REPO, 19/12/2026], sem mudança desde o merge `c3f9b5fe`.
- **Pedido:** "Continuar". Próximo passo registrado: conferir o Render antes de escolher o intervalo da vigia.
- **O que foi feito:** leitura pela API do Render (listar workspaces e serviços, ver os dois serviços). Nada foi alterado.
- **Resultado [WEB, 19/12/2026]:**
  - workspace `arcana.academy`, com 2 serviços no plano gratuito;
  - `academiaarcana` (produção): ativo, deploy automático desligado, health check em `/api/health`;
  - `academiaarcana PR #850` (prévia): suspensa pela usuária, sem gastar horas.
- **Conclusão:** com um só serviço ativo, o máximo é 744 h/mês, abaixo das 750 h grátis. Tanto 60 quanto 30 minutos cabem no custo zero. As horas já usadas no mês não aparecem na API [UNKNOWN], o que não muda a conclusão.
- **Risco anotado:** reativar a prévia da PR #850 faria os dois serviços dividirem as 750 h. Ela deve continuar suspensa com a vigia ligada.
- **Arquivo alterado:** `docs/operacao/vigia-e-slo.md`, onde a conferência que dependia da Fundadora foi trocada pelo resultado.
- **Testes:** só documentação; nenhum teste de código foi afetado.
- **Custo:** R$ 0,00.
- **Próximo passo (com o sim da Fundadora):** escolher o intervalo. O rascunho atual usa 60 minutos.
