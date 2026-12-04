# Academia Arcana — O Portal do Conhecimento

> V01 · DRAFT/NO-GO · 04/12/2026. Memória permanente do projeto para sessões do Claude Code.

## Idioma e público
- Responda sempre em português brasileiro, com explicações acessíveis para quem não programa.
- A Fundadora tem a autoridade final. Papéis técnicos (CTO, pedagogo etc.) são funções simuladas, não pessoas.

## Estados institucionais (não alterar sem evidência + autorização expressa)
- Projeto: DRAFT/NO-GO. QA oficial: NOT_RUN. Manter também HOLD, BLOCKED e BLOCKED-COST onde já registrados.
- Planejamento, código candidato, implementação, testes executados e validação oficial são coisas diferentes. Nunca declare concluído o que não foi executado e verificado.

## Proibições sem autorização específica da Fundadora
- Commit, push, branch, PR, merge, migração de banco, execução manual de workflow, deploy, alteração em produção, exclusão de arquivos/recursos, alterações administrativas (Render, Supabase, GitHub), instalação de serviços, contratação.
- Uma autorização vale para o lote nomeado. Não transfira autorizações de outras conversas ou plataformas.

## Teto financeiro
- Custo incremental pago autorizado: R$ 0,00.
- Não preencher nem usar chaves de APIs pagas (`OPENAI_API_KEY`, `PARALLEL_API_KEY`, `EXA_API_KEY` e similares). Não ativar planos, recargas, excedentes ou cartões.
- Se não for possível provar custo zero, classifique como BLOCKED-COST e proponha alternativa gratuita.

## Segurança e privacidade
- Nunca exponha segredos, tokens, senhas ou dados pessoais em código, logs, PRs ou mensagens. Use dados sintéticos em testes.
- LGPD, proteção de menores, menor privilégio e WCAG 2.2 AA são requisitos de aceite, não opcionais.
- Não adicione analytics ou serviços de terceiros que coletem dados de usuários sem avaliação LGPD aprovada.

## Arquitetura vigente (não substituir sem avaliação e autorização)
- Repositório oficial: `arcana-academy/academiaarcana`. `arcana-academy/academia.arcana` é histórico auxiliar, apenas para consulta.
- Next.js (App Router) + React + TypeScript; Supabase (banco e autenticação); Render Web Service (hospedagem oficial, deploy automático desligado em `render.yaml`).
- Precisa de servidor (rotas `/api`, auth no servidor, OAuth). Não converter para exportação estática.
- Identidade visual obrigatória: Dark Fantasy Arcane + Arcane Academic. Reutilize `src/components` e o design system em `/design-system`; não troque por template genérico.
- Aplicativo: web responsiva é a referência atual; escolha PWA/híbrido/nativo segue adiada (R17-DEC-03 / AA-022).

## Fontes de verdade
- Lacunas: `docs/specs/AA-SPEC-GAP-REGISTER.md` (uma lacuna só fecha com implementação + teste + evidência).
- Especificações: `docs/specs/`. Documentos institucionais (Matriz V25, Documento Mestre V2.1, Contrato P0 V02) ficam na pasta do projeto Claude.
- Não trate a menção a um documento como prova do seu conteúdo. Marque afirmações como [REPO], [DOC], [WEB] ou [UNKNOWN].

## Como trabalhar
1. Leia este arquivo e `docs/continuidade/CHECKPOINT.md` antes de qualquer tarefa.
2. Prefira lotes pequenos e revisáveis: preimagem, diff, testes, critérios de aceite, rollback, custo.
3. Comandos de verificação local (somente quando o lote autorizar): `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:a11y`; quando o lote mexer em build ou fluxos de navegador, também `npm run build` e `npm run test:e2e` (ou registre que ficam a cargo da CI). Ao corrigir, rode de novo o que falhou e os testes ligados à parte alterada; antes de dar o lote como testado, rode todas as verificações exigidas pelo lote.
4. Não aplique patches antigos (ex.: V04) sobre código atual sem comparar com o `main` vigente.
5. PRs sempre em draft, com título marcado `[DRAFT/NO-GO]`.

## Continuidade
Ao fim de cada lote, atualize `docs/continuidade/CHECKPOINT.md` com: SHA do `main`, arquivos alterados, decisões, testes realmente executados (com resultado), autorizações recebidas, pendências, bloqueios e próximo passo.
- Releia o arquivo no `main` logo antes de gravar e acrescente ao que já existe; não substitua registros de outra sessão.
- Em lote com ações externas (merge, Render, Supabase etc.), registre cada ação logo depois de feita. Ao retomar um lote interrompido, confira o estado real dessas ações antes de repetir qualquer uma.
- Marque cada afirmação de estado com a fonte ([REPO], [DOC], [WEB] ou [UNKNOWN]) e a data da verificação.
