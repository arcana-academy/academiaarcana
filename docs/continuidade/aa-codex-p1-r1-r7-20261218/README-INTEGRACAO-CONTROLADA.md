# Ordem e condições de integração

Não aplicar automaticamente ao repositório oficial. Os três worktrees originais estavam offline no fechamento.

1. Registrar autorização operacional específica e conferir os bloqueios.
2. Inspecionar `HEAD`, `git status`, `git worktree list`, diferenças locais, CV-01 a CV-06 e ACH-013 sem modificações.
3. Confrontar os hashes e a presença de cada alteração 01–06 com o estado efetivo; **não reaplicar patch já incorporado**.
4. Aplicar os incrementos elegíveis em cópia isolada e reversível, com `git apply --check` antes de cada `git apply`.
5. Executar no ambiente integrado testes oficiais TypeScript, Vitest, regressões, e apenas atividades expressamente autorizadas.
6. Se houver divergência, interromper integração, preservar logs e não fazer rollback sobre arquivos modificados por terceiros.

O teste `git apply` registrado para R7 foi em **árvore sintética de excertos**, não no checkout real. Os logs não demonstram ausência de conflitos nos worktrees.
