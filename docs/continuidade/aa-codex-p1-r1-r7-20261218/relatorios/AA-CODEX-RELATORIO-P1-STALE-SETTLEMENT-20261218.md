# AA-CODEX-MISSAO-001 — Continuidade P1 · Resposta tardia de salvamento (V0.1)

**Data:** 18/12/2026  
**Resultado:** `PARTIAL` · patch local `READY_FOR_REVIEW` · projeto `DRAFT/NO-GO`  
**Repositório oficial:** `arcana-academy/academiaarcana`  
**Main confirmado nesta rodada:** `be8eae27156536898be6a60376747f39627c1a5b` (protegido)  
**Custo incremental pago:** R$ 0,00.  
**Escopo:** somente cópia isolada; sem instalações, credenciais, chamadas a serviços de produção ou alterações remotas.

## 1. Continuidade sem repetição desnecessária

- [REPO] O GitHub remoto confirmou o mesmo `main` registrado anteriormente; blob oficial de `src/components/workspace/workspace-draft-store.ts`: `cfc08f2cf0ca6c4bb955748a2f0936b233f88b62`.
- [EXEC] `codespaces-43e5eb` e `DESKTOP-71IV4IB` seguem **offline**. Não foram inspecionados os três worktrees originais; nenhuma alteração original foi aplicada ou descartada.
- [EXEC] Reutilizados os quatro patches já preparados (01–04) a partir do pacote anterior. Seus hashes SHA-256 foram conferidos sem modificação.
- [EXEC] Revertendo **somente o trecho do patch 01** sobre a preimagem local do módulo, o `git hash-object` obtido foi **idêntico** ao blob remoto (`cfc08f2...`). Isso valida a linhagem da preimagem para este módulo, **não** os demais arquivos ou os worktrees reais.

## 2. Novo achado P1 — ACH-CAS-04

**Problema:** a função `publishTransientDraft()` preservava as edições mais recentes ao receber o resultado de um salvamento antigo, mas convertia indiscriminadamente o estado antigo `unconfirmed` em `idle` se a revisão nova ainda estava marcada como `saving=true`. Também podia rebaixar estados mais fortes já preservados no snapshot recente.

**Impacto potencial:** após remount/edição, `idle` pode permitir que o autosave recomece sem confirmação da operação original. Há risco de conflito, requisições duplicadas e falsa percepção de estado persistido. **Não foi comprovada ocorrência em produção.**

**Correção candidata:** no ramo `previous.revision > snapshot.revision`, o resultado tardio liberta apenas a marca de salvamento em andamento, mantém título, conteúdo, revisão e recuperação da cópia mais recente, e resolve o estado com prioridade conservadora:

1. `unconfirmed` (nunca iniciar nova gravação automaticamente sem conhecer resultado anterior);
2. `conflict` (não mascarar divergência CAS);
3. `error` (não mascarar falha);
4. `idle` somente na ausência dos estados anteriores.

**Arquivos do incremento 05:**
- `src/components/workspace/workspace-draft-store.ts` — correção de estado.
- `src/components/workspace/workspace-draft-store.stale-outcomes.test.ts` — seis regressões candidatas Vitest (não executadas).

**Patch 05:** `AA-CODEX-Workspace-stale-settlement-r5.patch`  
**SHA-256:** `7aac925bd839323e6ae430042eab2ca1147334b814090ecc311ac9d1d6b5806d`.

## 3. Evidência de execução

