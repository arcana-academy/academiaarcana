---
name: arcana-audit
description: Use quando for pedido diagnóstico, inventário, conferência de estado, comparação entre documento e código ou confirmação de que algo da Academia Arcana está realmente pronto.
---

# Auditoria

## 1. Objetivo

Dizer o que é verdade agora, com prova, separando fato, hipótese e verificação pendente.

## 2. Condições de ativação

Pedido de auditoria, dúvida sobre o estado real ou afirmação sem evidência.

## 3. Escopo

Leitura e verificação. Auditoria não corrige.

## 4. Pré-requisitos

Pergunta e limites definidos: quais áreas, qual commit.

## 5. Fontes de verdade

Nesta ordem: resultado de execução, código do commit auditado, banco por leitura, histórico do Git, documentos. Documento descreve intenção.

## 6. Procedimento operacional

1. Registrar commit, data e ambiente.
2. Listar as afirmações a verificar.
3. Procurar a prova de cada uma e classificar:

| Classe | Critério |
|---|---|
| Fato confirmado | Visto agora, com comando, arquivo ou tela |
| Hipótese | Indício, com o teste que a confirmaria |
| Verificação pendente | Não foi possível ver, com o motivo |

4. Função só está pronta se estiver implementada, integrada, funcional, testada, segura e responsiva.
5. Ordenar os achados por dano à pessoa que estuda e por facilidade de corrigir.

## 7. Restrições

- Somente leitura: nada de correção, SQL de alteração ou exclusão durante a auditoria.
- Não repetir auditoria concluída sem mudança desde então: conferir só o que mudou.
- Documentos do repositório anterior citam módulos, issues e PRs que não existem neste.

## 8. Critérios de aceitação

Outra pessoa chega à mesma conclusão repetindo os comandos.

## 9. Validações obrigatórias

Reconferir os achados graves por um segundo caminho.

## 10. Tratamento de erros

Provas contraditórias: mostrar as duas e classificar como UNVERIFIED.

## 11. Condições de interrupção

- Acesso necessário não autorizado.
- Achado de segurança grave: avisar antes de terminar.

## 12. Evidências esperadas

Comando, arquivo com linha ou imagem para cada fato.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), em três listas: fatos, hipóteses e pendências.

## 14. Relação com outras Skills

Alimenta `arcana-orchestrator` e `arcana-documentation`. Correções vão para a Skill da área.
