# AA-DOC-002 — Manifesto de assets do site (imagens do Drive)

**Projeto:** Academia Arcana · **Versão:** V01 · **Data:** 19/12/2026 · **Estado do projeto:** DRAFT/NO-GO

> [UNKNOWN] Não havia AA-DOC-002 no repositório até esta data. Se existir uma versão institucional na pasta do projeto Claude, esta página deve ser conferida com ela.

## Autorização

- [DOC, 19/12/2026] A Fundadora aprovou, nesta sessão, o uso no site dos assets da pasta do Drive "ACADEMIA ARCANA - IMAGENS DO SITE" (id `1k3D2dHbpJmwKNJNIMOSENsrw_hVA2MNj`).
- [DOC] O registro AA-IDV-014.10 (Drive) marcava os originais de arquitetura como "Homologação técnica: PARTIAL · Implementação: NO-GO". A autorização desta sessão libera o uso no site; a homologação visual final continua com a Fundadora.

## Conteúdo real da pasta [WEB, 19/12/2026]

A pasta tem **31 imagens**, não ~40, e as categorias são diferentes das previstas no pedido:

| Pasta no Drive | Imagens | Usadas no site neste lote |
|---|---|---|
| 02 — Arquitetura e Ambientes (fachadas, portais, janelas/vitrais, colunas/escadarias, bibliotecas) | 8 | 8 |
| Nova Identidade Visual / 03 — Marca institucional | 13 | 6 (logotipo horizontal, logotipo compacto, monograma, selo, Open Graph, favicon) |
| Nova Identidade Visual / 02 — Identidade artística do Flonts (fichas de personagem) | 6 | 0 — material de referência |
| Nova Identidade Visual / 01 — Fotografias reais do Flonts | 4 | 0 — fotos reais de referência, fora do site |

Categorias do pedido **sem arquivo no Drive**: 03-Ornamentos, 04-Objetos, 05-Fundos, 06-Grimórios, 07-Ícones, 09/10-Biblioteca, 11-Mockup da página inicial. [WEB] Os ornamentos (molduras, cantos, divisórias) seguem em CSS/SVG do design system; não há imagem nova para eles.

Variações de marca **não convertidas** (sem uso definido no site): Logotipo-Principal-Flonts, Logotipo-Vertical, Logotipo-Temas-Claro-Escuro, Logotipo-Monocromatico, Lettering, Brasão, Simbologia-Artesanal. Ficam no Drive.

## Arquivos no repositório

Conversão: WebP qualidade 80, largura máxima 1600 px (os originais têm no máximo 1448 px de largura, então não houve ampliação) e versão móvel de 800 px com sufixo `-800`. Nomes em minúsculas, sem espaços. O SHA-256 de cada arquivo está fixado em `src/app/site-images.test.ts`.

