# AA-DOC-002 — Manifesto de assets do site

> Estado do projeto: DRAFT/NO-GO · QA oficial: NOT_RUN · Gerado em 15/12/2026 a partir de `scripts/assets/convert-drive-assets.py`.

Fonte: pasta do Google Drive "ACADEMIA ARCANA - IMAGENS DO SITE" (aprovada para uso no site pela Fundadora em 15/12/2026, nesta sessão) [DOC]. A proveniência de cada arquivo está em `AA-DOC-003-proveniencia-assets.md`.

## Regras de uso
- Caminho público: `/images/<categoria>/<nome>-v01.webp` (até 1600 px) e `-800.webp` (versão mobile, 800 px). Use `next/image` com `width`/`height` e `sizes`; `priority` só na imagem do hero.
- Imagens decorativas usam `alt=""`. Imagens com conteúdo usam o texto alternativo desta tabela (pt-BR).
- Logo e favicon: **dois candidatos cada, sem escolha da Fundadora** (resposta registrada: "Ainda não decidi"). O logo e o favicon atuais (`src/app/favicon.ico`, `src/app/icon.svg`) continuam em uso.
- Mockup (`11-Mockup-Pagina-Inicial-Desktop`): só referência de layout. **Não está no repositório.**
- Pasta `public/images/` não é coberta por `asset-governance.test.ts` (que vigia `public/assets/`) [REPO].

