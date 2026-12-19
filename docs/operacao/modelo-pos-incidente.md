# Modelo de relatório pós-incidente (postmortem)

> Uso: copie este arquivo para `docs/operacao/incidentes/AAAA-MM-DD-titulo-curto.md` e preencha.
> Obrigatório para incidentes **SEV-1** e **SEV-2** antes de fechar a issue `[INCIDENTE]`; opcional para SEV-3.
> Criado na Etapa 5, lote L2 (18/12/2026), para as lacunas `GAP-F6-18` e `GAP-F6-19`.

**Regras de escrita**
- O repositório é público. Não escreva senhas, chaves, tokens, endereços de banco, e-mails, nomes de alunos nem outros dados pessoais. Use números aproximados ("cerca de 10 contas"), nunca nomes.
- Detalhes de falha de segurança ou de vazamento ficam no aviso privado da aba Security; aqui entra só o resumo sem informação que ajude um ataque.
- O objetivo é aprender, não achar culpados. Descreva o que o processo permitiu, não quem errou.
- Marque cada afirmação com a fonte: [REPO], [DOC], [WEB], [EXEC] ou [UNKNOWN].

---

## 1. Resumo

| Campo | Preencher |
| --- | --- |
| Issue do incidente | #___ |
| Ensaio? | Sim / Não |
| Gravidade | SEV-1 / SEV-2 / SEV-3 |
| Início | AAAA-MM-DD HH:MM (fuso) |
| Detecção | AAAA-MM-DD HH:MM (fuso), por quem ou por qual verificação |
| Fim do impacto | AAAA-MM-DD HH:MM (fuso) |
| Duração do impacto | ___ min |
| Responsável pelo incidente | Fundadora |
| Dados pessoais envolvidos? | Não / Sim / Não sei. Se "Sim": avaliação de comunicação à ANPD e às pessoas titulares (LGPD, art. 48), com data da decisão |

Em duas ou três frases: o que aconteceu e o que a pessoa usuária sentiu.

## 2. Linha do tempo

| Hora (fuso) | O que aconteceu | Fonte |
| --- | --- | --- |
| HH:MM | Primeiro sinal do problema | [EXEC] |
| HH:MM | Detecção e abertura da issue | |
| HH:MM | Primeira resposta | |
| HH:MM | Ação de contenção (com o sim da Fundadora) | |
| HH:MM | Site normalizado | |

## 3. Causa

- **Causa direta:** o que quebrou.
- **Por que foi possível:** qual verificação, teste ou regra não segurou o problema.
- **O que ainda não sabemos:** [UNKNOWN] e como vamos descobrir.

## 4. O que funcionou

- 

## 5. O que deu errado ou demorou

- 

## 6. Prazos de resposta

| Gravidade | Prazo aprovado (18/12/2026) | Prazo cumprido? |
| --- | --- | --- |
| SEV-1 | Mesmo dia | Sim / Não |
| SEV-2 | 2 dias úteis | Sim / Não |
| SEV-3 | Mesma semana | Sim / Não |

## 7. Ações

Cada ação vira uma issue própria. Ações que mexem no site, no banco, no Render ou no GitHub precisam do sim da Fundadora antes de executar.

| Ação | Issue | Responsável | Prazo | Situação |
| --- | --- | --- | --- | --- |
| | #___ | | | Aberta |

## 8. Verificação de encerramento

- [ ] O site responde em `/api/health` e `/api/ready` [EXEC].
- [ ] O *Production Smoke* passou depois da correção (link da execução).
- [ ] As ações da seção 7 têm issue aberta.
- [ ] O `docs/continuidade/CHECKPOINT.md` registra o incidente e este relatório.
- [ ] A issue `[INCIDENTE]` aponta para este arquivo e foi fechada.
