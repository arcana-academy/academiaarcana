---
name: arcana-debugging
description: Use quando houver erro, teste falhando, tela quebrada, salvamento que não funciona ou comportamento inesperado na Academia Arcana, antes de propor correção.
---

# Depuração

## 1. Objetivo

Encontrar a causa com prova e corrigir só ela.

## 2. Condições de ativação

Qualquer defeito relatado ou teste que falha.

## 3. Escopo

Reprodução, causa, correção mínima e teste de regressão.

## 4. Pré-requisitos

Mensagem exata, passos, ambiente e versão do código.

## 5. Fontes de verdade

Comportamento reproduzido, saída do servidor e do navegador e histórico do Git. Suposição não é fonte.

## 6. Procedimento operacional

1. Reproduzir. Anotar o que se esperava e o que ocorreu.
2. Reduzir ao menor caso.
3. Ver o que mudou: `git log -p -- <arquivo>`.
4. Escrever uma hipótese por vez e um teste que possa derrubá-la.
5. Confirmada a causa, procurar o mesmo erro nos outros níveis ou telas.
6. Escrever o teste que falha, corrigir na origem e ver o teste passar.
7. Rodar as verificações de `arcana-testing`.

Causas já vistas:

| Sintoma | Verificar |
|---|---|
| Módulo não encontrado no teste | Faltou `--import ./scripts/editor-test-resolver.mjs` |
| Gravação falha sem motivo claro | `grant update` da coluna |
| Salvar falha em aba antiga após novo build | Uso de Server Action no lugar da rota |
| Telas com dados fictícios após o e2e | `.next` do teste: rodar `npm run build` |
| Chromium não abre no Windows, erro de ICU | `npx.cmd playwright install --force chromium` |
| Configuração do Supabase recusada | Endereço sem HTTPS ou chave que não começa com `sb_publishable_` |

## 7. Restrições

- Não corrigir sintoma sem conhecer a causa.
- Não usar o banco real para reproduzir falha de gravação.
- Não misturar melhoria com correção.

## 8. Critérios de aceitação

O caso original funciona, o teste novo falhava antes e passa agora, e nada mais quebrou.

## 9. Validações obrigatórias

Teste de regressão visto falhando e depois passando.

## 10. Tratamento de erros

Não reproduziu: registrar UNVERIFIED, com o que foi tentado e a informação que falta. Três hipóteses derrubadas: rever o entendimento do problema antes da quarta.

## 11. Condições de interrupção

- A correção pede SQL, dependência ou mudança de contrato.
- Há risco de perda de dados enquanto o defeito existe.

## 12. Evidências esperadas

Passos, saída antes e depois e causa com arquivo e linha.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com causa, correção e alcance.

## 14. Relação com outras Skills

Recebe falhas de `arcana-testing` e devolve à Skill da área. Defeito de acesso vai para `arcana-security`.