## Inventário
| Arquivo | Categoria | Dimensões | Peso | Uso pretendido | Texto alternativo | Status |
|---|---|---|---|---|---|---|
| `/images/identidade/favicon-candidato-v01.webp` | identidade | 1254×1254 | 101 KB | Identidade (logo, favicon, Open Graph) | `alt=""` (decorativa) | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/favicon-candidato-v01-800.webp` | identidade | 800×800 | 52 KB | Identidade (logo, favicon, Open Graph) | `alt=""` (decorativa) | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/favicon-candidato-v02.webp` | identidade | 1254×1254 | 147 KB | Identidade (logo, favicon, Open Graph) | `alt=""` (decorativa) | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/favicon-candidato-v02-800.webp` | identidade | 800×800 | 72 KB | Identidade (logo, favicon, Open Graph) | `alt=""` (decorativa) | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/logo-candidato-v01.webp` | identidade | 1448×1086 | 323 KB | Identidade (logo, favicon, Open Graph) | Logotipo da Academia Arcana | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/logo-candidato-v01-800.webp` | identidade | 800×600 | 120 KB | Identidade (logo, favicon, Open Graph) | Logotipo da Academia Arcana | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/logo-candidato-v02.webp` | identidade | 1448×1086 | 137 KB | Identidade (logo, favicon, Open Graph) | Logotipo da Academia Arcana | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/logo-candidato-v02-800.webp` | identidade | 800×600 | 56 KB | Identidade (logo, favicon, Open Graph) | Logotipo da Academia Arcana | CANDIDATO — aguarda escolha da Fundadora |
| `/images/identidade/open-graph-v01.webp` | identidade | 1600×840 | 168 KB | Identidade (logo, favicon, Open Graph) | Academia Arcana — Seu caminho, seu ritmo, suas descobertas. | EM USO — imagem de compartilhamento (metadata) |
| `/images/identidade/open-graph-v01-800.webp` | identidade | 800×420 | 59 KB | Identidade (logo, favicon, Open Graph) | Academia Arcana — Seu caminho, seu ritmo, suas descobertas. | EM USO — imagem de compartilhamento (metadata) |
| `/images/identidade/open-graph-v01.jpg` | identidade | 1200×630 | 161 KB | Identidade (logo, favicon, Open Graph) | Academia Arcana — Seu caminho, seu ritmo, suas descobertas. | EM USO — imagem de compartilhamento (metadata) |
| `/images/arquitetura/balaustrada-gotica-v01.webp` | arquitetura | 1600×533 | 256 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/balaustrada-gotica-v01-800.webp` | arquitetura | 800×267 | 81 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/bandeira-institucional-v01.webp` | arquitetura | 1024×1536 | 332 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/bandeira-institucional-v01-800.webp` | arquitetura | 800×1200 | 230 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/coluna-gotica-v01.webp` | arquitetura | 724×2172 | 165 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/escadaria-gotica-v01.webp` | arquitetura | 1536×1024 | 404 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/escadaria-gotica-v01-800.webp` | arquitetura | 800×533 | 144 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/estante-gotica-v01.webp` | arquitetura | 1024×1536 | 375 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/estante-gotica-v01-800.webp` | arquitetura | 800×1200 | 266 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/fachada-da-academia-v01.webp` | arquitetura | 1600×900 | 401 KB | Hero e seções | Fachada gótica da Academia Arcana ao entardecer | EM USO — fundo da chamada final da página inicial |
| `/images/arquitetura/fachada-da-academia-v01-800.webp` | arquitetura | 800×450 | 118 KB | Hero e seções | Fachada gótica da Academia Arcana ao entardecer | EM USO — fundo da chamada final da página inicial; ilustração do cabeçalho de `/academia` (`alt=""`, decorativa) |
| `/images/arquitetura/janela-gotica-v01.webp` | arquitetura | 1024×1536 | 395 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/janela-gotica-v01-800.webp` | arquitetura | 800×1200 | 282 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/porta-aberta-v01.webp` | arquitetura | 1122×1402 | 309 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/porta-aberta-v01-800.webp` | arquitetura | 800×1000 | 184 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/porta-fechada-v01.webp` | arquitetura | 1122×1402 | 225 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo (a página 404 usa a versão -800) |
| `/images/arquitetura/porta-fechada-v01-800.webp` | arquitetura | 800×1000 | 133 KB | Hero e seções | `alt=""` (decorativa) | EM USO — ilustração da página 404 (`alt=""`, decorativa) |
| `/images/arquitetura/portal-gotico-v01.webp` | arquitetura | 1122×1402 | 283 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/portal-gotico-v01-800.webp` | arquitetura | 800×1000 | 170 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/torre-gotica-v01.webp` | arquitetura | 1024×1536 | 255 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/torre-gotica-v01-800.webp` | arquitetura | 800×1200 | 181 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/vitral-gotico-v01.webp` | arquitetura | 1024×1536 | 349 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/arquitetura/vitral-gotico-v01-800.webp` | arquitetura | 800×1200 | 242 KB | Hero e seções | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/banner-v01.webp` | ornamentos | 1600×533 | 154 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/banner-v01-800.webp` | ornamentos | 800×267 | 51 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-inferior-direito-v01.webp` | ornamentos | 1536×1024 | 169 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-inferior-direito-v01-800.webp` | ornamentos | 800×533 | 69 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-inferior-esquerdo-v01.webp` | ornamentos | 1536×1024 | 173 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-inferior-esquerdo-v01-800.webp` | ornamentos | 800×533 | 69 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-superior-direito-v01.webp` | ornamentos | 1536×1024 | 168 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-superior-direito-v01-800.webp` | ornamentos | 800×533 | 69 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-superior-esquerdo-v01.webp` | ornamentos | 1536×1024 | 172 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/canto-superior-esquerdo-v01-800.webp` | ornamentos | 800×533 | 69 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/divisoria-horizontal-v01.webp` | ornamentos | 1600×533 | 103 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/divisoria-horizontal-v01-800.webp` | ornamentos | 800×267 | 36 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/divisoria-vertical-v01.webp` | ornamentos | 1024×1536 | 110 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/divisoria-vertical-v01-800.webp` | ornamentos | 800×1200 | 89 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/faixa-decorativa-v01.webp` | ornamentos | 1600×533 | 153 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/faixa-decorativa-v01-800.webp` | ornamentos | 800×267 | 48 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/filigrana-v01.webp` | ornamentos | 1600×533 | 222 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/filigrana-v01-800.webp` | ornamentos | 800×267 | 74 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/moldura-quadrada-v01.webp` | ornamentos | 1254×1254 | 323 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/moldura-quadrada-v01-800.webp` | ornamentos | 800×800 | 164 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/moldura-v01.webp` | ornamentos | 1448×1086 | 173 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/moldura-v01-800.webp` | ornamentos | 800×600 | 66 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/moldura-vertical-v01.webp` | ornamentos | 1086×1448 | 330 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/ornamentos/moldura-vertical-v01-800.webp` | ornamentos | 800×1067 | 209 KB | Componentes decorativos reutilizáveis | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/objetos/composicao-academica-v01.webp` | objetos | 1448×1086 | 404 KB | Cards e seções temáticas | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/objetos/composicao-academica-v01-800.webp` | objetos | 800×600 | 153 KB | Cards e seções temáticas | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/objetos/esfera-armilar-v01.webp` | objetos | 1254×1254 | 247 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Organização" da página inicial (decorativa) |
| `/images/objetos/esfera-armilar-v01-800.webp` | objetos | 800×800 | 124 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Organização" da página inicial (decorativa) |
| `/images/objetos/lanterna-v01.webp` | objetos | 1254×1254 | 142 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Revisão inteligente" da página inicial (decorativa) |
| `/images/objetos/lanterna-v01-800.webp` | objetos | 800×800 | 71 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Revisão inteligente" da página inicial (decorativa) |
| `/images/objetos/pena-e-tinteiro-v01.webp` | objetos | 1254×1254 | 151 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Prática constante" da página inicial (decorativa) |
| `/images/objetos/pena-e-tinteiro-v01-800.webp` | objetos | 800×800 | 75 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Prática constante" da página inicial (decorativa) |
| `/images/objetos/pilha-de-livros-v01.webp` | objetos | 1254×1254 | 292 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Estudo personalizado" da página inicial (decorativa) |
| `/images/objetos/pilha-de-livros-v01-800.webp` | objetos | 800×800 | 139 KB | Cards e seções temáticas | `alt=""` (decorativa) | EM USO — cartão "Estudo personalizado" da página inicial (decorativa) |
| `/images/fundos/gotico-ameixa-v01.webp` | fundos | 1600×900 | 31 KB | Fundos de página | `alt=""` (decorativa) | EM USO — fundo do cabeçalho de `/academia` (decorativo) |
| `/images/fundos/gotico-ameixa-v01-800.webp` | fundos | 800×450 | 9 KB | Fundos de página | `alt=""` (decorativa) | APROVADO — decorativo |
| `/images/fundos/gotico-moldura-v01.webp` | fundos | 1600×900 | 32 KB | Fundos de página | `alt=""` (decorativa) | EM USO — fundo da página 404 (decorativo; versão -800 no celular) |
| `/images/fundos/gotico-moldura-v01-800.webp` | fundos | 800×450 | 9 KB | Fundos de página | `alt=""` (decorativa) | EM USO — fundo da página 404 (decorativo; versão -800 no celular) |
| `/images/grimorios/livro-aberto-v01.webp` | grimorios | 1254×1254 | 193 KB | Cards e seções temáticas (Grimório) | Grimório aberto com páginas ornamentadas | EM USO — estado vazio de `/grimorios` (decorativa) |
| `/images/grimorios/livro-aberto-v01-800.webp` | grimorios | 800×800 | 90 KB | Cards e seções temáticas (Grimório) | Grimório aberto com páginas ornamentadas | EM USO — estado vazio de `/grimorios` (decorativa) |
| `/images/icones/prancha-referencia-v01.webp` | icones | 1254×1254 | 273 KB | Ícones de navegação e cards | `alt=""` (decorativa) | REFERÊNCIA — prancha original dos ícones |
| `/images/icones/prancha-referencia-v01-800.webp` | icones | 800×800 | 139 KB | Ícones de navegação e cards | `alt=""` (decorativa) | REFERÊNCIA — prancha original dos ícones |
| `/images/icones/icone-academia-v01.webp` | icones | 256×256 | 19 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Academia) |
| `/images/icones/icone-biblioteca-v01.webp` | icones | 256×256 | 20 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Biblioteca) |
| `/images/icones/icone-livro-aberto-v01.webp` | icones | 256×256 | 18 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Livro aberto) |
| `/images/icones/icone-grimorio-v01.webp` | icones | 256×256 | 16 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Grimório) |
| `/images/icones/icone-cronograma-v01.webp` | icones | 256×256 | 16 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Cronograma) |
| `/images/icones/icone-busca-v01.webp` | icones | 256×256 | 15 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Busca) |
| `/images/icones/icone-perfil-v01.webp` | icones | 256×256 | 17 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Perfil) |
| `/images/icones/icone-configuracoes-v01.webp` | icones | 256×256 | 18 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Configurações) |
| `/images/icones/icone-ajuda-v01.webp` | icones | 256×256 | 18 KB | Ícones de navegação e cards | `alt=""` (decorativa) | APROVADO — decorativo; o rótulo vem do texto ao lado (ícone: Ajuda) |
| `/images/biblioteca/hero-biblioteca-desktop-v01.webp` | biblioteca | 1600×900 | 108 KB | Hero, banners e miniaturas da Biblioteca | Salão da Biblioteca Arcana com estantes altas e luz dourada | EM USO — fundo da abertura da página inicial (`/`; versão -800 no celular) |
| `/images/biblioteca/hero-biblioteca-desktop-v01-800.webp` | biblioteca | 800×450 | 37 KB | Hero, banners e miniaturas da Biblioteca | Salão da Biblioteca Arcana com estantes altas e luz dourada | EM USO — fundo da abertura da página inicial (`/`; versão -800 no celular) |
| `/images/biblioteca/banners-biblioteca-v01.webp` | biblioteca | 1600×533 | 75 KB | Hero, banners e miniaturas da Biblioteca | Faixa ilustrada com estantes da Biblioteca Arcana | EM USO — fundo do cabeçalho de `/grimorios` (versão -800 no celular) |
| `/images/biblioteca/banners-biblioteca-v01-800.webp` | biblioteca | 800×267 | 23 KB | Hero, banners e miniaturas da Biblioteca | Faixa ilustrada com estantes da Biblioteca Arcana | EM USO — fundo do cabeçalho de `/grimorios` (versão -800 no celular) |
| `/images/biblioteca/galeria-biblioteca-v01.webp` | biblioteca | 1448×1086 | 257 KB | Hero, banners e miniaturas da Biblioteca | Galeria de livros antigos da Biblioteca Arcana | APROVADO — disponível |
| `/images/biblioteca/galeria-biblioteca-v01-800.webp` | biblioteca | 800×600 | 107 KB | Hero, banners e miniaturas da Biblioteca | Galeria de livros antigos da Biblioteca Arcana | APROVADO — disponível |
| `/images/biblioteca/miniaturas-biblioteca-v01.webp` | biblioteca | 1254×1254 | 164 KB | Hero, banners e miniaturas da Biblioteca | Miniaturas de livros e pergaminhos da Biblioteca | APROVADO — disponível |
| `/images/biblioteca/miniaturas-biblioteca-v01-800.webp` | biblioteca | 800×800 | 84 KB | Hero, banners e miniaturas da Biblioteca | Miniaturas de livros e pergaminhos da Biblioteca | APROVADO — disponível |

Total: 93 arquivos.
