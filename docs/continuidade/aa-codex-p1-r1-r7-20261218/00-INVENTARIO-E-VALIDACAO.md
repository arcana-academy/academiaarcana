# AA-CODEX-MISSAO-001 — Inventário documental R1–R7 (18/12/2026)

**Caráter:** custódia histórica, não homologação técnica.
**Autoridade:** Fundadora da Academia Arcana.
**Repositório:** `arcana-academy/academiaarcana`.
**Branch exclusiva:** `integration/aa-codex-p1-r1-r7-20261218`.
**Base imutável:** `be8eae27156536898be6a60376747f39627c1a5b`.
**Commit de código R1–R7:** `519304ea6fe7f7695734c9cf137a5d9ca473093a`.

## Conteúdo efetivamente preservado

- `patches/`: 7 patches históricos originais, já reconciliados e aplicados ao commit de código R1–R7. **Não reaplicar** ao mesmo commit.
- `relatorios/`: 7 documentos históricos, incluindo o parecer inicial, resultados e limitações dos lotes.
- `missao/`: missão AA-CODEX-MISSAO-001 V1.0 originalmente fornecida.
- `README-INTEGRACAO-CONTROLADA.md`: procedimento e limites de integração.
- Este inventário, incluindo os hashes SHA-256 de seis ZIPs anteriores e das fontes textuais.

Os relatórios anteriores documentam execuções isoladas e devem ser lidos como evidências históricas, não como declaração de testes oficiais completos.

## ZIPs da conversa — arquivos redundantes

As versões ZIP **não foram commitadas como binários duplicados** no repositório de código. Seus patches-fontes e relatórios relevantes encontram-se preservados em formato textual nesta pasta; os testes candidatos já constam do commit de código. Os ZIPs permanecem identificados por nome e SHA-256:

| ZIP original | SHA-256 |
|---|---|
| AA-CODEX-Workspace-artefatos-20261218.zip | `54f7e45137a7f705134bc51ea652b66e94257c8f9d782129063728f344ccec3e` |
| AA-CODEX-P1-continuacao-20261218.zip | `89b47d075716a36366f499687dee81c20e5d17a59b299fc9ea9fda055444ef93` |
| AA-CODEX-P1-CAS-INCERTO-20261218.zip | `d781d129902b743d1528eaa19270ae6cb760590f8132272b4ca34c3069b60b55` |
| AA-CODEX-P1-WORKSPACE-CONTINUIDADE-R5-20261218.zip | `2dd8403634b05c2791da363c91e26beb188287121d774fff17f3d1dc999b3e9c` |
| AA-CODEX-P1-WORKSPACE-CONTINUIDADE-R6-20261218.zip | `0c34dcaf656a3e4940d66427a0782fed15f326a69ea818ee653f361bd5f11c51` |
| AA-CODEX-P1-WORKSPACE-CONTINUIDADE-R7-20261218.zip | `0fc3b9af5bb8a0961af30074ba85d3394255ef2622fb9e4209fa74811a42d473` |

**Limite:** preservar hashes e conteúdos principais em texto não equivale a armazenar as cópias binárias integrais dos ZIPs.

## Verificação isolada repetida após a integração do código

| Suite Node | Resultado | Objeto testado |
|---|---:|---|
| Conflitos de rascunho R5 | 2/2 PASS | Fonte TS candidata R5 |
| Respostas antigas R5 | 7/7 PASS | Fonte TS candidata R5 |
| Resposta CAS R6 | 10/10 PASS | Fonte TS candidata R6 |
| Rotina de resultado incerto R7 | 12/12 PASS | Fonte TS candidata R7 |
| Correlação R7 | 6/6 PASS | Fonte auxiliar reconstruída, Git blob `5a1dc15cb3b3ab7ea6f068b0dd3fb86637a8610f`, conferido contra branch |
| **Total isolado** | **37/37 PASS** | Não é o checkout integral |

TypeScript isolado: PASS com `tsc --noEmit` no módulo R7 e contratos auxiliares sintéticos.
Uma tentativa inicial da quinta suite apontou para a **pré-imagem R6** e apresentou 5/6 PASS; a execução corrigida apontou para a **versão R7 com Git blob verificado** e apresentou 6/6 PASS. Esse desvio de seleção da fonte foi identificado e resolvido, sem modificar o código do repositório.

## O que falta — exigências de aceitação

1. **Reconciliação dos três worktrees originais**: offline nas inspeções anteriores. Inspecionar HEAD/status/arquivos locais e CV-01–CV-06 antes de qualquer integração neles.
2. **QA oficial**: `npm run typecheck`, `npm test` (Vitest), lint, build e E2E no checkout integrado, somente em ambiente autorizado e condições de custo/segurança verificadas. **NOT_RUN**. Não houve instalação de dependências.
3. **Integração de banco/RLS e autenticação**: testes seguros e sem credenciais reais, com autorização aplicável. **NOT_RUN**.
4. **Revisão de regressões** de PageEditor, WorkspaceShell, ProtectedSignOutForm e operações CAS; validar fluxos de erro incerto no navegador e em múltiplas abas. **NOT_RUN**.
5. **Governança**: preservar `#536 P0 OPEN` institucional, `#594/#595 OPEN/STOP`, `ACH-013 OPEN/HOLD`, `AA-011 HOLD`, `TAR-17 BLOCKED`, `EMG-04 HOLD`, `EMG-05 UNVERIFIED`, REM-08.7 aberta e os demais STOP/HOLD/NOT_RUN/NO-GO.
6. **Sem PR, merge, alterações na main, deploy ou migração**. Qualquer promoção requer deliberação nova.

**Situação final:** branch com código candidato e custódia documental. `PARTIAL · DRAFT/NO-GO`. Custo incremental pago: R$ 0,00.
