---
name: arcana-testing
description: Use quando uma mudança for ser relatada como pronta, enviada ou unida, ou quando for preciso escolher, escrever ou repetir testes, typecheck, build ou Playwright na Academia Arcana.
---

# Testes e validação

## 1. Objetivo

Comprovar com execução real que a mudança funciona e não quebrou o resto.

## 2. Condições de ativação

Antes de relatar, enviar ou unir qualquer mudança, e ao criar regra nova.

## 3. Escopo

Escolha, escrita e execução das verificações. Investigação da causa em `arcana-debugging`.

## 4. Pré-requisitos

Node 24 e dependências instaladas por `npm ci`. Docker para telas com login.

## 5. Fontes de verdade

`package.json` para os comandos, `playwright.config.ts` e `playwright.login.config.ts` para o navegador.

## 6. Procedimento operacional

| Mudança | Verificações |
|---|---|
| Texto ou documentação | Reler o resultado |
| Skill ou `CLAUDE.md` | `npm test`, que inclui `scripts/test-skills.mjs` |
| Regra em `src/lib/` | `npm run typecheck`, `npm test` |
| Tela, rota ou estilo | As anteriores e `npm run test:e2e` |
| Editor, salvamento, sessão ou banco | Todas, mais `npm run test:e2e:login` |

Validação incremental:

1. Durante o trabalho, rodar só o teste do que mudou.
2. Antes de relatar, enviar ou unir, rodar a linha inteira da tabela.
3. Reaproveitar um PASS só se código, dependências e ambiente forem os mesmos, citando o commit. Mudou um deles, rodar de novo.
4. Branch atrás da main: validar também a junção das duas.
5. Verificações independentes podem rodar juntas, em cópias separadas: o build e `npm run test:e2e` usam a mesma pasta `.next`.

Teste isolado: `node --import ./scripts/editor-test-resolver.mjs scripts/test-<assunto>.mjs`. Sem o `--import`, vários falham por não achar o módulo.

Playwright:

- Testes em `tests/e2e/`, nos tamanhos computador e celular.
- `npm run test:e2e` faz um build com Supabase fictício e abre a porta 3100. Depois dele, a pasta `.next` está com essa configuração: rodar `npm run build` antes de `npm start`.
- O que precisa de sessão fica em `tests/login/`. `npm run test:e2e:login` sobe um Supabase local com os SQL de `database/sql/`, cria contas fictícias, testa e apaga tudo.
- Na nuvem, se as imagens do Supabase não baixarem, usar `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io`.
- Localizar pelo que a pessoa vê: `getByRole`, `getByLabel`. Esperar pelo resultado, sem tempo fixo.
- Teste novo precisa falhar quando a função quebra: conferir uma vez.

## 7. Restrições

- PASS é o resultado visto nesta versão do código. O que não rodou é NOT_RUN.
- Build concluído não aprova funcionalidade.
- Os testes nunca usam o banco real, conta real ou senha real. `reuseExistingServer` continua `false` por isso.
- Não afrouxar, pular nem apagar teste para passar.

## 8. Critérios de aceitação

Todas as verificações da linha correspondente foram executadas e vistas.

## 9. Validações obrigatórias

`git diff` e `git status`: só os arquivos da etapa, nenhum segredo, relatório ou cache.

## 10. Tratamento de erros

Achar a causa antes de mexer. Repetir primeiro só o que falhou. Sem Docker, registrar NOT_RUN em vez de simular aprovação.

## 11. Condições de interrupção

- Teste que exigiria dados reais.
- Falha anterior à mudança: registrar e informar, sem esconder.

## 12. Evidências esperadas

Comando, saída resumida e quantidade de testes, com o lugar: nuvem, Windows ou Chrome da Fundadora.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com uma linha por verificação.

## 14. Relação com outras Skills

Encerra o trabalho de todas as Skills técnicas. Falhas vão para `arcana-debugging`.
