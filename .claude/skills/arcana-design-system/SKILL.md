---
name: arcana-design-system
description: Use quando for criar ou ajustar CSS, cor, tipografia, ícone, ilustração, animação, marca ou layout responsivo da Academia Arcana.
---

# Design system

## 1. Objetivo

Aplicar a identidade oficial com consistência, sem prejudicar a leitura.

## 2. Condições de ativação

Mudança em `src/app/globals.css`, em classe visual ou na entrada de uma arte.

## 3. Escopo

Cores, tipografia, componentes visuais e responsividade. Flonts tem Skill própria.

## 4. Pré-requisitos

Abrir a tela atual em computador e celular antes de mudar.

## 5. Fontes de verdade

- Em uso: `src/app/globals.css`.
- Direção oficial: AA-BB-002 Brand Book 360° V0.1 (15/12/2026), registrado como aprovado e encerrado em AA-IDV-011. O Brand Book V1.3 é histórico preservado.
- Aprovação do Brand Book não autoriza implementação.

Detalhes em [identidade.md](identidade.md).

## 6. Procedimento operacional

1. Procurar variável e classe existentes antes de criar.
2. Usar a variável pelo papel:

| Papel | Variável em uso |
|---|---|
| Fundo | `--background` #1e1528 |
| Texto | `--foreground` #f3e9d7 |
| Destaque dourado | `--accent` #d4af67 |
| Editor | `--arcana-parchment`, `--arcana-muted`, `--arcana-gold`, `--arcana-plum`, `--arcana-border` |

3. Cor repetida sem variável: ao mexer nela, criar a variável só se a etapa pedir.
4. Montar primeiro para 360 px e conferir em 768 e 1280 px, sem rolagem lateral.
5. Ornamento é discreto e fica fora da área de leitura. Ordem: conhecimento, academia, mistério, magia, ornamentação.
6. Arte só entra com o arquivo oficial, conferido pelo SHA-256, com texto alternativo e tamanho adequado.

## 7. Restrições

- Função antes do acabamento.
- Mudar paleta, fonte ou marca é decisão da Fundadora. A paleta em uso difere da oficial: não "corrigir" por conta própria.
- Não gerar, redesenhar, recolorir nem recortar brasão, lettering ou logotipo.
- Fonte nova só com licença conferida e autorização. A atual é Georgia, serif.
- Sem neon, brilho metálico, 3D plástico ou textura sob o texto.

## 8. Critérios de aceitação

A tela usa o que já existe, cabe nos três tamanhos e mantém a leitura confortável.

## 9. Validações obrigatórias

`npm run test:e2e` e conferência visual em 360, 768 e 1280 px. Contraste conforme `arcana-accessibility`.

## 10. Tratamento de erros

Estilo que vaza para outra tela: restringir a classe à área. O CSS é único, então procurar todos os usos antes de alterar uma classe.

## 11. Condições de interrupção

- Arte oficial ausente ou com SHA-256 diferente: deixar o espaço sem imagem e registrar.
- Conflito entre a tela em uso e o Brand Book que afete a identidade.

## 12. Evidências esperadas

Imagem de computador e de celular, antes e depois.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com variáveis usadas ou criadas.

## 14. Relação com outras Skills

Complementa `arcana-frontend`. Encaminha o mascote para `arcana-flonts` e o contraste para `arcana-accessibility`.
