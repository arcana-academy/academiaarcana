# Exclusão de conta a pedido

Roteiro para quem administra a Academia atender ao que a página `/privacidade` promete. Escrito em 26/12/2026 a partir de `database/sql/` e da documentação do Supabase. Ensaiado em 26/12/2026 com uma conta fictícia: **PASS**. Os nomes dos menus podem mudar.

A exclusão é definitiva. Cada uma exige a decisão da Fundadora para aquela conta, e nenhum agente a executa sem autorização própria.

## 1. Confirmar quem pede

1. O pedido precisa vir do e-mail da própria conta. Se veio de outro, pedir que a pessoa escreva pelo e-mail cadastrado.
2. Responder para esse e-mail e esperar a confirmação. O remetente de uma mensagem pode ser falsificado; a resposta só chega a quem controla a caixa.
3. Nunca pedir a senha nem foto de documento.
4. Se a pessoa não tem mais acesso ao e-mail, parar e avaliar o caso. Não excluir por suposição.

Mensagem sugerida:

> Recebemos o pedido para excluir a sua conta na Academia Arcana. Serão apagados o perfil, os grimórios, os cadernos, os capítulos, as páginas, as versões anteriores e as imagens. Não é possível desfazer. Se quiser guardar algo, entre na conta e baixe a cópia de cada caderno antes. Para continuar, responda a esta mensagem com "Confirmo a exclusão".

Prazo: a meta sugerida é concluir em até 15 dias. A Fundadora confirma, com apoio jurídico.

## 2. Encontrar a conta

1. No painel do Supabase, conferir o nome do projeto.
2. Abrir **Authentication → Users** e buscar o e-mail inteiro.
3. Comparar o e-mail letra por letra e copiar o **UID**. É ele que identifica a pasta das imagens.

Nenhuma conta com esse e-mail: responder isso à pessoa e encerrar.

## 3. Apagar as imagens primeiro

O Supabase recusa excluir uma conta que ainda é dona de arquivos.

1. Abrir **Storage → Files → `page-images`**.
2. Achar a pasta com nome **igual ao UID**, do começo ao fim. Sem pasta, a conta não tem imagens: ir para o passo 4.
3. Apagar essa pasta inteira, e nenhuma outra.
4. Atualizar a tela e conferir que ela sumiu.

Nunca apagar imagens por SQL: some o registro, e o arquivo continua guardado.

## 4. Apagar a conta

1. Voltar a **Authentication → Users** e abrir a conta com o mesmo UID.
2. Conferir o e-mail e o UID mais uma vez.
3. Escolher **Delete user** e confirmar.

O banco apaga junto o perfil, os grimórios, os cadernos, os capítulos, as páginas e as versões anteriores.

Se aparecer erro, restou alguma imagem: repetir o passo 3. Se continuar, parar e registrar a mensagem, sem os dados da pessoa.

## 5. Conferir

- [ ] A busca pelo e-mail em **Authentication → Users** não encontra a conta.
- [ ] A pasta com o UID não existe em `page-images`.
- [ ] Cópias que a administração tenha baixado dessa conta também foram apagadas.

Quem estava com o site aberto pode continuar conectado até o acesso vencer, em geral em até 1 hora. O conteúdo já não existe.

## 6. Responder e registrar

> A sua conta na Academia Arcana foi excluída em [data], com os textos e as imagens. Se tiver dúvida, responda a esta mensagem.

Guardar, **fora deste repositório, que é público**, só a data do pedido, a data da exclusão e o UID.

## O que pode restar

| Onde | O que fazer |
|---|---|
| Cópias do banco | No plano gratuito, o Supabase não faz cópia diária. Nos pagos, elas vencem sozinhas (7 dias no Pro). Se uma cópia antiga for restaurada, repetir a exclusão das contas registradas no passo 6 |
| Registros técnicos de acesso do Supabase | Podem guardar e-mail e IP por um tempo. Prazo UNVERIFIED: conferir no plano em uso |
| Mensagens trocadas com a pessoa | A Fundadora decide por quanto tempo guardar como prova do atendimento |

## Ensaios

| Data (UTC) | Resultado |
|---|---|
| 26/12/2026 | PASS. A Fundadora seguiu o roteiro no painel, e as telas bateram do começo ao fim. A conta fictícia deixou de entrar, e só restou a pasta de imagens da conta dela. Contagem das tabelas, por leitura: uma conta, e as mesmas quantidades de grimórios, cadernos, capítulos, páginas e versões de antes do ensaio |

O ensaio não cobriu a troca de mensagens com a pessoa nem a restauração de uma cópia do banco: NOT_RUN.

Repetir com uma conta fictícia, criada só para isso, com um caderno e uma imagem, quando o painel ou o banco mudar.

## Fontes

- [Excluir usuários](https://supabase.com/docs/guides/auth/managing-user-data): a recusa quando há arquivos e a validade do acesso já aberto.
- [Arquivos e SQL](https://supabase.com/docs/guides/storage/uploads/faq): por que não apagar imagens por SQL.
- [Cópias do banco](https://supabase.com/docs/guides/platform/backups): prazos por plano e o que elas não incluem.
- `database/sql/001` a `004` e `011`: o que é apagado junto com a conta. `006`: pasta das imagens.
