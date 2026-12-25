---
name: arcana-architecture
description: Use quando for criar um módulo, mover responsabilidades, incluir dependência, mudar contrato entre partes ou decidir onde um código novo deve ficar na Academia Arcana.
---

# Arquitetura

## 1. Objetivo

Preservar a arquitetura existente e fazer módulos novos caberem nela.

## 2. Condições de ativação

- Módulo ou rota de primeiro nível.
- Biblioteca nova ou troca de versão.
- Mudança em formato de dados, rota de API ou assinatura usada por vários arquivos.

## 3. Escopo

Organização do código, contratos e compatibilidade. Regras de negócio ficam em `arcana-backend` e telas em `arcana-frontend`.

## 4. Pré-requisitos

Localizar quem usa o que será alterado. Com `graphify-out/graph.json` atual: `graphify callers`, `importers` e `outline`. Sem ele, busca no código. O grafo aponta, o arquivo confirma.

## 5. Fontes de verdade

- Código da main.
- `package.json` para versões. Guias em `node_modules/next/dist/docs/`, como pede o `AGENTS.md`.
- O Documento Mestre V2.1 descreve camadas e pastas de um repositório anterior. Serve de histórico, não descreve este código.

## 6. Procedimento operacional

Mapa atual:

| Lugar | Papel |
|---|---|
| `src/app/(portal)/` | Área com login: `academia`, `grimorios`, `perfil` |
| `src/app/auth/`, `login`, `cadastro`, `recuperar-senha`, `redefinir-senha` | Conta |
| `src/components/editor/` | Editor Tiptap |
| `src/lib/` | Regras puras, sem React nem banco, com teste em `scripts/` |
| `src/lib/supabase/` | Clientes e configuração |
| `src/proxy.ts` | Renova a sessão. No Next.js 16 substitui o antigo middleware |
| `database/sql/` | Registro do banco |

1. Reaproveitar função, componente e tabela existentes antes de criar.
2. Regra pura em `src/lib/`; consulta e ação junto da rota que as usa; componente compartilhado só quando houver o segundo uso.
3. Mudança de contrato mantém o formato antigo legível ou traz a conversão testada.
4. Dependência nova: justificar por que o projeto não resolve sem ela, conferir licença, manutenção e tamanho, e pedir autorização.

## 7. Restrições

- Monólito Next.js com Supabase. Não criar microserviço, segundo backend ou camada nova sem decisão da Fundadora.
- Não recriar base nem reescrever módulo que funciona.
- Não trazer pastas ou tabelas do repositório anterior só porque um documento as cita.

## 8. Critérios de aceitação

A mudança é a menor que resolve tudo, sem duplicar responsabilidade nem quebrar quem já usava o contrato.

## 9. Validações obrigatórias

`npm run typecheck` e `npm test`; mudança de rota ou dependência pede também `npm run build`.

## 10. Tratamento de erros

Quebra em cadeia após mudar um contrato: voltar ao contrato antigo e introduzir o novo ao lado.

## 11. Condições de interrupção

- Decisão estrutural difícil de desfazer.
- Dependência ou serviço sem autorização.

## 12. Evidências esperadas

Lista de quem usa o contrato alterado e o resultado das verificações.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com a decisão, as alternativas e o motivo.

## 14. Relação com outras Skills

Orienta `arcana-frontend`, `arcana-backend` e `arcana-supabase`. Decisões vão para `arcana-documentation`.
