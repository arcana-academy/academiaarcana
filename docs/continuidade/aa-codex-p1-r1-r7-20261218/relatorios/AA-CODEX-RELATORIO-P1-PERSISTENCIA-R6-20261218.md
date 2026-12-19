# AA-CODEX-MISSAO-001 — Continuidade P1 · Correlação da resposta CAS na persistência (R6)

**Data de referência:** 18/12/2026  
**Autoridade:** Fundadora da Academia Arcana  
**Estado:** `PARTIAL`, correção local isolada `READY_FOR_REVIEW`, sistema `DRAFT/NO-GO`  
**Repositório:** `arcana-academy/academiaarcana`  
**Base `main` verificada:** `be8eae27156536898be6a60376747f39627c1a5b` (branch protegida)  
**Custo incremental pago:** R$ 0,00

## 1. Estado e proveniência

- `codespaces-43e5eb` e `DESKTOP-71IV4IB`: offline. Os três worktrees originais e as dependências completas não estavam acessíveis. Nenhum comando foi executado nesses ambientes.
- O arquivo oficial `src/infrastructure/supabase/workspace/page-repository.ts` foi lido via conector GitHub e reconstruído byte a byte em ambiente isolado. **`git hash-object` da cópia original:** `f1b8d2757c922e104adc990828ffab5d0f9c44b5`, idêntico ao blob GitHub do arquivo.
- Os cinco patches anteriores foram preservados; o incremento **06** é independente no nível de arquivo (somente `page-repository.ts` e novo arquivo de teste), mas pertence à mesma linha P1 de proteção de rascunhos.
- Nenhuma credencial, chamada ao Supabase, alteração remota, commit, push, merge, deploy, migração ou instalação de dependência ocorreu.

## 2. Achado ACH-CAS-05 — resposta de UPDATE aceita sem correlação e versão verificável

O método `updateIfRevision` aplicava UPDATE condicional (`id`, `revision`), mas `readSingleUpdatedRow` aceitava qualquer registro único retornado. Quando a resposta era sintética e continha um `id` diferente, revisão ausente, negativa, inferior à esperada ou fracionária, o método devolvia `status: "updated"` com a suposta página salva. Isso **não comprova** comportamento indevido do Supabase em produção; representa uma falha de validação no limite de persistência.

**Correção candidata:** exigir que o único registro retornado tenha `id === requestedPageId` e uma revisão inteira, segura, não negativa e não inferior à versão esperada. Resposta vazia continua significando conflito CAS; a atualização não é reenviada automaticamente. Uma revisão igual à esperada é tolerada para escritas sem mudança de conteúdo.

**Arquivos incrementais:**
- `src/infrastructure/supabase/workspace/page-repository.ts` — validação fail-closed do retorno.
- `src/infrastructure/supabase/workspace/page-repository.cas-response.test.ts` — oito regressões candidatas para Vitest, sintaxe verificada, execução oficial `NOT_RUN`.

## 3. Verificações efetivamente executadas

| Verificação | Resultado | Evidência / limitação |
|---|---|---|
| Testes Node contra arquivo original exato | **5 PASS / 5 FAIL (10)** | `tests/r6-baseline.log`. Cinco falhas esperadas reproduzem o achado. |
| Mesmos dez testes Node com patch R6 | **10/10 PASS** | `tests/r6-candidate.log`. Mesmo módulo TypeScript real, `--experimental-strip-types`, cliente Supabase sintético. |
| Regressões combinadas R5 + R6 | **19/19 PASS** | `tests/r5-r6-combined.log`. Testes dos módulos do store e repositório, sem serviços reais. |
| TypeScript do módulo `page-repository.ts` isolado | **PASS** | `tests/r6-tsc-isolated.log`. Contratos de domínio sintéticos: NÃO é o typecheck geral do projeto. |
| Transpilação de sintaxe dos testes Vitest candidatos | **PASS / zero diagnósticos de sintaxe** | Não executou Vitest. |
| `git apply --check`, apply, comparação byte a byte, `git apply -R` | **PASS** | Patch 06 aplicado e revertido em cópia descartável do arquivo exato, sem diferenças residuais. |
| React/Vitest real, testes reais Supabase, lint, build, E2E, QA geral | **NOT_RUN** | Sem ambiente integrado autorizado acessível. |

O teste Node usa simulações de respostas de consulta. Não executa SQL, RLS, triggers ou autenticação reais.

## 4. Dependência/risco residual de integração

A nova validação lança uma exceção quando a resposta de UPDATE não é confiável. O `PageEditor` existente trata rejeições genéricas como `error`, enquanto os patches 03–04 preservam como `unconfirmed` uma resposta retornada porém não correlacionada. Essa **diferença semântica deve ser reconciliada** antes de incorporar R6: um erro de transporte ou de resposta pode não provar que a gravação foi rejeitada. É necessário garantir que não ocorram confirmações falsas nem repetição automática de gravações potencialmente consumadas. Nenhuma homologação ou recomendação de aplicação imediata em produção é emitida.

## 5. Aplicação futura e rollback

1. Verificar acesso ao ambiente aprovado, `HEAD`, `git status`, alterações locais, três worktrees, CV-01 a CV-06 e ACH-013 em modo somente leitura. Não atualizar ou modificar worktrees sem reconciliação.
2. Conferir hashes da base real; aplicar os incrementos 01–05 apenas após reconciliação do material já presente. O patch **06** é independente desses cinco, mas exige revisão da transição `error`/`unconfirmed` antes de integração.
3. Em cópia controlada, fazer `git apply --check` e testes oficiais de repositório, UI e regressão, sem credenciais reais e sem efeitos externos não autorizados.
4. Reverter o lote 06 com `git apply -R` somente após conferir que não há alterações independentes nos arquivos afetados.

## 6. Bloqueios preservados

- `#536 P0 OPEN` institucionalmente (ainda que GitHub marque closed); `#594/#595 OPEN/STOP`; `#534/#535/#537 OPEN`; `ACH-013 OPEN/HOLD`.
- `AA-011 HOLD`, `TAR-17 BLOCKED`, `APR-07` conforme registro, `EMG-04 HOLD`, `EMG-05 UNVERIFIED`, `REC-01 PARTIAL`, `R03 NOT_RUN` e REM-08.7 aberta sem homologação.
- `STOP/HOLD/NOT_RUN/NO-GO/DRAFT/NO-GO` globais; QA oficial `NOT_RUN`.

**Próxima atividade elegível:** conciliar no editor a semântica de erro/resultado incerto com a validação da camada de persistência em um conjunto completo de arquivos, preservar as alterações locais e executar os testes oficiais quando o ambiente controlado estiver disponível. Nenhum issue foi encerrado.
