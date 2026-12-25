---
name: arcana-continuity
description: Use quando for iniciar, retomar ou entregar uma etapa (AA-...) da Academia Arcana, antes de editar código, ou para descobrir o que já foi concluído e o que está pendente.
---

# Continuidade entre sessões

## 1. Objetivo

Recuperar o último estado verificável e continuar dele, sem refazer nem perder trabalho.

## 2. Condições de ativação

- Início ou retomada de qualquer etapa.
- Passagem de trabalho para outra sessão ou agente.

## 3. Escopo

Estado do repositório, etapas, pendências e passagem. Comandos de Git e pasta local da Fundadora ficam em `arcana-git`.

## 4. Pré-requisitos

Acesso de leitura ao repositório e, se houver, às notas do projeto.

## 5. Fontes de verdade

O estado válido é o que o repositório mostra agora, não o que um documento ou uma conversa anterior diz. Notas antigas indicam onde olhar.

## 6. Procedimento operacional

Início:

1. `git status --short --branch` e `git fetch origin main`.
2. `git log --oneline HEAD..origin/main`: ver o que entrou na main.
3. Ver PRs e branches abertas. Se outro trabalho altera os mesmos arquivos, avisar antes de continuar.
4. Ler os commits recentes e o último arquivo de `database/sql/` para achar a última etapa. Conferir também as branches abertas: um número pode já estar em uso nelas.
5. Continuar a numeração das etapas, sem repetir código.
6. Separar: concluído com prova, em andamento, pendente e bloqueado.

Fim ou passagem:

1. Registrar branch, commit, arquivos alterados, testes executados e pendências.
2. Guardar fora do ambiente temporário o que não foi enviado ao GitHub.
3. Indicar a próxima atividade.

## 7. Restrições

- Não refazer auditoria nem etapa já concluída com prova.
- Não apagar nem sobrescrever arquivo de origem desconhecida.
- Não presumir que versão, configuração ou estado histórico continua valendo.

## 8. Critérios de aceitação

Outra sessão consegue continuar só com o relatório e o repositório.

## 9. Validações obrigatórias

Cada afirmação sobre o estado tem um comando ou arquivo que a comprova.

## 10. Tratamento de erros

Repositório inacessível ou histórico divergente: registrar UNVERIFIED e trabalhar só no que não depende disso.

## 11. Condições de interrupção

- Conflito entre worktrees, branches, autorizações ou documentos.
- Trabalho não salvo que seria afetado pela etapa.

## 12. Evidências esperadas

Branch, commit, estado do Git, lista de pendências com estado.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md). Na passagem, começar por "onde parou" e "o que falta".

## 14. Relação com outras Skills

Vem antes de `arcana-orchestrator`. Usa `arcana-git` para as operações e `arcana-audit` quando a dúvida pede verificação mais funda.
