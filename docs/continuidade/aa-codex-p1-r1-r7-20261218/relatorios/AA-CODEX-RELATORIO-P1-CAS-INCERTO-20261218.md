# AA-CODEX-MISSAO-001 — Continuidade P1: conflito CAS e salvamento incerto

**Data:** 18/12/2026  
**Lote:** AA-CODEX-P1-WORKSPACE-CAS-INCERTO-V0.1  
**Autoridade:** Missão de continuidade isolada e reversível, sem autorização para gravações externas  
**Estado:** `PARTIAL` / `READY_FOR_REVIEW` (somente candidato) / projeto `DRAFT/NO-GO`  
**Custo incremental pago observado:** R$ 0,00.

## 1. Linha de base e não repetição

- [REPO] `arcana-academy/academiaarcana`, `main` ainda em `be8eae27156536898be6a60376747f39627c1a5b` na verificação desta sessão, branch protegida.
- [EXEC] Remote Desktop Commander: `codespaces-43e5eb` e `DESKTOP-71IV4IB` offline. Não foi possível abrir os três worktrees, comparar diferenças locais ou aplicar patches no computador conectado.
- [EXEC] Reaproveitados, sem reiniciar auditoria: `AA-Workspace.patch` (14/14 testes Node da rodada anterior), `AA-CODEX-Workspace-conflito-addendum.patch`, `AA-CODEX-Workspace-correlacao-resposta.patch` e o registro anterior `AA-CODEX-CONTINUIDADE-20261218-P1-CORRELACAO.md`.
- [REPO] Reexaminados somente os fluxos pertinentes de `PageEditor.tsx`, `WorkspaceShell.tsx`, `WorkspaceShell.test.tsx`, `updateWorkspacePage()` e `page-repository.ts`; não ocorreu consulta de credenciais ou uso de serviços do projeto.

## 2. Achados técnicos e mudanças preparadas

**ACH-CAS-01 — Resultado de conflito atribuído à página errada.** O patch P1 anterior já rejeita uma resposta bem-sucedida com `id` diferente, mas a implementação consumidora avaliava primeiro `isPageSaveConflict(saved)` e classificava um conflito com `pageId` diferente como se fosse da página atual. A verificação `isMatchingPageSaveResponse` foi estendida para os dois tipos de resposta e os consumidores passaram a correlacionar antes de tratar um conflito.

**ACH-CAS-02 — Nova edição reabilitaria autosave após resultado não confirmado.** Quando o resultado não corresponde à página, o candidato anterior coloca `saveStatus = "unconfirmed"` com `saving = false`. A rotina `markEditedStatus` poderia então voltar para `idle` na próxima edição, reabilitando autosave e repetindo uma gravação sem conhecer o estado da operação anterior. A correção mantém `unconfirmed` durante novas edições, impedindo repetição automática.

**ACH-CAS-03 — Navegação poderia descartar o rascunho com resposta incerta já concluída.** `WorkspaceShell.mayLeave()` e `leaveSelection()` reconheciam somente `pending.saving`. Com `saveStatus="unconfirmed"` e `saving=false`, tratavam a página como rascunho comum, permitindo confirmação genérica e descarte. A correção estende a proteção a ambos os estados, exige cópia de recuperação da revisão corrente e confirmação adicional para seleção **interna** e preserva o snapshot. Saída externa, criação e exclusão continuam bloqueadas.

Esses são cenários de robustez observados por inspeção estática; **não foi comprovada ocorrência real em produção**. A correção é reversível e não altera servidor, RLS, Supabase, Render, serviços externos ou dependências.

## 3. Artefatos do incremento

Patch: `AA-CODEX-Workspace-conflito-correlacionado.patch`, **aplicável apenas sobre o candidato `AA-CODEX-Workspace-correlacao-resposta.patch`** e somente após reconciliação da preimagem e dos worktrees.

Arquivos afetados pelo patch incremental:
- `src/components/workspace/workspace-save-response.ts` (predicado de resultado, incluindo conflito CAS).
- `src/components/workspace/workspace-save-response.test.ts` (novos casos candidatos Vitest).
- `src/components/workspace/PageEditor.tsx` (tratamento de conflito e estado `unconfirmed`).
- `src/components/workspace/PageEditor.correlated-save.test.tsx` (dois novos cenários candidatos React/Vitest).
- `src/components/workspace/WorkspaceShell.tsx` (guarda de saída, navegação e cache).
- `src/components/workspace/WorkspaceShell.test.tsx` (regressão candidata NAV-UNCERTAIN).

