---
name: arcana-frontend
description: Use quando for criar ou alterar página, layout, formulário, componente React, navegação ou estado de tela no Next.js da Academia Arcana.
---

# Frontend

## 1. Objetivo

Entregar telas funcionais, coerentes com as existentes e claras para quem estuda.

## 2. Condições de ativação

Mudança em `.tsx` de `src/app/` ou `src/components/`, ou em navegação e formulários.

## 3. Escopo

Estrutura e comportamento da tela. Aparência em `arcana-design-system`, acesso em `arcana-accessibility`, editor em `arcana-editor`.

## 4. Pré-requisitos

Ler o guia do Next.js instalado para a API que será usada: `node_modules/next/dist/docs/`.

## 5. Fontes de verdade

Telas atuais de `src/app/(portal)/grimorios/` como modelo, `src/app/globals.css` para classes e `package.json` para versões.

## 6. Procedimento operacional

1. Procurar componente pronto. Em `grimorios/`: `breadcrumbs.tsx`, `botao-envio.tsx`, `pagina-acao-form.tsx`, `mover-form.tsx`, `ordenar-form.tsx`, `arquivados-lista.tsx`, `data-local.tsx`.
2. Componente de servidor por padrão. `"use client"` só onde há estado, evento ou API do navegador.
3. No Next.js 16, `params` e `searchParams` são promessas: usar `await`.
4. Página do portal fica em `src/app/(portal)/`, cujo layout exige sessão. A consulta também confere a pessoa: o layout não basta como proteção.
5. Tratar vazio, carregando, erro e sucesso. Lista vazia e falha de consulta têm mensagens diferentes.
6. Botão de envio mostra andamento e evita envio duplo. Sucesso só aparece depois da resposta real do servidor.
7. Textos em português do Brasil: simples, acolhedores, sem pressão. Em erro, dizer o que houve e o que fazer.

## 7. Restrições

- Não mostrar função inexistente como disponível nem dado fictício como real.
- Não perder o texto digitado quando algo falha.
- Não levar chave secreta ou dado de outra pessoa para o navegador.
- Sem biblioteca de componentes nova sem autorização.

## 8. Critérios de aceitação

A tela cumpre a função pelo teclado e pelo toque, em celular e computador, com os quatro estados.

## 9. Validações obrigatórias

`npm run typecheck`, `npm test`, `npm run test:e2e` e, para tela com login, `npm run test:e2e:login`.

## 10. Tratamento de erros

Erro de hidratação: procurar data, hora ou valor aleatório gerado no servidor e no navegador. `data-local.tsx` mostra o padrão para datas.

## 11. Condições de interrupção

A mudança exige regra de negócio, tabela ou identidade visual ainda não decidida.

## 12. Evidências esperadas

Imagem de computador e de celular, e o resultado dos testes.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com as telas alteradas e os estados conferidos.

## 14. Relação com outras Skills

Usa `arcana-backend` para dados, `arcana-design-system` e `arcana-accessibility` para acabamento, `arcana-testing` para validar.
