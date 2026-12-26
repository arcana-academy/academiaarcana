---
name: arcana-editor
description: Use quando for alterar o editor Tiptap, toolbar, formatação, tabelas, imagens, desfazer e refazer, salvamento, conflito entre abas, conteúdo legado ou Documentos Arcanos V2.
---

# Editor de páginas

## 1. Objetivo

Evoluir o editor sem perder nem corromper o texto de quem estuda.

## 2. Condições de ativação

Mudança em `src/components/editor/`, `src/lib/editor/`, `editor-pagina-form.tsx`, `enviar-pagina.ts` ou `salvar-pagina/route.ts`.

## 3. Escopo

Edição, formato do documento, salvamento e imagens da página. Navegação e organização em `arcana-grimorios`; exportação e recuperação em `arcana-backup`.

## 4. Pré-requisitos

Ler `document-format.ts`, `serialization.ts` e `editor-extensions.ts` antes de mudar o formato.

## 5. Fontes de verdade

`editor-extensions.ts` define o esquema usado por editor, leitura e validação. `document-security.ts`, `table-security.ts` e `image-security.ts` definem os limites.

## 6. Procedimento operacional

Regras que não podem quebrar:

| Assunto | Regra |
|---|---|
| Conteúdo | Texto simples (legado) ou `ARCANA_DOCUMENT:2:` mais JSON. Os dois continuam abrindo. Ler e gravar por `document-format.ts` e `serialization.ts` |
| V2 | Documento V2 nunca volta ao formato legado |
| Salvamento | `PUT /grimorios/salvar-pagina`, não Server Action: a identificação da action muda a cada build e quebra abas abertas |
| Salvamento automático | `salvamento-automatico.ts` decide a espera. Usa a mesma função e as mesmas travas do botão, e para em conflito, recusa do servidor, imagem em inserção, cópia recuperada ainda não salva e título vazio |
| Conflito | `expected_updated_at` é comparado com `pages.updated_at`. Só a edição de título ou texto muda `updated_at` |
| Falha ao salvar | O texto digitado permanece na tela e pode ser recuperado |
| Validação | `validarConteudoSalvamento` e as verificações de imagem rodam no servidor, mesmo que a tela já tenha validado |
| Imagens | Bucket privado, lidas por `/grimorios/imagens/...`. A aplicação não substitui nem apaga |

Para incluir uma formatação:

1. Extensão em `editor-extensions.ts`, para editor e leitura terem o mesmo esquema.
2. Lista fechada de valores aceitos, como em `editor-palette.ts` e `editor-typography.ts`.
3. Validação no servidor.
4. Serialização: decidir se cabe no legado ou se exige V2.
5. Controle na toolbar, com nome acessível e estado ativo.
6. Conferir desfazer, refazer, leitura e impressão.

## 7. Restrições

- Não aceitar HTML bruto nem estilo livre. Endereço externo, só no link: `http` ou `https`, validado por `link.ts` na tela e no servidor, aberto por clique. Nada externo é carregado pela página.
- Não aumentar limite de tamanho, nós, profundidade ou imagens sem medir.
- Se a normalização mudaria o conteúdo guardado, recusar e avisar, nunca gravar por cima.

## 8. Critérios de aceitação

Documento antigo e novo abrem iguais, salvar e recarregar devolve o mesmo conteúdo, e a falha preserva o texto.

## 9. Validações obrigatórias

`npm run typecheck`, `npm test`, `npm run test:e2e:login` e, no navegador: digitar, salvar, recarregar e conferir. Regra nova ganha `scripts/test-editor-<assunto>.mjs`.

## 10. Tratamento de erros

Os estados de salvamento são salvo, inválido, sessão, erro, conflito, protegido e imagens pendentes. Cada um tem mensagem própria. Em conflito, nada é gravado por cima.

## 11. Condições de interrupção

- Risco de alterar conteúdo já salvo.
- Mudança de formato sem leitura do anterior.

## 12. Evidências esperadas

Testes do formato, resultado de salvar e recarregar e imagem da tela.

## 13. Formato do relatório final

Modelo de [relatorio.md](../arcana-governance/relatorio.md), com legado e V2 conferidos separadamente.

## 14. Relação com outras Skills

Usa `arcana-backend` para a rota, `arcana-security` para limites, `arcana-accessibility` para a toolbar e `arcana-backup` para recuperação.
