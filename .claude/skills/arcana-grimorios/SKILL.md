---
name: arcana-grimorios
description: Use quando for criar, editar, listar, mover, ordenar, buscar, ler, imprimir, arquivar ou restaurar grimórios, cadernos, capítulos ou páginas na Academia Arcana.
---

# Grimórios, cadernos, capítulos e páginas

## 1. Objetivo

Manter a organização do estudo íntegra em todos os níveis.

## 2. Condições de ativação

Mudança em `src/app/(portal)/grimorios/`, na busca, na ordem, na leitura ou em "Continuar de onde parou".

## 3. Escopo

Hierarquia grimório > caderno > capítulo > página e suas operações. O texto da página fica em `arcana-editor`.

## 4. Pré-requisitos

Saber quais níveis a mudança atinge: o que vale para páginas costuma valer para os outros.

## 5. Fontes de verdade

Rotas em `src/app/(portal)/grimorios/`, regras puras em `src/lib/ordem-paginas.ts` e `src/lib/rotulos.ts`, colunas em `database/sql/`.

## 6. Procedimento operacional

Ao criar uma lista:

1. Excluir arquivados do próprio item e de todos os níveis acima: `archived_at` nulo em página, capítulo, caderno e grimório.
2. Usar a ordem da pessoa: `carregarSequencia`, `carregarSequenciaCapitulos` e `carregarSequenciaCadernos`, em `sequencia-paginas.ts`.
3. Seguir as regras de consulta de `arcana-backend`.

Operações:

| Operação | Onde | Regra |
|---|---|---|
| Criar e editar | `actions.ts`, `workspace-actions.ts` | Limites de tamanho iguais na tela e no servidor |
| Mover | `mover-actions.ts` | O destino pertence à mesma pessoa e não está arquivado |
| Ordenar | `ordem-actions.ts` | A ordem fica em coluna do item pai, para não mudar `updated_at` da página |
| Arquivar e restaurar | `arquivar-actions.ts` | `archived_at`. O item volta ao mesmo lugar: `montarOrdem` preserva os arquivados |
| Buscar | `buscar-paginas.ts` | Só conteúdo da pessoa, com o caminho até a página |
| Versões | `versao-actions.ts` | `page_versions` é preenchida por gatilho; a aplicação só lê |

## 7. Restrições

- A aplicação arquiva, não apaga.
- Restaurar um item não restaura outros que foram arquivados separadamente.
- Item arquivado continua acessível em "Arquivados", com aviso quando o nível acima também está arquivado.

## 8. Critérios de aceitação

A operação funciona em todos os níveis atingidos, some e volta nas listas certas e não altera itens vizinhos.

## 9. Validações obrigatórias

Teste da regra pura e `npm run test:e2e:login`. No navegador: executar, recarregar, conferir lista, busca, leitura e Início.

## 10. Tratamento de erros

Item movido, arquivado ou inexistente: levar à tela de cima com aviso claro, sem erro genérico.

## 11. Condições de interrupção

- Operação que exigiria apagar dados.
- Coluna nova sem SQL autorizado.

## 12. Evidências esperadas

Resultado em cada nível, antes e depois de recarregar.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com os níveis conferidos.

## 14. Relação com outras Skills

Usa `arcana-backend` e `arcana-supabase`. Encaminha o conteúdo da página para `arcana-editor`.
