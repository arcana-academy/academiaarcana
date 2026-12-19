# Etapa 5 — Plano para as lacunas de operação, segurança e privacidade

**Data:** 18/12/2026 · **Estado:** PLANO (nada foi executado) · **Projeto:** `DRAFT/NO-GO` · **QA oficial:** `NOT_RUN`
**Base:** branch `claude/gifted-lovelace-1ejjko`, com o `main` `c1c85140` incorporado.
**Autorização da Fundadora (18/12/2026):** "Pode seguir para a Etapa 5, só planejando, sem mudar nada no site. Logo e favicon continuam sem decisão por enquanto."

## 1. O que este documento é, e o que não é

- É um **plano**. Para cada lacuna, ele diz como está hoje, o que falta para fechar, quanto custa, quem precisa decidir e em que ordem trabalhar.
- **Não** muda o site, o banco, o Render, o Supabase nem as configurações do GitHub. Também não fecha nenhuma lacuna. Pela regra do registro (`AA-SPEC-GAP-REGISTER.md`), uma lacuna só fecha com implementação, teste e evidência de execução.
- Os documentos que já existem (runbooks F6.13, F6.18 e F6.19 em `docs/superpowers/reports/` e os dossiês da #536 em `docs/deployment/`) continuam valendo. Este plano não os repete: ele aponta **o que falta executar** em cada um.
- Marcação das fontes: [REPO] = arquivo do repositório; [WEB] = GitHub ou Render, lidos em 18/12/2026; [DOC] = registro de decisão; [UNKNOWN] = não verificado, precisa ser conferido antes do lote.

## 2. Resumo em uma tabela

| Lacuna | Como está hoje | O que falta para fechar | Custo | Quem decide | Lote sugerido |
|---|---|---|---|---|---|
| `GAP-SEC-536` | Issue #536 **fechada** em 13/12 por decisão da Fundadora. A montagem no Render roda com ambiente limpo. A linha do registro continua dizendo "aberta" | Atualizar a linha do registro com a evidência, ou mantê-la aberta pelo caminho mais rigoroso (#594) | R$ 0 | Fundadora | **L1** (só documento) |
| `GAP-F6-18` | Runbook de incidentes existe (624 linhas). Não há canal, responsável, prazo de resposta nem modelo de postmortem em uso | Definir canal, responsável e prazos; criar o formulário de incidente; fazer **um ensaio** com incidente fictício | R$ 0 | Fundadora | **L2** |
| `GAP-F6-19` | Cada publicação já fica registrada no `CHECKPOINT.md` com a autorização. Não há registro padronizado por publicação | Formulário de registro de publicação (SHA, deploy do Render, autorização literal, teste de produção, rollback); usar em uma publicação real | R$ 0 | Fundadora | **L2** |
| `GAP-F6-11` | Existem `/api/health`, `/api/ready` e o *Production Smoke*, mas o smoke só roda por gatilho manual ou depois de CI. Nada vigia o site sozinho | Verificação agendada de saúde, aviso automático quando falha e meta de disponibilidade escrita (SLO) | R$ 0 (a confirmar, ver §4.3) | Fundadora | **L3** |
| `GAP-F6-12` | Não há identificador de requisição nos logs. A retenção de logs do Render, do Supabase e do Honeybadger não está declarada. O Honeybadger não tem filtros (achado da Etapa 4) | Identificador por requisição; filtros de dados pessoais no Honeybadger; tabela de retenção declarada. Rastreamento distribuído completo fica fora (ver §4.4) | R$ 0 no mínimo proposto | Fundadora (e jurídico para a retenção) | **L4** |
| `GAP-F6-13` | Runbook de backup e restauração existe (plano Free, sem PITR). **Nenhuma restauração foi testada** | Ensaio de restauração em banco descartável: primeiro só a estrutura, depois com dados, se autorizado. Medir RPO e RTO | R$ 0 | Fundadora (e LGPD, se usar dados reais) | **L5** |
| `GAP-PRIV-588` | A Fundadora já escolheu, como preferência de produto, apagar o feedback junto com a conta (Opção A, 21/10). Falta a revisão de privacidade/jurídica. A chave do banco em produção estava contraditória em 09/10 | Ratificação formal; nova leitura (só leitura) do banco; migração revisada; teste; aplicação autorizada | R$ 0 | Fundadora + revisão de privacidade/jurídica | **L6** |
| `GAP-SEC-APPS` | Parte que cabe ao repositório já feita (CODEOWNERS; autofix só em PR). Permissões dos aplicativos instalados no GitHub não revisadas | Revisão das configurações do GitHub pela Fundadora (só ela tem acesso administrativo), com a lista de conferência da §4.7 | R$ 0 | Fundadora | **L7** (ação dela) |

## 3. Ordem sugerida e por quê

1. **L1:** é só documento, e hoje o registro contradiz o estado real da #536.
2. **L2:** organiza processo (incidente e publicação) sem tocar em código de produto. Os lotes seguintes passam a ter onde registrar falhas e publicações.
3. **L3:** com o canal de incidente definido, o alerta automático tem para onde avisar.
4. **L4:** depende do que a L3 decidir sobre avisos e de uma decisão sobre retenção.
5. **L5:** o ensaio de restauração é o lote mais delicado (pode envolver dados pessoais). Fica depois que o processo de incidente existe.
6. **L6:** depende de uma revisão externa (privacidade/jurídico) e de migração de banco, que exige autorização própria.
7. **L7:** é feita pela Fundadora nas configurações do GitHub. Pode correr em paralelo a qualquer lote.

Cada lote segue o formato de sempre: preimagem, diff, testes, critérios de aceite, rollback, custo e registro no `CHECKPOINT.md`.

## 4. Plano por lacuna

### 4.1 `GAP-SEC-536` — segredos de execução e a montagem no Render

**Como está hoje**
- [WEB, GitHub] Issue #536 fechada em 13/12/2026 16:33 UTC, com comentário de encerramento `AA-536-CLOSURE-20261213`.
- [REPO] `render.yaml` usa `buildCommand: /bin/sh scripts/security/render-build-536.sh`, que inicia a montagem com o ambiente limpo. O `CHECKPOINT.md` de 13/12 registra o deploy `dep-dcevucvf3r2c73f8eehg` com `P0 #536 build credential preflight: PASS (no credential-bearing variables)`.
- [REPO] Os segredos de **execução** (OpenAI, Parallel, Exa etc.) continuam nas variáveis de ambiente do Render. Isso é o que a linha do registro descreve. O risco que a #536 tratava era a montagem (`next build`) enxergar esses segredos, e isso foi barrado pelo ambiente limpo.
- [REPO] Continuam abertos: a #594 (imagem pré-montada e custódia OCI, possível custo), a #595 (governança) e as duas variáveis mascaradas da montagem antiga, ainda sem identificação.

**O que falta**
- A Fundadora escolhe entre:
  - **A — marcar a linha como `RESOLVIDA em #943/#941`** (montagem isolada, prova no deploy e *Production Smoke* aprovado), com nota de que o caminho mais rigoroso segue na #594;
  - **B — manter aberta**, reescrevendo o texto para "montagem isolada por ambiente limpo; falta a imagem pré-montada (#594)".

**Lote L1 (só documento):** editar a linha do registro conforme a escolha e registrar no `CHECKPOINT.md`. **Teste:** nenhum de código; `git diff --check`. **Rollback:** reverter o commit.

### 4.2 `GAP-F6-18` (incidentes) e `GAP-F6-19` (registro de mudanças)

**Como está hoje**
- [REPO] `docs/superpowers/reports/f6-18-operations-incidents-response.md` define níveis de gravidade (SEV-1 a SEV-3), papéis, contenção, rollback e comunicação. Ninguém foi designado, nenhum canal foi escolhido e nunca houve ensaio.
- [REPO] `docs/superpowers/reports/f6-19-change-configuration-operational.md` define gates e cadência. Na prática, cada publicação foi registrada à mão no `CHECKPOINT.md` (exemplos: 13/12, 14/12, 17/12 e 18/12), com a autorização literal e o número do deploy.
- [REPO] O repositório não tem modelos de issue (`.github/ISSUE_TEMPLATE/` não existe).

**Proposta (R$ 0, tudo dentro do GitHub)**
1. **Canal de incidente:** uma issue com o rótulo `incidente`, aberta por um formulário (`.github/ISSUE_TEMPLATE/incidente.yml`). O GitHub já manda e-mail para quem acompanha o repositório, sem serviço extra. Campos do formulário: o que aconteceu, quando, gravidade (SEV-1/2/3), quem foi afetado, se há dados pessoais envolvidos (gatilho para avaliar a comunicação à ANPD), o que foi feito e o link do postmortem.
2. **Responsável e prazos (a decidir):** com uma única pessoa, a proposta é "Fundadora como responsável", com prazos de primeira resposta realistas (exemplo: SEV-1 no mesmo dia; SEV-2 em 2 dias úteis; SEV-3 na semana) e sem promessa de plantão 24 h.
3. **Postmortem:** modelo curto em `docs/operacao/` (linha do tempo, causa, o que funcionou, o que mudar, ações com responsável). Obrigatório para SEV-1 e SEV-2.
4. **Registro de publicação:** formulário `.github/ISSUE_TEMPLATE/publicacao.yml` com SHA, deploy do Render, autorização literal da Fundadora, *Production Smoke* (link), resultado e plano de rollback. Uma issue por publicação, fechada quando o smoke passa. O `CHECKPOINT.md` continua sendo o diário; a issue vira a prova consultável.

**Critério para fechar**
- `GAP-F6-18`: formulário no `main`, responsável e prazos aprovados por escrito e **um ensaio** com incidente fictício (SEV-3, marcado como ensaio), aberto e fechado com postmortem.
- `GAP-F6-19`: formulário no `main` e **uma publicação real** registrada por ele de ponta a ponta. A publicação precisa de autorização própria.

**Lote L2:** dois formulários, o modelo de postmortem e um teste que valida o YAML dos formulários. Arquivos novos em `.github/` passam pelo CODEOWNERS (revisão de `@arcana-academy`). **Rollback:** reverter o commit.

### 4.3 `GAP-F6-11` — métricas, meta de disponibilidade (SLO) e alertas

**Como está hoje**
- [REPO] `/api/health` responde `ok` com a revisão; `/api/ready` confere o Supabase; `render.yaml` usa `healthCheckPath: /api/health`, que o Render usa para decidir se o serviço subiu.
- [REPO] `.github/workflows/production-smoke.yml` roda só por gatilho manual (`workflow_dispatch`) ou depois do Quality Gate/Image Release no `main`. **Não existe execução agendada.** Se o site cair num domingo sem publicação, ninguém fica sabendo.
- [WEB] O repositório é **público**.

**Proposta**
1. **Vigia agendada:** novo workflow `uptime-check.yml`, em agenda (exemplo: a cada 30 min), que faz só `GET` em `/api/health` e `/api/ready` com tempo limite. Se falhar duas vezes seguidas, abre ou atualiza uma issue `incidente` (canal da L2). Permissões mínimas (`issues: write`, `contents: read`), sem segredos.
2. **Meta escrita (SLO), proposta para a Fundadora aprovar:** disponibilidade mensal medida pela vigia ≥ 99% (cerca de 7 h fora do ar por mês), já descontando que o plano gratuito do Render adormece o serviço.
3. **Métrica mínima:** cada rodada grava o tempo de resposta no resumo do workflow. Isso dá uma série consultável sem serviço pago. Painéis e métricas HTTP detalhadas ficam fora (ver riscos).

**Pontos a verificar antes do lote [UNKNOWN]**
- Se a vigia conta minutos pagos no GitHub Actions. Para repositório público costuma ser gratuito, mas é preciso confirmar na página de preços antes de ligar. Sem confirmação, o lote fica `BLOCKED-COST`.
- O efeito no plano gratuito do Render: uma requisição a cada 30 min pode acordar o serviço (primeiro acesso medido em 35,8 s na Etapa 4) e consumir horas de instância. É preciso conferir o limite mensal de horas do plano gratuito.
- Workflows agendados em repositório público param sozinhos depois de 60 dias sem atividade no repositório (comportamento documentado do GitHub; reconferir).

**Critério para fechar:** vigia no `main`, rodando; **um disparo de teste** do aviso, simulando falha contra uma URL de teste e nunca derrubando produção; SLO aprovado por escrito; um mês de série registrado.

### 4.4 `GAP-F6-12` — rastreamento e retenção de logs

**Como está hoje**
- [REPO] O código não tem identificador de requisição (`x-request-id`).
- [REPO] `honeybadger.*.config.js` não tem `filterKeys` (achado 3 da Etapa 4, `AA-E4-04`).
- [UNKNOWN] A retenção de logs do Render (plano gratuito), do Supabase (Free) e do Honeybadger (plano atual) não foi conferida.

**Proposta (mínimo R$ 0)**
1. **Identificador de requisição:** o `src/proxy.ts` gera ou reaproveita um `x-request-id`, devolve no cabeçalho da resposta e o anexa aos erros enviados ao Honeybadger. Assim um erro relatado por alguém pode ser achado nos logs.
2. **Filtros no Honeybadger:** `filterKeys` para senha, token, e-mail, `authorization`, `cookie`; desligar o rastro de navegação que capture texto digitado. Precisa da decisão de LGPD já listada na Etapa 4.
3. **Tabela de retenção declarada:** um documento com quanto tempo cada lugar guarda log (Render, Supabase, Honeybadger, GitHub Actions), com a fonte de cada número. Revisão do jurídico junto com a política de privacidade.
4. **Rastreamento distribuído completo** (OpenTelemetry com um coletor externo): **não recomendado agora.** O sistema é um único serviço Next.js mais o Supabase, e coletores costumam exigir plano pago. Proposta: registrar no registro de lacunas que essa parte fica `BLOCKED-COST`/adiada, e fechar só a parte de retenção e identificador.

**Critério para fechar (parte proposta):** identificador presente em toda resposta (teste automatizado); filtros testados com um erro sintético; tabela de retenção publicada com fontes; decisão escrita sobre o rastreamento completo.

### 4.5 `GAP-F6-13` — backups sem prova de restauração

**Como está hoje**
- [REPO] `docs/superpowers/reports/f6-13-backup-recovery-runbook.md`: Supabase no **plano Free**, sem backup diário contratado e sem PITR; recomenda exportação lógica (`supabase db dump`) e restauração em instância descartável. Seção 11: restauração **nunca executada**.
- [REPO] A CI já sobe um Supabase local descartável no workflow *Database Tests*.

**Proposta em duas fases**
1. **Fase A — só estrutura, sem dados pessoais:**
   - exportar só a estrutura (`--schema-only`) do banco de produção;
   - restaurar no Supabase local descartável;
   - rodar os testes de banco (`supabase/tests/database`) contra ele;
   - comparar tabelas, políticas RLS e funções com o repositório;
   - medir o tempo total (RTO estrutural).

   Precisa de uma credencial de leitura do banco, que a Fundadora fornece por um meio seguro e nunca no chat. Não envolve dado pessoal.
2. **Fase B — com dados (opcional, decisão LGPD):**
   - exportação completa;
   - restauração no mesmo ambiente descartável;
   - destruição comprovada da cópia ao final;
   - registro sem dados pessoais (só contagens e somas de verificação).

   Só com decisão escrita da Fundadora sobre onde a cópia pode existir e por quanto tempo.
3. **RPO e RTO:** a Fundadora aprova metas (exemplo: RPO 7 dias com exportação semanal; RTO 1 dia útil). O ensaio mede se a meta é atingível.

**Critério para fechar:** Fase A executada com log; RTO medido; metas aprovadas. Exportação periódica definida (manual ou agendada) e com destino seguro aprovado. A Fase B fica a critério da Fundadora; sem ela, o registro diz "restauração comprovada só para estrutura".

### 4.6 `GAP-PRIV-588` — feedback na exclusão de conta

**Como está hoje**
- [REPO] A migração `20260929202000_feedback_hub.sql` diz `ON DELETE CASCADE` (apagar o feedback junto com a conta).
- [REPO, 09/10/2026] O banco em produção tinha `ON DELETE SET NULL` com `user_id NOT NULL`. Essa combinação pode **impedir a exclusão** de uma conta que tenha feedback. **Estado atual:** [UNKNOWN] desde 09/10.
- [REPO] O teste `supabase/tests/database/feedback_fk_cascade_p0.test.sql` já existe. O SQL de correção está desenhado, sem execução, em `docs/deployment/feedback-fk-remediation-536.md`.
- [DOC, 21–22/10/2026, #588] A Fundadora registrou como preferência de produto: apagar o feedback junto com a conta (Opção A), com exclusão definitiva só após reconfirmação de identidade e sem período de espera. O registro diz que isso **não** substitui a revisão de privacidade/jurídica.
- [WEB] A #530 (histórico educacional ao apagar hierarquia) também está aberta. As escolhas registradas foram: Pergunta 1 = Opção B; Pergunta 2 = Opção A.

**Proposta**
1. **Ratificação:** a Fundadora indica quem faz a revisão de privacidade/jurídica (pode ser ela mesma, registrando o papel) e assina a escolha A no formulário da #588.
2. **Leitura atual (só leitura):** uma consulta ao catálogo do banco para confirmar o estado da chave hoje. Precisa de autorização para acesso de leitura ao Supabase.
3. **Migração revisada:** se ainda estiver contraditória, um PR em rascunho com a migração da Opção A mais o teste pgTAP existente, rodando na CI (banco local).
4. **Aplicação em produção:** migração de banco, com autorização própria, backup antes (depende da L5 Fase A) e ensaio de exclusão com **conta de teste sintética**.

**Critério para fechar:** ratificação registrada; migração aplicada; ensaio com conta sintética mostrando conta e feedback apagados; testes de banco aprovados.

### 4.7 `GAP-SEC-APPS` — permissões dos aplicativos do GitHub

**Como está hoje**
- [REPO] O que cabe ao repositório já está feito: `.github/CODEOWNERS` cobre `.github/`, `render.yaml`, manifestos de pacote e scripts de cadeia de suprimentos; `autofix.yml` roda só em PR.
- [WEB, #534/#537] Continuam abertos: a revisão dos aplicativos instalados (DeepSource, CodeFactor, Sourcery, Supabase, autofix.ci e outros), a redução de permissões de escrita e a confirmação de que nenhum aplicativo pode furar a proteção do `main`. Esta sessão **não consegue ler** essas configurações: a API de proteção de branch e de ambientes respondeu 403.
- [REPO, Etapa 4] O DeepSource JavaScript falha em todos os commits sem apontar nada nas mudanças. Isso entra na avaliação de mantê-lo instalado.

**Lista de conferência para a Fundadora (nas configurações do GitHub; nada é feito por esta sessão)**
1. Configurações da organização → *GitHub Apps* instalados: listar cada aplicativo, os repositórios a que tem acesso e as permissões.
2. Remover os que não usa (candidatos a avaliar: Sourcery, pre-commit.ci, DeepSource se o falso positivo continuar).
3. Nos que ficam, reduzir `contents`, `workflows`, `actions` e `administration` para leitura quando o produto permitir.
4. Proteção do `main`: confirmar "exigir PR", "exigir revisão de code owner" e que **nenhum aplicativo** está na lista de quem pode furar a proteção.
5. Registrar a matriz final (aplicativo → permissões → motivo) num comentário da #537. Esta sessão pode redigir a matriz a partir do que a Fundadora informar.

**Critério para fechar:** matriz registrada, aplicativos desnecessários removidos e proteção confirmada por captura de tela ou texto da Fundadora.

## 5. Decisões que só a Fundadora pode tomar

1. **#536 no registro:** marcar `RESOLVIDA` (A) ou manter aberta com o texto novo (B)?
2. **Incidentes:** você como responsável, com os prazos da §4.2 (mesmo dia, 2 dias úteis, semana)? Ou outros prazos?
3. **Meta de disponibilidade:** 99% ao mês serve? E a vigia a cada 30 min, sabendo que pode acordar o serviço gratuito do Render?
4. **Rastreamento completo:** pode ficar adiado (`BLOCKED-COST`) e a lacuna fechar só pela parte de identificador e retenção?
5. **Restauração:** autoriza a Fase A (só estrutura)? Por qual meio seguro a credencial de leitura chegaria? A Fase B (com dados) fica para depois?
6. **RPO e RTO:** aceita como ponto de partida 7 dias e 1 dia útil?
7. **#588:** quem faz a revisão de privacidade/jurídica? Autoriza a leitura (só leitura) do estado atual da chave no banco?
8. **Aplicativos do GitHub:** quando puder fazer a revisão da §4.7?

Pendências anteriores que continuam valendo: logo e favicon (sem decisão), licença das imagens, link do Figma, ~14 MB de imagens no repositório, custo do teste real do Mestre Arcano (GAP-F4-13) e as decisões de LGPD da Etapa 4.

## 6. O que não foi feito nesta etapa

- Nenhuma mudança no site, banco, Render, Supabase ou configuração do GitHub.
- Nenhum workflow, formulário ou migração criado. Tudo acima é proposta.
- Nenhuma linha do registro de lacunas alterada.
- Custo incremental: **R$ 0,00**.
