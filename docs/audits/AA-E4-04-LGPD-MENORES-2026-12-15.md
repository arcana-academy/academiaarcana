# AA-E4-04 — Revisão de LGPD e proteção de menores (Etapa 4, lote 4)

> Data: 15/12/2026 · Estado do projeto: DRAFT/NO-GO · QA oficial: NOT_RUN · AA-011: HOLD.
> Revisão **técnica** do código e do comportamento das páginas públicas. **Não é parecer jurídico.**
> As decisões de texto legal, base legal e idade mínima continuam com a Fundadora e o jurídico.
> Complementa `docs/security/AA-011-REVISAO-PRIVACIDADE-MENORES-V01-DRAFT-20261206.md`.

## O que foi verificado

- [EXEC] Navegação pelas 7 páginas públicas no build local, registrando todos os pedidos de rede,
  cookies e armazenamento do navegador.
- [REPO] Cadastro (`AuthForm.tsx`), páginas legais candidatas (`legal-documents.ts`), monitoramento
  de erros (`honeybadger.*.config.js`, `error.tsx`) e envio de dados ao Mestre Arcano (`mestre-arcano.ts`).

## Pontos que estão bem

| Ponto | Evidência |
|---|---|
| Nenhum terceiro contatado nas páginas públicas | 0 pedidos de rede fora do próprio site (build local, chaves opcionais vazias) |
| Nenhum cookie nem armazenamento local antes do login | 0 cookies, `localStorage` vazio |
| Sem analytics nem publicidade | nenhum script de analytics; a política candidata declara isso |
| Cadastro mínimo | só e-mail e senha; idade por **confirmação**, sem data de nascimento |
| Regra de idade versionada | a conta grava só `age_confirmation: "AA-011-16PLUS-V01"` |
| Páginas legais não indexadas | `/privacidade` e `/termos` com `noindex` (texto sem vigência) |
| Respostas não guardadas em cache compartilhado | `Cache-Control: private, no-store` |

## Achados

| # | Achado | Risco | O que resolve | Depende de |
|---|---|---|---|---|
| 1 | A confirmação "Tenho 16 anos ou mais" só é exigida **no navegador**. Quem chama o cadastro do Supabase direto (com a chave pública) cria conta sem ela. | Médio (AA-011) | Gancho de cadastro no Supabase Auth recusando contas sem `age_confirmation`, ou cadastro passando por rota do servidor | Mudança administrativa no Supabase ou migração — **não autorizada** |
| 2 | A política candidata diz que a plataforma "pretende atender pessoas de todas as idades" e não menciona a regra atual de 16 anos do cadastro. | Médio (transparência) | Alinhar o texto da seção "Crianças e adolescentes" à regra vigente | Fundadora + jurídico (texto legal) |
| 3 | O Honeybadger, quando a chave estiver configurada, recebe erros do navegador e do servidor **sem filtro** de e-mail e com o rastro padrão da biblioteca ([UNKNOWN] itens exatos não conferidos nesta sessão; tipicamente cliques, console e endereços visitados). O serviço fica fora do Brasil. | Médio (transferência internacional; possível dado pessoal em mensagem de erro) | Configurar `filterKeys` (incluir `email`) e reduzir o rastro (`breadcrumbsEnabled`) | Decisão de produto; [UNKNOWN] se a chave está ativa no Render |
| 4 | O Mestre Arcano usa a API de respostas da OpenAI com `previous_response_id`, o que exige que a OpenAI **guarde** as conversas ([UNKNOWN] prazo de retenção não conferido nesta sessão na documentação da OpenAI). Hoje está **inativo**: sem chave paga (BLOCKED-COST). | Médio quando for ativado (conteúdo de estudantes, possivelmente menores, fora do Brasil) | Antes de ativar: citar a OpenAI e a transferência internacional na política; avaliar `store: false` mandando o histórico em cada pedido | Fundadora + jurídico; decisão de custo |
| 5 | A política lista "provedores de IA configurados pelo operador" sem nomeá-los. | Baixo | Nomear o provedor quando houver um ativo | Fundadora + jurídico |
| 6 | Exclusão de conta pode falhar por causa da retenção de feedback (`GAP-PRIV-588`). | Médio (direito de eliminação, art. 18) | Ratificar a retenção e ajustar a chave estrangeira | Já registrado; migração não autorizada (Etapa 5) |

## Proteção de menores (AA-011, segue HOLD)

- [REPO] A idade mínima provisória de 16 anos foi decisão da Fundadora em 06/12/2026, até existir o
  vínculo com responsáveis exigido pelo ECA Digital (Lei 15.211/2025) para menores de 16.
- [HIP] É autodeclaração: não verifica idade. Com o achado 1, também pode ser contornada sem o navegador.
- Nenhum recurso social ou de IA deve ser liberado para menores antes do parecer jurídico.

## Nenhuma mudança de código neste lote

Os achados 1 e 6 exigem mudança no Supabase (não autorizada). Os achados 2, 4 e 5 são texto legal ou
ativação de serviço pago (decisão da Fundadora). O achado 3 muda o que o monitoramento registra e,
portanto, a capacidade de investigar erros: fica como recomendação para a Fundadora decidir.
