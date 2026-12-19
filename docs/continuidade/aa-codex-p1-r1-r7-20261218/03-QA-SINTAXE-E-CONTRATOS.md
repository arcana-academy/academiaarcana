# AA-CODEX — Continuidade de QA: integridade, sintaxe e contratos (18/12/2026)

**Branch isolada:** `integration/aa-codex-p1-r1-r7-20261218`.
**Base:** `be8eae27156536898be6a60376747f39627c1a5b`.
**Natureza:** evidência de inspeção e testes sintéticos; **não é homologação**.

## 1. Integridade e sintaxe de fontes efetivamente integradas

Os oito arquivos novos dos patches R2–R7 foram reconstruídos a partir dos diffs originais disponíveis nesta conversa. O Git blob SHA-1 calculado de cada um **coincidiu exatamente** com o blob identificado na árvore do commit `b427c791662437b954df662a159f0c6d1b49d56b`.

O parser TypeScript 5.8.3 examinou as oito fontes `.ts` e `.tsx`: **8/8 sem erros sintáticos**. Isso não significa typecheck integral.

## 2. Contratos Node sem serviços externos

A bateria `02-INTEGRATION-GUARD.node-check.mjs` importa diretamente dois módulos de produção, conferidos por Git blob:

- `src/application/learning/workspace/settle-page-save.ts` — Git SHA `cbabb7b029b85dce70257ccdcf053b879a6d4707`.
- `src/components/workspace/workspace-save-response.ts` — Git SHA `5a1dc15cb3b3ab7ea6f068b0dd3fb86637a8610f`.

Comando reproduzível no checkout da branch, quando o Node 22+ estiver disponível:

```bash
node --experimental-strip-types --test docs/continuidade/aa-codex-p1-r1-r7-20261218/02-INTEGRATION-GUARD.node-check.mjs
```

Resultados: **8/8 testes PASS**, com 256 casos determinísticos adicionais dentro de um dos testes (42 respostas válidas e 214 protegidas como incertas). Sem rede, sem credenciais e sem banco. Cobertura: confirmação, conflito real ou divergente, erro de transporte, falha de revalidação, correlação de IDs, revisão inválida e matriz determinística de respostas.

A primeira execução do novo teste apresentou 6/8 porque a função **sintética do próprio teste** convertia um argumento explicitamente `undefined` em um valor padrão válido. O gerador de dados foi corrigido; 8/8 passou em nova execução. Não houve evidência de defeito de produção nessa falha inicial.

O TypeScript isolado, usando um stub dos tipos do domínio, passou. **Não** representa a verificação de todos os tipos do repositório.

## 3. Consumidores e restrições

Busca de código conectada ao GitHub: `updateWorkspacePage` é referenciada em `src/app/workspace/actions.ts`, `src/app/workspace/page.tsx` e testes dessas unidades. `onSavePage` é utilizado na árvore de componentes Workspace. A leitura dirigida não revelou consumidor externo adicional que exija alteração imediata no contrato `PageSaveActionResult`.

Permanece **NOT_RUN**: Vitest/React, `npm run typecheck` integral, lint, build, E2E, acessibilidade, testes reais de autenticação/RLS e de múltiplas abas. As máquinas `codespaces-43e5eb` e `DESKTOP-71IV4IB` permaneciam offline. Não foram instaladas dependências nem acionados GitHub Actions.

## 4. Governança

Não alterar `main`; não abrir PR, fazer merge, deploy, migrações ou acessar credenciais. Preservar CV-01 a CV-06 e três worktrees locais. Bloqueios: `#536 P0 OPEN` institucionalmente, `#594/#595 OPEN/STOP`, `ACH-013 OPEN/HOLD`, REM-08.7 aberta e demais STOP/HOLD/NOT_RUN/NO-GO. Custo incremental pago: **R$ 0,00**.
