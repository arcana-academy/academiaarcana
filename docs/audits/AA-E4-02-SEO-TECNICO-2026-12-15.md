# AA-E4-02 — Revisão técnica de SEO (Etapa 4, lote 2)

> Data: 15/12/2026 · Estado do projeto: DRAFT/NO-GO · QA oficial: NOT_RUN.
> Escopo: **só SEO técnico e de página**, no build local. Não houve pesquisa de palavras-chave,
> comparação com concorrentes nem dados de posição: o site ainda não foi lançado oficialmente (o serviço
> no Render roda uma versão anterior, sem as mudanças desta PR) e as ferramentas para isso (Ahrefs,
> Semrush) são pagas ou não estão conectadas. [UNKNOWN] volume de busca.

## Resumo

A base técnica é boa: cada página pública tem título, descrição, endereço canônico, Open Graph
com imagem, `lang="pt-BR"`, um único H1 e um `robots.txt` que bloqueia toda a área logada.
O único defeito encontrado foi corrigido: a página 404 repetia o título da página inicial.
As demais recomendações dependem de conteúdo ou de decisão da Fundadora.

## Endereço público

- [REPO] O endereço usado no canônico, no sitemap e no Open Graph vem de `NEXT_PUBLIC_APP_URL`
  ou, no Render, de `RENDER_EXTERNAL_URL`. Localmente aparece `http://localhost:3000`, como
  esperado. [UNKNOWN] o valor configurado no Render não foi conferido (sem acesso autorizado).

## Problemas por página

| Página | Problema | Gravidade | Situação |
|---|---|---|---|
| 404 | Título igual ao da página inicial | Média | **Corrigido**: "Página não encontrada · Academia Arcana" (o `noindex` automático do Next.js foi mantido, sem duplicar a etiqueta) |
| `/` | Título com 61 caracteres (ideal até ~60) | Baixa | Recomendação: encurtar, ex.: "Academia Arcana — estudo adaptativo e acessível" |
| `/` | Sem dados estruturados (`WebSite`/`Organization`) | Baixa | Recomendação: adiar até a decisão do logo (o `Organization` usa logo) |
| `/login`, `/cadastro`, `/recuperar-senha` | `og:title` sem o nome do site ("Entrar") | Baixa | Recomendação: "Entrar · Academia Arcana" nas prévias de compartilhamento |
| `/recuperar-senha` | Página indexável e no sitemap, sem valor de busca | Baixa | Recomendação: `noindex` e sair do sitemap (decisão de produto) |
| `/` | 305 palavras; pouco texto para ranquear assuntos | Estratégica | Depende de conteúdo público (páginas de trilhas, guias) — fora do escopo atual |

## Checklist técnico

| Verificação | Estado | Detalhe |
|---|---|---|
| Título e descrição | Aprovado | presentes e únicos nas 6 páginas públicas; descrições de 71–118 caracteres |
| Canônico | Aprovado | absoluto em todas as páginas públicas |
| Open Graph / Twitter | Aprovado | imagem `open-graph-v01.jpg` (Etapa 1) e `summary_large_image` |
| H1 | Aprovado | exatamente um por página |
| Idioma e viewport | Aprovado | `pt-BR`; `width=device-width, initial-scale=1` |
| `robots.txt` | Aprovado | área logada, `/api/` e `/auth/` bloqueados; aponta o sitemap |
| Sitemap | Aprovado | `/`, `/login`, `/cadastro`, `/recuperar-senha`, `/integracoes` (todas respondem 200) |
| Privacidade e Termos | Aprovado | `noindex` — versões candidatas, sem vigência |
| 404 | Aprovado (após correção) | status 404, `noindex`, título próprio |
| Imagens | Aprovado | decorativas com `alt=""`; WebP com tamanhos responsivos (Etapa 1) |
| Desempenho / Core Web Vitals | Próximo lote | Lighthouse no celular (Etapa 4, lote 3) |
| HTTPS | [UNKNOWN] | depende do Render (produção não verificada) |
| `Host:` no `robots.txt` | Aviso | diretiva antiga, ignorada pelo Google; inofensiva |
