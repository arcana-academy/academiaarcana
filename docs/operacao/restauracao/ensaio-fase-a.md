# Ensaio de restauração — Fase A (só estrutura, sem dados)

**Lacuna:** `GAP-F6-13` · **Lote:** Etapa 5, L5 · **Preparado em:** 19/12/2026 · **Estado:** PREPARADO, **NÃO EXECUTADO**

## Para que serve

Hoje existe um plano de cópia de segurança do banco, mas **ninguém nunca testou se dá para restaurar**. A Fase A testa a parte mais segura:

1. copia **só a estrutura** do banco de produção (tabelas, regras de acesso, funções), **sem nenhum dado de pessoa**;
2. monta essa estrutura num banco descartável, que existe só durante o teste, dentro do GitHub;
3. roda os testes de banco do projeto contra ela;
4. compara com o que o repositório diz que deveria existir;
5. mede quanto tempo tudo levou (o "RTO estrutural").

A meta aprovada pela Fundadora em 18/12/2026 é RPO de 7 dias e RTO de 1 dia útil.

**Custo:** R$ 0,00. O GitHub Actions é gratuito para repositório público, e o Supabase local roda dentro do próprio teste.

## O que já está pronto (e o que não está)

| Peça | Arquivo | Estado |
| --- | --- | --- |
| Comando que cria o usuário só de leitura | `docs/operacao/restauracao/aa_restore_leitura.sql` | pronto; testado em PostgreSQL 16 local, **menos** a permissão `MAINTAIN` (ver "Limites") |
| Automação do ensaio | `.github/workflows/restore-drill-schema.yml` | pronta; **nunca rodou** |
| Teste dos dois arquivos | `tests/infrastructure/restore-drill-phase-a.test.ts` | roda no `npm test` |

A automação só pode ser acionada **depois que o arquivo chegar ao `main`**. Isso depende do merge da PR #964, que tem autorização própria.

## Passo a passo (cada passo só com o seu sim)

### Passo 1 — gerar a senha

1. No seu gerenciador de senhas, gere uma senha **só com letras e números**, com **32 caracteres ou mais**. Evite símbolos: eles atrapalham o endereço de conexão.
2. Guarde-a lá com o nome "Supabase aa_restore_leitura".
3. **Nunca** cole essa senha no chat, em issue, em PR, em e-mail ou em commit.

### Passo 2 — criar o usuário no Supabase

1. Abra o painel do Supabase, no projeto da Academia Arcana, e vá em **SQL Editor**, depois **New query**.
2. Copie o conteúdo de `aa_restore_leitura.sql` **até a seção "CONFERÊNCIA"**, inclusive.
3. Troque `TROQUE_PELA_SENHA_GERADA` pela senha do Passo 1 e clique em **Run**.
4. Confira o resultado:
   - na primeira tabela, `rolsuper = false` e `rolbypassrls = false`;
   - na segunda, `tabelas_com_leitura_de_conteudo = 0`.
5. Apague a senha do editor e **não salve** a consulta como snippet.

O que esse usuário pode fazer:
- entrar no banco por no máximo 2 conexões, até 31/01/2027;
- ver a estrutura.

O que ele **não** pode fazer:
- ler o conteúdo das tabelas;
- gravar ou apagar nada.

### Passo 3 — montar o endereço de conexão

1. No painel, clique em **Connect** e escolha **Session pooler**. O GitHub não alcança a conexão direta, que só funciona por IPv6.
2. O endereço tem o formato `postgresql://postgres.<código-do-projeto>:[YOUR-PASSWORD]@<servidor-do-pooler>:5432/postgres`.
3. Troque `postgres.` por `aa_restore_leitura.` (mantendo o código do projeto) e `[YOUR-PASSWORD]` pela senha do Passo 1.

### Passo 4 — guardar o endereço no GitHub como segredo

