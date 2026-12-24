---
name: arcana-learning
description: Use quando for projetar ou alterar função pedagógica da Academia Arcana, como revisões, prática, cronograma, foco, estatísticas de estudo, trilhas, feedback ou recomendações.
---

# Aprendizagem

## 1. Objetivo

Fazer as funções de estudo apoiarem a aprendizagem com honestidade sobre o que os dados provam.

## 2. Condições de ativação

Pedido ligado a revisão, planejamento, prática, foco, progresso ou recomendação.

## 3. Escopo

Regras pedagógicas. Recompensas em `arcana-gamification`. Hoje nenhum desses módulos existe no código: só a leitura e a organização dos cadernos.

## 4. Pré-requisitos

Escopo do módulo aprovado pela Fundadora e regras de cálculo definidas.

## 5. Fontes de verdade

- AA-PRODUCT-1.0, baseline de produto (outubro de 2026).
- Documento Mestre V2.1 (23/11/2026), em DRAFT/NO-GO.

Os dois descrevem como implementadas funções que não existem neste repositório. Valem como princípio, não como estado.

## 6. Procedimento operacional

Ciclo: objetivo, planejamento, estudo, prática, feedback, revisão, progresso, adaptação. Nem toda etapa precisa de tela.

1. Dizer qual parte do ciclo a função apoia e qual decisão ela ajuda a pessoa a tomar.
2. Definir o dado registrado e o que ele prova:

| Dado | Indica | Não prova |
|---|---|---|
| Tempo e sessões de foco | Atividade | Aprendizagem |
| Autoavaliação | Percepção da pessoa | Acerto |
| Resposta com critério | Desempenho naquela tarefa | Domínio geral |
| XP, sequência, missões | Continuidade | Domínio do conteúdo |

3. Feedback em três partes: o que foi observado, o limite da conclusão e um próximo passo.
4. Escrever a regra pura em `src/lib/`, com teste, e depois a tela.

## 7. Restrições

- Dado ausente não é desempenho baixo nem zero.
- Autoavaliação separada de correção objetiva.
- Recomendação é sugestão, com motivo visível e possibilidade de ignorar.
- Sem diagnóstico, rótulo cognitivo ou comparação pública.
- Não exigir curso, missão ou compartilhamento para estudar.
- Não inventar currículo, gabarito, intervalo de revisão ou nota.

## 8. Critérios de aceitação

A pessoa entende o que o dado significa, pode ajustar ou ignorar, e a função não promete aprendizagem.

## 9. Validações obrigatórias

Teste da regra com dado vazio, parcial e completo, mais as verificações de `arcana-testing`.

## 10. Tratamento de erros

Sem dados suficientes, mostrar isso com clareza em vez de um número fraco.

## 11. Condições de interrupção

- Regra pedagógica não definida, como intervalos de revisão, rubricas ou conteúdo das trilhas.
- Função voltada a menores de idade ou com dados sensíveis.

## 12. Evidências esperadas

Regra escrita, origem da decisão e resultado dos testes.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com regra, fonte e lacunas pedagógicas.

## 14. Relação com outras Skills

Limita `arcana-gamification`. Pede módulo a `arcana-architecture` e tela a `arcana-frontend`.
