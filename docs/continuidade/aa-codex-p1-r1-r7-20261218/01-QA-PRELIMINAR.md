# AA-CODEX — QA preliminar da branch R1–R7

**Data de referência:** 18/12/2026. **Escopo:** `integration/aa-codex-p1-r1-r7-20261218`. **Estado:** PARTIAL · DRAFT/NO-GO.

## Executado, sem instalar dependências

- Os sete patches já foram reconciliados em commit `519304ea6fe7f7695734c9cf137a5d9ca473093a`, totalizando 21 arquivos de código/documentação (13 alterados, 8 criados).
- Verificação da árvore Git: nenhum arquivo removido; os novos registros documentais foram adicionados somente em `docs/continuidade/aa-codex-p1-r1-r7-20261218/`.
- 37/37 testes Node em fontes isoladas (R5: 2+7; R6: 10; R7: 12+6), com 0 falhas finais; a checagem TypeScript isolada do módulo R7 também passou. **Não é Vitest, nem build completo.**
- O teste de correlação R7 só passou com a versão efetiva do arquivo R7, verificada pelo Git blob `5a1dc15cb3b3ab7ea6f068b0dd3fb86637a8610f`. Um ensaio anterior sobre a pré-imagem R6 falhou 1 de 6 casos; esse erro de seleção da fonte foi identificado e não é alegado como falha do commit integrado.
- Verificação read-only de importações locais/alias `@/` dos **20 arquivos TypeScript/TSX** alterados ou novos: **60 referências estáticas examinadas, nenhuma ausente** na árvore Git. Limitação: conferência de existência de caminho, não resolução TypeScript, avaliação de tipos, runtime ou imports de pacotes externos.
- Consulta aos GitHub Actions da branch: **zero execuções** encontradas; nenhuma execução manual foi acionada nesta rodada.

## Limitações — atividades ainda NOT_RUN

1. **Checkout integral e QA oficial**: `npm run typecheck`, `npm test` (Vitest), `npm run lint`, build, E2E e acessibilidade não executados. `node_modules` não existe no ambiente isolado; instalação não foi autorizada. Não fazer CI workflow_dispatch sem validação de custos e efeitos.
2. **Três worktrees reais**: não acessíveis pelas duas máquinas do Desktop Commander, ambas offline. Não confundir a branch remota com os diretórios locais nem sobrescrever CV-01–CV-06 e ACH-013.
3. **Banco de dados/RLS e autenticação**: não testados contra backend autorizado; não acessar credenciais, não executar migrações.
4. **Revisão humana e homologação**: não autorizadas; `main` intacta, sem PR, merge ou deploy.

## Custódia textual

Os sete patches, sete relatórios, a missão e o README foram conservados sob esta pasta; suas **quebras de linha finais originais foram restabelecidas** para preservar os hashes dos arquivos de origem. Os seis ZIPs anteriores foram identificados no inventário por nome e SHA-256, mas não duplicados como binários.

## Bloqueios

Preservar `#536 P0 OPEN` institucionalmente; `#594/#595 OPEN/STOP`; `ACH-013 OPEN/HOLD`; `AA-011 HOLD`; `TAR-17 BLOCKED`; `EMG-04 HOLD`; `EMG-05 UNVERIFIED`; REM-08.7 aberta; STOP/HOLD/NOT_RUN/NO-GO/DRAFT/NO-GO.
