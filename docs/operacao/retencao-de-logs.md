# Retenção de logs e identificador de requisição (GAP-F6-12)

> Estado: **RASCUNHO, a revisar pela Fundadora e, depois, pelo jurídico**, junto com a política de privacidade.
> Etapa 5, lote L4, 19/12/2026. Projeto: DRAFT/NO-GO. Custo incremental: R$ 0,00.
> Nada aqui foi alterado em Render, Supabase, Honeybadger ou GitHub. Os prazos são os que os fornecedores publicam, não configurações conferidas no painel.

## 1. Por quanto tempo cada lugar guarda os registros

| Onde | O que fica guardado | Prazo | Fonte | Conferido no painel? |
|---|---|---|---|---|
| Render (plano gratuito, workspace Hobby) | Saída do servidor: acessos, erros e a linha `request_error` | **7 dias** | [WEB] https://render.com/docs/logging, consultado em 19/12/2026 | [UNKNOWN] não |
| Supabase (plano Free) | Logs de API e do banco | **1 dia** | [WEB] https://supabase.com/docs/guides/platform/logs, consultado em 19/12/2026 | [UNKNOWN] não |
| Honeybadger | Relatórios de erro | **15 dias** no plano gratuito (Developer). O plano da conta não foi conferido | [WEB] https://www.honeybadger.io/plans, consultado em 19/12/2026 | [UNKNOWN] não. Ver a seção 3: hoje nenhum erro do site chega até lá |
| GitHub Actions (repositório público) | Logs e artefatos dos workflows | **90 dias** (padrão; também é o máximo para repositório público) | [WEB] documentação do GitHub sobre o período de retenção de artefatos e logs do Actions, consultada em 19/12/2026 | [UNKNOWN] não |

Observações:
- Os logs do GitHub Actions deste repositório são **públicos**, porque o repositório é público. Nenhum workflow pode imprimir dados pessoais nem segredos.
- Um prazo maior exigiria plano pago ou enviar os logs para um serviço externo. Os dois ficam fora do teto de R$ 0,00 e de uma avaliação de LGPD que ainda não existe.
- Os prazos acima valem para o caso comum. Os fornecedores podem mudar os prazos; confira de novo a cada revisão.

## 2. Como achar um erro relatado (identificador de requisição)

1. Toda resposta do site traz o cabeçalho `x-request-id`. Se quem chamou mandou um identificador seguro (de 8 a 128 caracteres, só letras, números, `.`, `_` e `-`), ele é reaproveitado. Se não, o site cria um novo.
2. Quando uma página ou rota do servidor falha, o servidor escreve uma linha no log do Render com: `event: "request_error"`, `requestId`, `digest` (o código que o Next.js mostra no erro), método, caminho **sem** a parte depois de `?`, rota e tipo de rota.
3. Essa linha **não** leva a mensagem do erro, cabeçalhos, cookies nem o corpo da requisição, porque eles podem ter dados pessoais.
4. Para investigar, procure o `requestId` ou o `digest` nos logs do Render. Isso só funciona dentro do prazo de 7 dias.

Código: `src/proxy.ts`, `src/lib/observability/request-id.ts` e `src/instrumentation.ts`, com os testes ao lado.

## 3. Honeybadger: filtros prontos, envio não ligado

- [REPO] Os três arquivos `honeybadger.*.config.js` agora usam os filtros de `honeybadger.privacy.mjs`: senha, token, segredo, autorização, cookie, chave de API, e-mail, CPF, telefone e data de nascimento são trocados por `[FILTERED]`. O rastro de cliques e do console foi desligado. Teste com dados sintéticos: `honeybadger.privacy.test.ts`.
- [REPO] **Achado:** com a versão instalada (`@honeybadger-io/nextjs` 6.x), esses arquivos de configuração não são carregados automaticamente. O pacote passou a usar `instrumentation.ts` e `instrumentation-client.ts`, e o projeto não registra o Honeybadger em nenhum dos dois. Na prática, hoje **nenhum erro sai do site para o Honeybadger**. Isso foi inferido lendo o código instalado; não foi conferido em produção.
- Religar o envio manda dados de erro para um serviço de terceiros. Isso pede uma decisão de LGPD da Fundadora e não foi feito neste lote.

## 4. Rastreamento distribuído completo

**Adiado** por decisão da Fundadora (18/12/2026). Seria OpenTelemetry com um coletor externo, e costuma exigir plano pago. O sistema é um único serviço Next.js mais o Supabase, e o identificador de requisição cobre o caso de uso atual. Se for retomado, a proposta deve vir com prova de custo R$ 0 ou ser marcada como BLOCKED-COST.

## 5. O que falta para fechar a GAP-F6-12

- Revisão desta tabela pela Fundadora e pelo jurídico (prazos e base legal).
- Conferir nos painéis os prazos que estão marcados como [UNKNOWN].
- Chegar ao `main` com autorização própria e conferir, em produção, que a resposta traz `x-request-id`.
