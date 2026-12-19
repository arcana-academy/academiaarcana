# AA-CODEX-MISSAO-001 — Continuidade P1, correlação de resposta do Workspace

**Data:** 18/12/2026 (segunda rodada)  
**Autoridade/escopo:** continuidade reversível em ambiente isolado; nenhum ato administrativo ou remoto autorizado por este registro.  
**Estado:** PARTIAL · DRAFT/NO-GO · READY_FOR_REVIEW (somente patch novo).  
**Custo incremental pago observado:** R$ 0,00.

## 1. Base e rastreabilidade

- [REPO] `arcana-academy/academiaarcana`, `main` em `be8eae27156536898be6a60376747f39627c1a5b` na consulta da rodada.
- [REPO] `PageEditor.tsx` blob `2bdcfa71fbcfdec80649800412ca6ba13b90a14d`; `WorkspaceShell.tsx` blob `be13f6750d2cdc3f50de642bd6b1ef0bfdf1d4ca`.
- [REPO] As quatro âncoras textuais do patch (imports e fluxo de resposta do save em ambos componentes) foram conferidas no GitHub.
- [EXEC] `codespaces-43e5eb` e `DESKTOP-71IV4IB` permanecem **offline**; os três worktrees, modificações locais, CV-01 a CV-06 e dependências do projeto completo não puderam ser consultados nesta rodada.
- [EXEC] Dois patches anteriores preservados, sem reaplicá-los em ambiente original: `AA-Workspace.patch` SHA-256 `050afddbba239a5b58c7a8f1b9684c4f0095f2d41fac8a6388215d50b4b4e486`; `AA-CODEX-Workspace-conflito-addendum.patch` SHA-256 `72ab24b281110fca4cb0a73ce4d481ab21815887a8e9ad8f0804b91ddc342c54`.

## 2. Problema e solução proposta

A leitura estática encontrou uma lacuna de proteção na confirmação de salvamento:

- `PageEditor.save()` recebia um retorno que não fosse conflito e imediatamente tratava `saved.title`, `saved.content` e `saved.revision` como confirmação, **sem conferir `saved.id` com `page.id`**.
- `WorkspaceShell.savePage()` preenchia `pages[saved.id]` diretamente, **sem conferir `saved.id` com `input.id`**.

Uma resposta equivocadamente correlacionada com outra página poderia produzir falsa indicação de sucesso ou alterar o cache de outra página. É um cenário de robustez de contrato; **não foi demonstrada sua ocorrência em produção**, nem que o backend real emita tal resposta.

A alteração candidata `AA-CODEX-Workspace-correlacao-resposta.patch` introduz um verificador puro (`workspace-save-response.ts`) e o utiliza em ambos componentes:

1. `WorkspaceShell`: não armazena resposta de uma página diferente da solicitada.
2. `PageEditor`: mantém o texto original, marca o estado **unconfirmed** e impede repetição automática quando recebe um resultado não conflitante de outro `page.id`.
3. Testes candidatos Vitest para o predicado e para a UI com resposta divergente. **Vitest não foi executado** neste lote.

Não altera RLS, autorização do servidor, autenticação, banco, arquivos de dependências nem infraestrutura. Preserva os fluxos corretos de conflito CAS e respostas com ID igual.

## 3. Arquivos do novo lote

- `src/components/workspace/PageEditor.tsx`: proteção de correlação antes de adotar o retorno.
- `src/components/workspace/WorkspaceShell.tsx`: proteção da atualização do cache local.
- `src/components/workspace/workspace-save-response.ts`: novo guard isolado.
- `src/components/workspace/workspace-save-response.test.ts`: testes Vitest **NOT_RUN**.
- `src/components/workspace/PageEditor.correlated-save.test.tsx`: regressão React/Vitest **NOT_RUN**.

## 4. Evidências executadas

- [PASS] `git apply --check` e `git apply` no **fixture sintético** construído com as janelas textuais da revisão do GitHub, conferindo a equivalência com o candidato. **Isso não equivale a `git apply --check` sobre a íntegra do worktree real.**
- [PASS] `git apply -R` sobre o mesmo fixture, sem diferenças residuais contra a base.
- [PASS] Testes `node --experimental-strip-types --test response-guard.node.test.mjs`: **4/4**, nenhum FAIL. Exercita o módulo puro real no sandbox; o caso de cache é uma simulação do consumidor.
- [PASS] `tsc --strict --noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext .../workspace-save-response.ts` para o módulo auxiliar.
- [PASS] Análise sintática TypeScript dos dois novos arquivos de testes com `transpileModule`, sem erros de sintaxe.
- [NOT_RUN] React/Vitest, lint, typecheck completo, build, E2E, integração real, testes de navegação, testes das instalações de GitHub Apps e QA oficial.
- [NOT_RUN] Aplicação do patch em worktree real; nenhuma alteração GitHub ou Codespace foi feita.

**SHA-256 do patch novo:** `4d96cfa747beee22316c3c8c7f5e2365ee6707136d1ce519e64489694e42be1f`.

## 5. Ordem condicionada e rollback

Não aplicar automaticamente. Quando uma cópia aprovada do repositório estiver acessível:

1. Inventariar HEAD/branch, `git status` e diffs dos três worktrees; confirmar estado do lockfile ACH-013 e de CV-01 a CV-06, sem limpar nem sobrescrever conteúdo.
2. Comparar os arquivos modificados com os patches, detectar se parte já foi incorporada e reconciliar a preimagem.
3. Em cópia isolada autorizada, aplicar na ordem o patch original `AA-Workspace.patch`, o addendum de conflito e o patch de correlação **apenas onde ainda forem aplicáveis**.
4. Rodar os testes relacionados a store, `PageEditor`, `ProtectedSignOutForm`, `WorkspaceShell`, e então typecheck/lint/build conforme ambiente previamente autorizado, com custo zero comprovado.
5. Registrar resultados com hashes/diffs; qualquer FAIL reverte somente o lote afetado. `git apply -R` do novo patch pode reverter o novo lote **se nenhuma outra edição intervier**, após conferência.

## 6. Bloqueios sem alteração

- `#536`: **closed no GitHub**, mas P0 **OPEN institucionalmente** por determinação vigente, divergência não reconciliada.
- `#594/#595`: OPEN/STOP; `#534/#535/#537`: OPEN; `ACH-013`: OPEN/HOLD.
- `AA-011`: HOLD; `APR-07`: restrição vigente; `TAR-17`: BLOCKED; `EMG-04`: HOLD; `EMG-05`: UNVERIFIED; `REC-01`: PARTIAL; `AUT-06`: encerrada.
- `REM-08.7`: aberta, inspeção individual de instalações dos GitHub Apps não homologada.
- Sem commit, push, merge, branch, PR, migração, credenciais, instalação, alteração administrativa, deploy, ou produção. `R03`: NOT_RUN. `QA oficial`: NOT_RUN. `DRAFT/NO-GO` preservado.

**Próximo ponto de continuidade:** inspeção somente leitura das modificações locais nos dispositivos previamente autorizados quando acessíveis; reconciliação de preimagem e execução de regressões reais sem afetar os bloqueios.
