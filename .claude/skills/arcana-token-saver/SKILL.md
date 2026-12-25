---
name: arcana-token-saver
description: Use quando a tarefa envolver arquivo ou log grande, sessão longa, escolha de modelo ou de agentes, limite de uso próximo, ou pedido para economizar créditos e tokens no Claude Code.
---

# Economia de créditos e contexto

## 1. Objetivo

Gastar menos contexto por tarefa sem perder segurança, qualidade, testes nem memória do que foi feito.

## 2. Condições de ativação

- Arquivo, log ou resultado grande demais para ler inteiro.
- Sessão longa, prestes a ser compactada, limpa ou passada adiante.
- Dúvida sobre qual modelo usar ou se vale acionar agentes.
- Pedido para medir ou reduzir consumo.

## 3. Escopo

Leitura, saída de comandos, contexto, modelo, agentes e medição. Gasto em dinheiro fica em `arcana-cost-control`; passagem entre sessões, em `arcana-continuity`; quais testes rodar, em `arcana-testing`.

## 4. Pré-requisitos

Nenhum. A Skill não depende de ferramenta instalada.

## 5. Fontes de verdade

`/context` e `/usage` do Claude Code. Porcentagem anunciada por ferramenta não é medida desta conta.

## 6. Procedimento operacional

**Ler**

1. Buscar o nome da função, do texto ou do arquivo antes de abrir. Usar o Graphify nas condições do `CLAUDE.md`.
2. Abrir só o trecho necessário. Ler inteiro quando for editar o arquivo todo ou revisar segurança.
3. Não reler o que já está na conversa e não mudou.

**Rodar comandos**

1. Mandar saída longa para um arquivo temporário e mostrar só totais, falhas e o trecho do erro.
2. Conferir sempre o código de saída: resumo sem erro não prova sucesso.
3. Contar, comparar e converter por script local, não por leitura.

**Escolher modelo e agentes**

| Tarefa | Escolha |
|---|---|
| Texto, renomeação, busca simples | Modelo mais econômico do plano |
| Editor, banco, segurança, falha sem causa clara | Modelo mais avançado do plano |
| Partes independentes e grandes | Agentes, só os necessários e com autorização quando exigida |
| Demais casos | Sem agentes: cada um recomeça sem o contexto da conversa |

Quem troca o modelo é a Fundadora, por `/model`. A Skill só recomenda.

**Cuidar do contexto**

1. Carregar a Skill da área e `arcana-testing`, não todas.
2. Sugerir à Fundadora desativar plugins e conectores sem uso: eles ocupam contexto desde a primeira mensagem.
3. Antes de `/compact` ou `/clear`, registrar o estado conforme `arcana-continuity`. `/resume` retoma uma sessão anterior.
4. Assunto novo e independente: sessão nova.

**Responder**

Mostrar a diferença, não o arquivo inteiro. Não repetir o que já foi relatado.

**Medir**

Anotar `/context` antes e depois, na mesma situação. Sem as duas medidas, não afirmar economia.

## 7. Restrições

- Não pular teste, revisão de segurança, leitura necessária nem pedido de autorização para economizar.
- Não instalar ferramenta, ativar hook nem mudar configuração sem autorização.
- Não contornar limite do plano nem ligar cobrança por uso.
- Não apagar o registro completo de uma falha ainda sem causa.

## 8. Critérios de aceitação

O trabalho sai com a mesma qualidade e as mesmas verificações, e a economia afirmada tem medida.

## 9. Validações obrigatórias

As da área, em `arcana-testing`. Economia não dispensa nenhuma.

## 10. Tratamento de erros

- Resumo insuficiente: abrir o registro completo no trecho da falha.
- Duas tentativas de correção sem avanço: parar de repetir e seguir `arcana-debugging`.

## 11. Condições de interrupção

- Limite de uso perto do fim: salvar o estado e avisar antes de começar etapa grande.
- Bloqueio real, que nova tentativa não resolve.

## 12. Evidências esperadas

Medidas de antes e depois, quando o pedido for economizar. Nos demais casos, o caminho do registro completo.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md). Citar consumo só quando foi medido.

## 14. Relação com outras Skills

Apoia todas e não substitui nenhuma. Em conflito, valem `arcana-governance`, `arcana-security` e `arcana-testing`.
