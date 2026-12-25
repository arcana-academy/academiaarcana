---
name: arcana-accessibility
description: Use quando for criar ou revisar tela, formulário, toolbar, menu, tabela, imagem ou animação quanto a teclado, foco, contraste, semântica, leitor de tela, zoom e toque.
---

# Acessibilidade

## 1. Objetivo

Permitir que qualquer pessoa use todas as funções. Meta: WCAG 2.2, nível AA.

## 2. Condições de ativação

Toda tela nova ou alterada e toda queixa de leitura, foco ou navegação.

## 3. Escopo

Semântica, teclado, foco, contraste, zoom, toque e movimento.

## 4. Pré-requisitos

Tela aberta no navegador, com sessão quando necessário.

## 5. Fontes de verdade

WCAG 2.2 do W3C. Exemplos em uso: foco em `src/app/globals.css` e testes em `tests/e2e/rotas-publicas.spec.ts`.

## 6. Procedimento operacional

1. Estrutura: um `h1`, títulos em ordem, regiões e `lang="pt-BR"`.
2. Elemento nativo antes de ARIA: `button` para ação, `a` para navegação.
3. Cada campo com rótulo visível, e o erro ligado a ele e anunciado.
4. Percorrer a tela só com o teclado: ordem lógica, foco visível, nada preso. Ao fechar menu ou diálogo, o foco volta a quem abriu.
5. Medir contraste: 4,5:1 no texto comum, 3:1 no texto grande e nas partes necessárias de controles.
6. Zoom de 200% e largura de 320 px sem perder função nem rolar de lado. Tabela larga rola dentro da própria área.
7. Alvo de toque de pelo menos 24 por 24 px.
8. Respeitar `prefers-reduced-motion`.
9. Imagem que informa tem texto alternativo; a decorativa tem `alt=""`.

## 7. Restrições

- Cor nunca é o único aviso.
- Não remover o contorno de foco sem outro equivalente.
- Não declarar conformidade WCAG: teste automático e leitura do código não bastam para isso.

## 8. Critérios de aceitação

Todas as ações da tela funcionam pelo teclado, com nome acessível, contraste e foco conferidos.

## 9. Validações obrigatórias

`npm run test:e2e`, localizando por `getByRole` e `getByLabel`, e percurso manual pelo teclado. Tela ou janela nova entra em `acessibilidade.spec.ts`, de `tests/e2e/` ou `tests/login/`; ela não mede contraste sobre degradê, que continua manual. Leitor de tela: registrar PASS só se foi usado.

## 10. Tratamento de erros

Falha encontrada em tela fora da etapa: registrar, sem ampliar a mudança.

## 11. Condições de interrupção

A correção exige mudar cor da identidade: levar a opção com o contraste medido à Fundadora.

## 12. Evidências esperadas

Valores de contraste, larguras testadas e percurso do teclado.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), separando automático, manual e NOT_RUN.

## 14. Relação com outras Skills

Acompanha `arcana-frontend` e `arcana-design-system`. Os testes seguem `arcana-testing`.