| Atividade | Estado | Evidência e limite |
|---|---|---|
| Rodada reproduzida na preimagem anterior | `FAIL` esperado: 3/7 PASS, 4/7 FAIL | `tests/baseline-node.log`; demonstrou as quatro transições indevidas. |
| Rodada com patch 05 | `PASS` 7/7 | `tests/candidate-node.log`; módulo TypeScript real importado por Node v22.16.0 com `--experimental-strip-types`, `window` sintética e `NODE_ENV=test`. |
| Regressões combinadas com dois testes prévios | `PASS` 9/9 | `tests/combined-node.log`; mesmo módulo real, sem mocks de suas regras internas. |
| TypeScript do módulo isolado | `PASS` | `tsc` v5.8.3 em modo estrito, **somente módulo**, usando contrato `PageEditor.d.ts` sintético para suprir tipos externos. Não é typecheck do projeto. |
| Sintaxe dos seis casos candidatos Vitest | `PASS` | `typescript.transpileModule` executado localmente, sem importar nem rodar Vitest; não substitui execução dos testes. |
| Preimagem do módulo | `PASS` | `git hash-object` após reverter patch 01 sobre a cópia local reproduziu exatamente o blob remoto. |
| `git apply --check`, aplicação e reversão | `PASS` | Patch 05 aplicado à preimagem do **módulo após patches 01–02**, reproduzido byte a byte, revertido sem diferenças (`diff -r`). Não aplicado ao projeto inteiro. |
| Testes reais de React/Vitest, lint, typecheck geral, build, E2E e QA | `NOT_RUN` | Dependências completas/ambientes autorizados não acessíveis. Os testes `.test.ts` são candidatos. |
| Modificação dos worktrees originais, commit, push, merge, deploy, migração | `NOT_RUN` | Não realizados nem autorizados nesta rodada. |

**Comandos essenciais usados nesta rodada** (em cópia isolada):

```sh
NODE_ENV=test STORE_PATH=/caminho/isolado/base/src/components/workspace/workspace-draft-store.ts \
  node --experimental-strip-types --test tests/workspace-draft-stale.node.test.mjs
NODE_ENV=test STORE_PATH=/caminho/isolado/candidate/src/components/workspace/workspace-draft-store.ts \
  node --experimental-strip-types --test tests/workspace-draft-stale.node.test.mjs
(cd candidate && tsc -p tsconfig.isolated.json) # d.ts auxiliar isolado, fora do patch
(cd base && git apply --check /caminho/AA-CODEX-Workspace-stale-settlement-r5.patch)
# Aplicação em cópia, comparação de conteúdo e reversão com git apply -R.
```

## 4. Ordem de uso e rollback

1. Conferir `HEAD`, `git status`, os **três worktrees**, `ACH-013` e CV-01 a CV-06 em **somente leitura**; não atualizar a branch nem resolver conflitos automaticamente.
2. Em cópia separada aprovada e com isolamento/custo zero comprovados, comparar cada preimagem com o `main` e com as alterações locais existentes; não reaplicar mudanças já presentes.
3. Aplicar em ordem condicionada os patches **01, 02, 03, 04, 05**. O patch 05 depende da modificação prévia do `workspace-draft-store.ts` por 01 e 02. Não sobrescrever o `CHECKPOINT.md` com versão antiga: reconciliar suas novas linhas.
4. Rodar os testes Vitest do store, PageEditor, WorkspaceShell, ProtectedSignOutForm; depois typecheck/lint/build/E2E no ambiente previamente aprovado, conforme bloqueios vigentes.
5. Reverter qualquer lote por patch com `git apply -R` apenas na cópia de trabalho, após verificar o estado e preservar as alterações locais independentes.

## 5. Restrições preservadas e próximo marco

Permanecem `#536 P0 OPEN` **institucionalmente** (mesmo com estado GitHub encerrado), `#594/#595 OPEN/STOP`, `#534/#535/#537 OPEN`, `ACH-013 OPEN/HOLD`, `AA-011 HOLD`, `TAR-17 BLOCKED`, `EMG-04 HOLD`, `EMG-05 UNVERIFIED`, `REC-01 PARTIAL`, `AUT-06` encerrada, `R03 NOT_RUN`, `REM-08.7` aberta sem homologação, QA oficial `NOT_RUN` e todos os demais `STOP/HOLD/NO-GO/DRAFT/NO-GO`.

**Próxima atividade de maior prioridade:** reconectar o ambiente local previamente autorizado, reconciliar os três worktrees sem perder dados e executar as regressões reais dos cinco patches antes de qualquer integração. Enquanto isso, o incremento 05 permanece apenas como correção isolada reproduzível, sem declaração de homologação funcional.
