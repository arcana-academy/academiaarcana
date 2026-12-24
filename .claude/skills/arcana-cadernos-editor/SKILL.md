---
name: arcana-cadernos-editor
description: Use when changing Grimórios, Cadernos, Capítulos, Páginas, the Tiptap editor, page saving, images, tables, search, ordering, archiving, moving, versions or reading and printing in Academia Arcana.
---

# Cadernos e editor

Hierarquia: grimório > caderno > capítulo > página. Rotas em `src/app/(portal)/grimorios/`, regras puras em `src/lib/`, editor em `src/components/editor/` e `src/lib/editor/`.

## Regras que não podem quebrar

| Assunto | Regra |
|---|---|
| Conteúdo | Texto simples (legado) ou `ARCANA_DOCUMENT:2:` mais JSON. Os dois continuam abrindo. Ler e gravar por `document-format.ts` e `serialization.ts`. |
| Salvamento | `PUT /grimorios/salvar-pagina`, não Server Action: a identificação da action muda a cada build e quebra abas abertas. |
| Conflito | `expected_updated_at` é comparado com `pages.updated_at`. Só a edição de título ou texto pode mudar `updated_at`; ordem, por exemplo, fica no item pai. |
| Falha ao salvar | O texto digitado permanece na tela e pode ser recuperado. |
| Validação | `validarConteudoSalvamento` e as verificações de imagem rodam no servidor, também quando a tela já validou. |
| Imagens | Bucket privado, lidas por `/grimorios/imagens/...`. A aplicação não substitui nem apaga imagem. |
| Exclusão | A aplicação arquiva (`archived_at`), não apaga. |

## Ao criar uma lista ou consulta

- Filtrar por `user_id` mesmo com a segurança por linha ativa.
- Excluir arquivados do próprio item e de todos os níveis acima que tenham `archived_at`.
- O Supabase devolve no máximo 1000 linhas: paginar como em `sequencia-paginas.ts`.
- Páginas e capítulos na ordem da pessoa: `carregarSequencia` e `carregarSequenciaCapitulos`.
- Diferenciar lista vazia de falha na consulta.

## Ao criar uma ação

Seguir `arquivar-actions.ts`: validar UUIDs, `getUser()`, filtro por pai e por `user_id`, `.select("id").maybeSingle()` para confirmar que algo mudou, `revalidatePath` e aviso de falha na tela. Repetir o envio não pode causar dano.

## Testes

Cada regra pura nova ganha um `scripts/test-<assunto>.mjs`. Mudança no editor também exige digitar, salvar, recarregar e conferir no navegador.
