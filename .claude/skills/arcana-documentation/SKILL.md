---
name: arcana-documentation
description: Use quando for registrar decisão, inventário, critério, evidência ou pendência, atualizar CLAUDE.md, README, docs ou Skills da Academia Arcana, ou resolver documentos duplicados.
---

# Documentação

## 1. Objetivo

Manter registros curtos, verdadeiros e fáceis de achar.

## 2. Condições de ativação

Decisão nova, etapa concluída, regra alterada ou documento desatualizado.

## 3. Escopo

Documentos do repositório e Skills. Documentos oficiais no Google Drive só mudam com pedido da Fundadora.

## 4. Pré-requisitos

Procurar onde o assunto já está escrito.

## 5. Fontes de verdade

| Assunto | Lugar único |
|---|---|
| Autorizações, comandos e catálogo | `CLAUDE.md` |
| Estados e relatório | `arcana-governance` |
| Procedimento de cada área | Skill da área |
| Compatibilidade entre agentes e lacunas | `docs/agentes.md` |
| Banco | `database/sql/` |
| O que mudou | Commits e PRs |
| Identidade e pedagogia | Documentos oficiais da Fundadora |

## 6. Procedimento operacional

1. Atualizar o lugar existente antes de criar arquivo.
2. Escrever a decisão com data, quem decidiu, motivo e efeito.
3. Regra usada em vários lugares: escrever uma vez e apontar.
4. Preferir fato que não envelhece. Situação temporária leva data e modo de conferir.
5. Mudou uma Skill: manter as 14 seções, o nome igual ao da pasta e a descrição dizendo quando usar. Rodar `npm test`.

## 7. Restrições

- Não registrar como feito o que não foi executado.
- Não copiar dados pessoais, segredos ou links privados para o repositório, que é público.
- Não apagar registro histórico: indicar o que o substitui.
- Não criar relatório no repositório a cada etapa: o PR já guarda.

## 8. Critérios de aceitação

Cada regra está em um só lugar, e os caminhos citados existem.

## 9. Validações obrigatórias

Reler, `npm test` para as Skills e abrir os links relativos.

## 10. Tratamento de erros

Dois documentos divergentes: aplicar a ordem de `arcana-governance` e registrar a divergência.

## 11. Condições de interrupção

A mudança altera uma decisão da Fundadora ou uma regra de autorização.

## 12. Evidências esperadas

Diff do documento e a origem da decisão.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com os documentos criados, alterados e substituídos.

## 14. Relação com outras Skills

Atende todas. Recebe achados de `arcana-audit` e decisões de `arcana-governance`.