1. No GitHub, abra o repositório `arcana-academy/academiaarcana`.
2. Vá em **Settings**, depois **Secrets and variables**, depois **Actions**, depois **New repository secret**.
3. Nome: `SUPABASE_RESTORE_READONLY_DB_URL`. Valor: o endereço do Passo 3. Salve.

O GitHub esconde esse valor nos registros. A automação confere se ele é mesmo do usuário `aa_restore_leitura` e se recusa a rodar com outro.

### Passo 5 — rodar o ensaio (só depois do merge e com seu sim)

1. Abra **Actions**, escolha **Academia Arcana Restore Drill (Fase A, schema only)** e clique em **Run workflow**.
2. No campo de confirmação, digite `ENSAIO-SO-ESTRUTURA` e clique em **Run workflow**.
3. Ao terminar, abra a execução. O resumo mostra:
   - os tempos;
   - os erros de restauração;
   - quais testes passaram;
   - a diferença entre produção e repositório, só com nomes de objetos.

### Passo 6 — desligar o acesso no mesmo dia

1. No SQL Editor, rode `alter role aa_restore_leitura nologin;`. O usuário continua existindo, mas não entra mais.
2. Se não houver novo ensaio previsto, apague também o segredo no GitHub (Passo 4, botão **Remove**).

### Passo 7 — registrar

Registre no `docs/continuidade/CHECKPOINT.md` e na issue do GAP-F6-13:
- a data;
- o número da execução;
- os tempos;
- os testes que passaram e os que falharam;
- se o acesso foi desligado.

Não registre a senha nem o endereço de conexão.

## O que esperar do resultado

- **Testes que falham não são, por si só, problema do ensaio.** Eles mostram onde produção e repositório diferem.
  - Exemplo conhecido: o teste `feedback_fk_cascade_p0.test.sql` deve **falhar** enquanto a correção da #588 não for aplicada em produção.
  - Isso confirma, por outro caminho, a leitura de 18/12/2026.
- **Diferenças de nomes** entre produção e repositório também são esperadas, porque as migrações de produção foram aplicadas com outros números (ver `CHECKPOINT.md`, 18/12 e 19/12).
- O ensaio é **reprovado** se:
  - a cópia não puder ser feita;
  - a cópia trouxer qualquer linha de dados;
  - a restauração tiver erros que não sejam "o objeto já existe".

## Limites e riscos conhecidos

- [UNKNOWN] **Permissão `MAINTAIN`.** Ela só existe no PostgreSQL 17 (a versão de produção), por isso não foi testada aqui. O `pg_dump` precisa "travar para leitura" cada tabela; no PostgreSQL 16 isso exigiria permissão de ler o conteúdo, e o arquivo **não** dá essa permissão. Se a `MAINTAIN` não bastar, o ensaio falha no começo, sem ler dados. Nesse caso, a decisão sobre outra permissão volta para a Fundadora.
- [UNKNOWN] **Entrada pelo pooler.** Não foi confirmado que o pooler de sessão aceita um usuário criado à mão no formato `aa_restore_leitura.<código-do-projeto>`. Se não aceitar, a cópia falha com erro de autenticação, sem efeito no banco.
- **Logs públicos.** O repositório é público, e os registros do GitHub Actions também. A automação nunca imprime a cópia; o resumo mostra só contagens, tempos e nomes de objetos (que já estão no repositório).
- **Quem tem acesso de escrita ao repositório** poderia, em tese, escrever outro workflow que use o segredo. O dano máximo é ver a estrutura do banco, não os dados. O acesso também expira sozinho em 31/01/2027 e deve ser desligado logo após o ensaio (Passo 6).
- **Fase B (com dados)** continua fora. Ela exige decisão escrita da Fundadora sobre onde a cópia pode existir e por quanto tempo (LGPD).

## Como desfazer

- **No banco**, rode no SQL Editor a seção "DEPOIS DO ENSAIO" de `aa_restore_leitura.sql`. As linhas comentadas no fim removem o usuário por completo.
- **No repositório**, remova os três arquivos deste lote por meio de uma PR.