| ID | Arquivo (`public/images/…`) | Original (Drive) | Uso previsto | Texto alternativo |
|---|---|---|---|---|
| AA-ASSET-ARQ-001 | `arquitetura/aa-arq-fachada-principal{,-800}.webp` | 02-Arquitetura-Fachada-Principal-V01.png (ARQ-001) | hero da página inicial | Fachada gótica da Academia Arcana em aquarela, com torres ameixa, portal ornamentado, vitrais e jardins floridos. |
| AA-ASSET-ARQ-002 | `arquitetura/aa-arq-portal-principal{,-800}.webp` | 02-Arquitetura-Portal-Principal-V01.png (ARQ-002) | entrada / cadastro | Portal gótico de pedra clara com portas de madeira, estrelas douradas, vitrais violetas, lanternas e vegetação. |
| AA-ASSET-ARQ-003 | `arquitetura/aa-arq-janela-gotica{,-800}.webp` | 02-Arquitetura-Janela-Gotica-V01.png (ARQ-003) | seções e cards | Janela gótica com vidros em lavanda e âmbar, estrela dourada, colunas de pedra e flores lilases. |
| AA-ASSET-ARQ-004 | `arquitetura/aa-arq-vitral-institucional{,-800}.webp` | 02-Arquitetura-Vitral-Institucional-V01.png (ARQ-004) | Grimório / seções | Vitral gótico em tons violeta e dourado, com estrela de oito pontas, livro aberto e ornamentos botânicos. |
| AA-ASSET-ARQ-005 | `arquitetura/aa-arq-escadaria-academica{,-800}.webp` | 02-Arquitetura-Escadaria-Academica-V01.png (ARQ-005) | trilhas / progresso | Escadaria acadêmica de pedra com tapete ameixa, balaustradas góticas, lanternas e vitral iluminado. |
| AA-ASSET-ARQ-006 | `arquitetura/aa-arq-estante-biblioteca{,-800}.webp` | 02-Arquitetura-Estante-Biblioteca-V01.png (ARQ-006) | Biblioteca | Estante gótica de madeira entalhada, repleta de grimórios violetas e dourados, com escada móvel e lanternas. |
| AA-ASSET-ARQ-007 | `arquitetura/aa-arq-coluna-gotica{,-800}.webp` | 02-Arquitetura-Coluna-Gotica-V01.png (ARQ-007) | seções | Coluna gótica de pedra clara com capitel botânico, estrela dourada, hera e flores violetas em um corredor acadêmico. |
| AA-ASSET-ARQ-008 | `arquitetura/aa-arq-porta-academica{,-800}.webp` | 02-Arquitetura-Porta-Academica-V01.png (ARQ-008) | login | Porta acadêmica dupla de madeira com entalhes dourados, arco gótico, vitral estrelado e lanternas antigas. |
| AA-ASSET-IDV-001 | `identidade/aa-logotipo-horizontal{,-800}.webp` | 01-Identidade-Logotipo-Horizontal-V01.png (BB-MAR-05) | cabeçalho público | Academia Arcana — O Portal do Conhecimento |
| AA-ASSET-IDV-002 | `identidade/aa-logotipo-compacto{,-800}.webp` | 01-Identidade-Logotipo-Compacto-V01.png (BB-MAR-07) | telas de entrada no celular | Academia Arcana — O Portal do Conhecimento |
| AA-ASSET-IDV-003 | `identidade/aa-monograma{,-800}.webp` | 01-Identidade-Monograma-AA-Minimalista-V01.png (BB-MAR-10) | marca pequena | Monograma AA da Academia Arcana |
| AA-ASSET-IDV-004 | `identidade/aa-selo-institucional{,-800}.webp` | 01-Identidade-Selo-Institucional-V01.png (BB-MAR-11) | rodapé / documentos | Selo institucional da Academia Arcana |
| AA-ASSET-OG-001 | `identidade/aa-open-graph-1200x630.jpg` | 01-Identidade-Open-Graph-V02.png (BB-MAR-13) | prévia ao compartilhar (metadata) | ver `SHARE_IMAGE` em `src/lib/seo/site-metadata.ts` |
| AA-ASSET-ICO-001 | `identidade/aa-icone-app-{512,192}.png`, `src/app/apple-icon.png`, `src/app/favicon.ico` | recorte do ícone grande da prancha 01-Identidade-Favicon-Icone-App-V01.png (BB-MAR-12) | favicon e ícone de app | decorativo no navegador |

Quando a imagem só decora (fundo, moldura), o `alt` deve ser vazio (`alt=""`); o texto acima vale quando a imagem transmite conteúdo.

## Observações para a Fundadora

- [EXEC] As ilustrações de arquitetura são **aquarelas claras** (papel creme, lavanda, dourado). A identidade obrigatória do site é **Dark Fantasy Arcane + Arcane Academic** (fundos escuros). Na integração (Etapa 2) elas precisam de moldura/véu escuro para não quebrar a identidade e o contraste de texto; é uma decisão visual a confirmar.
- [REPO] `src/app/icon.svg` (ícone vetorial anterior) continua no repositório e o teste `tests/infrastructure/delivery-contract.test.ts` exige que ele exista. Navegadores que preferem SVG continuarão mostrando o ícone antigo até a Fundadora decidir se ele deve ser substituído ou removido (remoção exige autorização).
- O recorte do favicon foi feito a partir de uma prancha de apresentação, não de um arquivo próprio de ícone. Se houver o ícone isolado em alta resolução, ele deve substituir o recorte.
