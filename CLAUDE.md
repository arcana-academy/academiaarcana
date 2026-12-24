@AGENTS.md

# Academia Arcana

Plataforma de estudos em Next.js, React, TypeScript e Supabase. Responder em português do Brasil. A Fundadora decide escopo, prioridades e autorizações.

## Exigem autorização da Fundadora

Commit, push, merge, migração ou qualquer SQL no banco, deploy, exclusão de arquivos ou dados, mudança de permissões, instalação nova, envio do código a serviço externo e qualquer custo. Cada autorização vale só para a etapa em que foi dada.

## Fluxo de cada etapa

1. Conferir o estado real: skill `arcana-continuidade`.
2. Localizar o código e o que a mudança afeta. Com `graphify-out/graph.json` presente e atual, usar `graphify callers`, `importers` e `outline`; sem ele, usar busca no código. O grafo aponta onde olhar, o arquivo confirma.
3. Fazer a menor mudança que resolve tudo, reaproveitando o que existe. Nunca cortar segurança, validação, tratamento de erros, acessibilidade, testes, integridade dos dados nem função aprovada. O plugin Ponytail, quando instalado, segue esta mesma regra.
4. Seguir a skill da área: `arcana-cadernos-editor`, `arcana-banco` ou `arcana-visual`.
5. Validar com `arcana-validacao` e só então relatar.

Mudança pequena de texto ou documentação dispensa o grafo e o navegador.

## Comandos

- `npm run typecheck`
- `npm test`: testes de `scripts/`
- `npm run test:e2e`: Playwright, com configuração fictícia do Supabase
- `npm run test:e2e:login`: telas com login, em um Supabase local descartável (exige Docker aberto)
- `npm run build`
- `graphify extract . --code-only`: refaz o grafo local, sem rede e sem IA

## Relatório ao concluir

Identificador, objetivo, branch, ferramentas e skills usadas, consultas estruturais, simplificações, arquivos criados e modificados, testes, resultados observados, evidências, limitações, riscos, pendências e próxima atividade.

Estados: PASS, FAIL, PARTIAL, BLOCKED e NOT_RUN. PASS exige execução real com o resultado visto. Build concluído não aprova funcionalidade.
