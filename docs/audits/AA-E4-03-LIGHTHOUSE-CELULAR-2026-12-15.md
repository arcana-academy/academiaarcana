# AA-E4-03 — Lighthouse no celular (Etapa 4, lote 3)

> Data: 15/12/2026 · Estado do projeto: DRAFT/NO-GO · QA oficial: NOT_RUN.
> Lighthouse 12.8.2 (gratuito, instalado fora do repositório), modo celular padrão (tela de
> 412 px, rede 4G lenta e processador 4× mais lento, **simulados**), contra o build de produção
> local. Não reflete o Render: sem CDN, outra latência e outro servidor. [UNKNOWN] números em produção.
> Cada página foi medida de 3 a 5 vezes; a tabela mostra a mediana. Algumas rodadas falharam por erro
> interno do Lighthouse (`NO_NAVSTART`) e foram descartadas.

## Notas (mediana)

| Página | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | FCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|
| `/` | 88 | 100 | 100 | 100 | 3,7 s | 1,4 s | 141 ms | 0,003 |
| `/login` | 88 | 100 | 100 | 100 | 4,2 s | 1,2 s | 118 ms | 0,001 |
| `/cadastro` | 87 | 100 | 100 | 100 | 3,9 s | 1,2 s | 105 ms | 0,001 |
| `/privacidade` | 93 | 100 | 100 | 69¹ | 3,1 s | 1,4 s | 94 ms | 0,000 |

¹ SEO 69 só porque a página está marcada `noindex` **de propósito** (texto candidato, sem vigência).

Referências do Google para "bom": LCP ≤ 2,5 s, CLS ≤ 0,1, TBT ≤ 200 ms.

## Leitura

- **Acessibilidade, boas práticas e SEO:** 100 nas páginas públicas.
- **LCP de 3,1–4,2 s (precisa melhorar):** a cadeia é HTML → 3 arquivos de CSS que bloqueiam a
  pintura (~300 ms cada na rede simulada) → fonte do título (Cormorant), que só começa a baixar
  depois do CSS. Na página inicial e no login o maior elemento é o topo com imagem de fundo.
- **CLS:** 0,003 em 9 de 10 rodadas da página inicial; 1 rodada deu 0,252 (troca da fonte do título
  quando ela chega atrasada). Intermitente.
- **Cache de voltar/avançar:** desligado porque as páginas respondem `Cache-Control: private, no-store`.
  É **intencional** (sessão e privacidade); não mudar.
- **JavaScript não usado:** estimativa de 52–102 KiB por página (pacotes compartilhados do Next.js).

## Testes de correção feitos e descartados (sem ganho medido)

| Tentativa | Resultado (5 rodadas) | Decisão |
|---|---|---|
| Anunciar a imagem do topo no HTML com prioridade alta (`preload` com `media`) | LCP 3,7–3,8 s (sem mudança) | Desfeita |
| Pré-carregar a fonte Cormorant (`preload: true`) | CLS 0,000, mas LCP 3,8–4,1 s (pior) | Desfeita |

Nenhuma mudança de código ficou neste lote.

## Recomendações (para decidir com dados de produção)

1. Medir no Render (PageSpeed Insights é gratuito) antes de otimizar mais: a rede simulada pesa muito.
2. Reduzir o CSS que bloqueia a pintura (hoje 3 arquivos globais, ~300 ms cada na simulação).
3. Pré-carregar só o peso 600 da Cormorant (o usado nos títulos), e não os dois pesos, para tirar o
   CLS intermitente sem disputar a rede.
4. Rever o JavaScript compartilhado das telas de acesso (estimativa de 102 KiB não usados).

## Adendo — medição só de leitura no Render (15/12/2026)

- [WEB, 15/12/2026] `https://academiaarcana.onrender.com` responde a revisão `c3800ae` (versão anterior,
  **sem** as mudanças desta PR). Apenas leituras (GET); nada foi alterado.
- O primeiro acesso levou **35,8 s** (o plano gratuito adormece o serviço sem uso); os seguintes, ~0,6 s.
- Lighthouse no celular (mesmas condições, 2–3 rodadas válidas): `/` desempenho 96–98, LCP 2,1–2,6 s,
  CLS 0,000; `/login` desempenho 86–93, LCP 3,1–3,7 s.
- Leitura: no Render a página inicial fica perto do "bom" (LCP ≤ 2,5 s). Como a versão é outra, a
  comparação é só indicativa; a medição desta PR em produção depende de autorização de deploy.
- O despertar de 35 s afeta quem chega primeiro e os robôs de busca: avaliar com a Fundadora (custo do
  plano pago = decisão financeira; manter o gratuito = aceitar o atraso).
