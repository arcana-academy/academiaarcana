---
name: arcana-gamification
description: Use quando for projetar ou alterar XP, nível, conquistas, missões, sequência de dias, recompensas ou progressão na Academia Arcana.
---

# Gamificação

## 1. Objetivo

Reconhecer continuidade e marcos sem pressionar nem confundir atividade com domínio.

## 2. Condições de ativação

Pedido ligado a XP, nível, conquista, missão, sequência, recompensa ou ranking.

## 3. Escopo

Mecânicas de progressão. Hoje não existe código nem tabela para elas.

## 4. Pré-requisitos

Valores e critérios decididos pela Fundadora e a etapa autorizada.

## 5. Fontes de verdade

AA-PRODUCT-1.0, seção 13 e decisão AA-PROD-003; Brand Book, etapa 10.7: gamificação opcional e não punitiva.

## 6. Procedimento operacional

1. Escrever a mecânica: evento que conta, valor, limite, o que a pessoa vê e como desligar.
2. Conferir que o evento é uma ação real de estudo, confirmada pelo servidor.
3. Calcular e gravar no servidor. O navegador não informa quanto ganhou.
4. O mesmo evento conta uma vez: chave única por pessoa e evento.
5. Preferir calcular a partir do que já está registrado antes de criar tabela.
6. Conferir com `arcana-learning` se a mensagem não sugere domínio.

## 7. Restrições

- XP, nível, missão, sequência e conquista não significam domínio acadêmico.
- Falhar na prática não tira pontos. Perder a sequência não apaga nada nem bloqueia conteúdo.
- Sem ranking ou competição obrigatória, compra, sorteio ou contagem regressiva para pressionar.
- Conquista não é certificado.
- Não inventar tabela de XP, nomes de níveis ou lista de conquistas: ainda não foram definidos.

## 8. Critérios de aceitação

A mecânica é opcional, repetível sem ganho duplicado e compreensível.

## 9. Validações obrigatórias

Teste com evento repetido, simultâneo, fora de ordem e de outra pessoa.

## 10. Tratamento de erros

Valor errado concedido: corrigir a regra e recalcular a partir dos eventos. Retirar algo já mostrado à pessoa é decisão da Fundadora.

## 11. Condições de interrupção

- Valores ou critérios não definidos.
- Mecânica que aumente pressão sem valor para o estudo.

## 12. Evidências esperadas

Regra escrita, decisão de origem e testes de repetição.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com a tabela de eventos e valores aprovados.

## 14. Relação com outras Skills

Subordinada a `arcana-learning`. Usa `arcana-supabase` e `arcana-backend` para os registros e `arcana-flonts` se o mascote aparecer.