## 4. Verificações efetivamente executadas

| Evidência | Resultado | Limite |
|---|---|---|
| `node --experimental-strip-types --test conflict-correlation.node.test.mjs` | **PASS 9/9**, 0 FAIL | Cinco verificações de predicado real e quatro verificações estruturais em trechos do código candidato; não são testes React completos. |
| `tsc --strict --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext .../workspace-save-response.ts` | **PASS** | Apenas o módulo auxiliar sem dependências. |
| TypeScript `transpileModule` dos dois testes incrementais e do trecho novo de `WorkspaceShell.test.tsx` | **PASS** de sintaxe | Não testa tipos entre módulos nem executa os testes. |
| `git apply --check`, `git apply`, igualdade de bytes do candidato e `git apply -R` | **PASS** | Preimagem **sintética**, montada com trechos reais do `main` e do patch anterior; **não** aplicada ao worktree integral. |
| React/Vitest, lint, typecheck geral, build, E2E, testes oficiais, CI, produção | **NOT_RUN** | Dispositivos offline; dependências completas ausentes no container isolado e instalação não autorizada. |
| Integração no Codespace/Windows, commits, push, merge, deploy, banco | **NOT_RUN** | Não autorizado ou sem acesso. |

Patch incremental SHA-256: `871477cc6a74398d079c94c65503dc255169f3ab981a31cc7887f10f2d8a22c4`.

Hashes precedentes, preservados:
- `AA-Workspace.patch`: `050afddbba239a5b58c7a8f1b9684c4f0095f2d41fac8a6388215d50b4b4e486`.
- `AA-CODEX-Workspace-conflito-addendum.patch`: `72ab24b281110fca4cb0a73ce4d481ab21815887a8e9ad8f0804b91ddc342c54`.
- `AA-CODEX-Workspace-correlacao-resposta.patch`: `4d96cfa747beee22316c3c8c7f5e2365ee6707136d1ce519e64489694e42be1f`.

## 5. Ordem de integração condicionada

1. Reconectar um ambiente previamente autorizado; inspecionar `HEAD`, `git status`, os três worktrees, ACH-013 e CV-01 a CV-06 **somente leitura**, sem descartar alterações.
2. Comparar as preimagens dos seis arquivos deste incremento com o material vivo. Não aplicar a mesma correção duas vezes se já estiver presente.
3. Em cópia isolada, validar os patches na sequência: `AA-Workspace.patch`, `AA-CODEX-Workspace-conflito-addendum.patch`, `AA-CODEX-Workspace-correlacao-resposta.patch`, `AA-CODEX-Workspace-conflito-correlacionado.patch`. O primeiro patch também afeta `docs/continuidade/CHECKPOINT.md`: reconciliar esse arquivo antes, em vez de sobrescrever registros posteriores.
4. Executar regressões reais dos módulos `workspace-draft-store`, `PageEditor`, `WorkspaceShell` e `ProtectedSignOutForm`, seguidas de typecheck/lint/build conforme autorização, segurança e custo zero comprovados. Não tratar checagens sintéticas como homologação.
5. Preservar os patches e snapshots para rollback após comparar os diffs; não efetuar commit nem deploy sem autorização expressa.

## 6. Bloqueios institucionais preservados

`#536` **P0 OPEN institucional**, embora closed no GitHub; `#594/#595 OPEN/STOP`; `#534/#535/#537 OPEN`; `ACH-013 OPEN/HOLD`; `AA-011 HOLD`; `TAR-17 BLOCKED`; `EMG-04 HOLD`; `EMG-05 UNVERIFIED`; `REC-01 PARTIAL`; `AUT-06` encerrada; `STOP/HOLD/NOT_RUN/NO-GO/DRAFT/NO-GO`. `REM-08.7` permanece aberta, com inspeção individual de GitHub Apps não homologada. `R03 NOT_RUN`, QA oficial `NOT_RUN`.

**Conclusão:** correções candidatas P1 elaboradas, testes puros e verificações isoladas executados. Sem edição do repositório original e sem homologação; próximo trabalho é a reconciliação dos worktrees e a execução de React/Vitest no ambiente autorizado.
