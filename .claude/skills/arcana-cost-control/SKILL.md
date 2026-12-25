---
name: arcana-cost-control
description: Use quando uma solução envolver serviço externo, plano, cota, API paga, assinatura, domínio, hospedagem, armazenamento ou recurso do Supabase, Render ou GitHub que possa gerar cobrança.
---

# Controle de custo

## 1. Objetivo

Manter o custo incremental em R$ 0,00.

## 2. Condições de ativação

- Escolha de serviço, biblioteca com licença comercial ou recurso de plano pago.
- Uso perto do limite de um plano gratuito.

## 3. Escopo

Avaliação de custo antes de usar. Não trata de valores já contratados pela Fundadora.

## 4. Pré-requisitos

Saber qual serviço e qual plano estão em uso. Se não houver como ver, registrar UNVERIFIED.

## 5. Fontes de verdade

- Limite: R$ 0,00 incremental, definido pela Fundadora.
- Preço e cota: página oficial do fornecedor, consultada na hora.

## 6. Procedimento operacional

1. Procurar primeiro o que o projeto, o navegador ou o Next.js já fazem.
2. Consultar o preço atual, a cota gratuita e o que acontece ao ultrapassá-la.
3. Classificar:

| Caso | Decisão |
|---|---|
| Gratuito, sem cartão e sem cobrança automática | Pode ser proposto. Instalar ou ativar continua exigindo autorização |
| Gratuito até uma cota, com cobrança depois | BLOCKED-COST até existir limite que impeça a cobrança |
| Pago, teste com cartão ou preço desconhecido | BLOCKED-COST |

4. Se a função depender de gasto, entregar a melhor versão gratuita e registrar o que fica de fora.

## 7. Restrições

- Não contratar, assinar, ativar teste, cadastrar cartão nem criar recurso faturável.
- Não criar projeto, branch ou banco pago no Supabase, nem serviço pago no Render.
- Não consumir API paga em testes ou scripts.
- Rodar testes de banco no Supabase local, não em ambiente pago.

## 8. Critérios de aceitação

A solução funciona sem gasto novo, e o limite de cota está escrito quando existir.

## 9. Validações obrigatórias

Conferir preço e cota na fonte oficial, com a data da consulta.

## 10. Tratamento de erros

Cobrança ou aviso de cota encontrado: parar o uso, avisar a Fundadora e não cancelar nem apagar nada sem autorização.

## 11. Condições de interrupção

Qualquer tela que peça pagamento, cartão ou aceite de plano.

## 12. Evidências esperadas

Endereço oficial consultado, data, plano e limite.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com a linha "custo incremental".

## 14. Relação com outras Skills

Aplica a regra de custo de `arcana-governance`. Apoia `arcana-architecture`, `arcana-supabase` e `arcana-deploy`.
