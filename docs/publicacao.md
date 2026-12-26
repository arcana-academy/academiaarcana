# Publicação na Campos Cloud

Endereço oficial: `https://academia-arcana.camposcloud.app`, gratuito e com HTTPS. A Fundadora decidiu não ter domínio próprio por enquanto.

Este roteiro não autoriza publicar. Cada versão exige o GO da Fundadora para aquele commit, e merge não publica.

## Registro

| Data (UTC) | Commit | Resultado |
|---|---|---|
| 26/12/2026 02:29 | `6226ddb` | PASS. Páginas públicas conferidas em computador e celular. Entrada, salvamento e troca de senha conferidos pela Fundadora com a conta dela |
| 26/12/2026 03:21 | `e71c36f` | PARTIAL. Salvamento automático. Código no ar igual ao commit, páginas públicas em computador e celular simulado e pedido de login: PASS. Teste com a conta da Fundadora: NOT_RUN |

Nova publicação ganha uma linha, também quando falhar ou voltar atrás.

## Como está configurada

Conferido por leitura em 26/12/2026.

- Aplicação `academia-arcana`, com hífen. A `academiaarcana`, sem hífen, é antiga e está desligada: não usar.
- Node 24, 1 GB de memória, `npm install --force`, `npm run build` e `npm run start`.
- Sem deploy do GitHub registrado: o código chega por arquivo `.zip`.
- Variáveis: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SITE_URL`, `NEXT_TELEMETRY_DISABLED` e `CONTATO_PRIVACIDADE`. Os valores ficam só no servidor.
- No Supabase, em **Authentication → URL Configuration**, o endereço oficial é o **Site URL** e está em **Redirect URLs**.

## Publicar

API em `https://api.camposcloud.com/v1`, com a credencial fora do repositório e das mensagens. Referência: [documentação da Campos Cloud](https://docs.camposcloud.com/llms.txt).

1. Conferir o commit, os testes dele no GitHub, as variáveis (só os nomes) e se o banco tem o que o código exige.
2. Baixar o que está no ar: `GET /apps/{id}/download`. Guardar o `.zip` e testar se abre.
3. Gerar a versão nova: `git archive --format=zip -o nova.zip <commit>`.
4. Comparar as duas. O envio sobrescreve e cria arquivos, mas **não apaga**. Se um arquivo removido do projeto sobrar no ar, parar: apagar exige autorização própria.
5. Enviar: `POST /apps/{id}/upload`, com o campo `file` e o tipo `application/zip`. Sem o tipo, o envio é recusado com erro 400 e nada muda no ar.
6. Reiniciar: `POST /apps/{id}/restart`. O site é construído de novo nesse momento. Em 26/12/2026 voltou em cerca de 20 segundos.
7. Conferir: páginas públicas, áreas com login pedindo entrada, `src` no ar igual ao do commit e aplicação sem paradas em `GET /apps/{id}/stops`.
8. A Fundadora entra, salva, recarrega e testa a troca de senha.
9. Acrescentar a linha no registro.

## Mudar uma variável

`POST /apps/{id}/update` com `environmentVariables` **substitui a lista inteira**. Ler a lista atual, acrescentar a nova, enviar todas e conferir que as antigas ficaram iguais. Só vale depois de reiniciar.

## Voltar atrás

NOT_RUN: ainda não foi preciso.

1. Enviar a cópia do passo 2, sem as pastas `.next`, `cache`, `.npm` e `node_modules`, ou o `git archive` do commit anterior do registro.
2. Reiniciar e conferir como nos passos 7 e 8.

Arquivos criados pela versão nova continuam no ar, porque o envio não apaga. Se a versão nova mudou o banco, voltar o código não desfaz o banco: decidir antes de publicar.

A cópia feita em uma sessão na nuvem some com ela. Para guardar por mais tempo, usar o commit do registro.

## Pendente antes de divulgar o endereço

- Revisão jurídica do texto de `/privacidade`.
