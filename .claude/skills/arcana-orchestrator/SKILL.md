---
name: arcana-orchestrator
description: Use quando for preciso escolher a próxima atividade da Academia Arcana, dividir uma entrega em etapas, ordenar dependências ou decidir quais Skills arcana usar.
---

# Orquestração das atividades

## 1. Objetivo

Escolher a próxima atividade elegível e acionar só as Skills necessárias, sem perder trabalho em andamento.

## 2. Condições de ativação

- Pedido amplo, como "continue a construção".
- Fim de uma etapa.
- Tarefa que passa por mais de uma área.

## 3. Escopo

Prioridade, dependências, seleção de Skills e coordenação. A execução fica com a Skill da área.

## 4. Pré-requisitos

Estado real conferido por `arcana-continuity`.

## 5. Fontes de verdade

- Prioridade: decisão mais recente da Fundadora. Na falta dela, a do `CLAUDE.md`.
- Catálogo de Skills: `CLAUDE.md`.
- O que existe: código da main e branches abertas.

## 6. Procedimento operacional

1. Listar o que está em andamento, em HOLD ou BLOCKED. Terminar antes de abrir frente nova na mesma área.
2. Uma atividade é elegível quando está no escopo aprovado, tem dependências prontas, custo zero e não repete algo concluído.
3. Escolher a elegível de maior prioridade e a menor entrega que funcione de ponta a ponta.
4. Escolher as Skills:

| Tarefa | Skills, na ordem |
|---|---|
| Função nos cadernos | grimorios ou editor, backend, frontend, testing |
| Coluna, tabela ou política | supabase, security, backend, testing |
| Tela nova ou ajuste visual | frontend, design-system, accessibility, testing |
| Defeito | debugging, Skill da área, testing |
| Módulo que ainda não existe | governance, architecture, learning ou gamification, depois a área |
| Conferir o estado do projeto | audit |
| Entregar ou publicar | testing, git, deploy |

5. Ordem técnica: banco, regra pura com teste, servidor, tela, validação.
6. Enquanto uma parte espera decisão, continuar as partes independentes.

## 7. Restrições

- Não ampliar o escopo nem criar módulo por iniciativa própria.
- Não carregar todas as Skills: em geral bastam a da área e a de testes.
- Não abrir duas etapas que alterem os mesmos arquivos.
- Não perguntar de novo se deve continuar quando a próxima atividade já está autorizada.

## 8. Critérios de aceitação

A atividade escolhida tem código de etapa, dependências prontas, critérios de aceite e Skills definidas.

## 9. Validações obrigatórias

Conferir que nenhum PR ou branch aberta já faz o mesmo trabalho.

## 10. Tratamento de erros

Se uma dependência falhar, registrar BLOCKED na etapa e passar para a próxima elegível independente.

## 11. Condições de interrupção

- Duas prioridades que se excluem: a escolha é da Fundadora.
- Nenhuma atividade elegível.

## 12. Evidências esperadas

Lista curta: em andamento, elegíveis, escolhida e motivo.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com a próxima atividade recomendada.

## 14. Relação com outras Skills

Recebe o estado de `arcana-continuity`, segue os limites de `arcana-governance` e encaminha para as demais.
