# ADR — Acessos por vínculo (um login, papéis liberados por vínculo aceito)

**V01 · DRAFT/NO-GO · 06/12/2026** · Base: `main` em `aad82d3` [REPO].
**Decisão da Fundadora (autoridade final):** em 06/12/2026, no projeto Claude, escolheu "Um login, acessos por vínculo" e autorizou "o lote 1 em PR rascunho e a revisão AA-011" [DOC — mensagens da Fundadora no projeto, 06/12/2026].
**Proposta de origem:** `PROPOSTA-ACESSOS-SALA-DE-AULA-V01-DRAFT-20261206.md` (pasta do projeto Claude).

## 1. Decisão

1. Cada pessoa tem **uma conta** (o login atual do Supabase). Não há logins separados por papel.
2. **Aluno independente** é o padrão: nada exige professor.
3. Papéis extras surgem de **vínculos aceitos**, nunca de um campo editável no perfil ou no token:
   - professor → **sala** → alunos (o aluno entra com um código; o professor pode remover/readmitir);
   - mentor ou tutor ↔ aluno (convite de um lado, aceite do outro);
   - responsável ↔ aluno: **fora deste lote**, depende da revisão AA-011.
4. Uma pessoa pode ter vários papéis ao mesmo tempo (ex.: aluna numa sala e professora em outra).

## 2. Mudança em relação às propostas C16–C19 (PR #583)

As propostas C16–C19 tinham como hipótese um modelo **institucional** (instituição → turma → atribuição docente feita por terceiros). A decisão de 06/12 escolhe, para a primeira versão, um modelo **autogerido**: qualquer pessoa cria uma sala e vira professora dela. Instituições (escolas) ficam como evolução futura, encaixando-se como um nível acima de `classrooms`. A prova sintética `aa_c16_isolated` continua válida como referência de testes negativos e não foi alterada.

## 3. Resposta às pendências DEP-C17-01 a 08

| ID | Resposta deste lote | Estado proposto |
|---|---|---|
| 01 Escopo | Sala autogerida, mentoria/tutoria por convite; responsável e instituição fora do lote 1 | Decidido pela Fundadora (modelo); escopo do lote autorizado |
| 02 Owner | `classrooms` e `classroom_members` → domínio `context`; `mentorship_links` → `social` (registrado em `data-ownership.ts`) | PROPOSTO neste PR |
| 03 Autoridade do vínculo | Sala: o próprio professor cria; o aluno entra por código; só o criador remove/readmite/arquiva. Mentoria: quem é convidado aceita; qualquer lado encerra. Toda escrita por função que confere `auth.uid()` | PROPOSTO |
| 04 Multiplicidade/validade | Várias salas por pessoa; um vínculo aberto por par e tipo de mentoria; saída voluntária pode voltar pelo código; removido só volta se readmitido; sala arquivada não aceita entradas; sem expiração automática nesta versão | PROPOSTO |
| 05 Matriz ator × recurso × ação | Ver seção 4 | PROPOSTO |
| 06 Dados pessoais | Lote 1 guarda só identificadores e estados; nenhum nome, e-mail, idade, nota ou conteúdo de estudo. Exibir nomes e atividades da sala fica para os lotes 2–3, após AA-011 | PARCIAL; resto em AA-011 |
| 07 RLS/claims | RLS em todas as tabelas; nenhuma escrita direta; nenhum uso de `user_metadata`; revogação vale na consulta seguinte (o vínculo é lido do banco a cada vez). 41 testes pgTAP | PROPOSTO, testado localmente |
| 08 Transição/rollback | Migração só entra em produção com merge + deploy autorizados pela Fundadora. Rollback: `drop` das 3 tabelas e 19 funções (sem dados de outros módulos afetados) | PROPOSTO |

## 4. Matriz de acesso (lote 1)

| Quem | Ver sala | Ver membros | Entrar | Sair | Remover/readmitir aluno | Arquivar |
|---|---|---|---|---|---|---|
| Anônimo | não | não | não | não | não | não |
| Conta sem vínculo | não | não | sim, com código válido | — | não | não |
| Aluno ativo da sala | sim | só a própria linha | — | sim | não | não |
| Aluno que saiu | não | só a própria linha | sim, com código | — | não | não |
| Aluno removido | não | só a própria linha | não | — | não | não |
| Professor (criador) | sim | todos da própria sala | — | — | sim | sim |

| Quem | Ver mentoria | Convidar | Aceitar/recusar | Encerrar |
|---|---|---|---|---|
| Participante que convidou | sim | sim | não | sim |
| Participante convidado | sim | — | sim | sim |
| Terceiros | não | — | não | não |

## 5. Limitações conhecidas

- O convite de mentoria usa o identificador da outra conta; a tela que permite achar a pessoa (por código ou link) é do lote 7.
- O código de sala tem 8 caracteres (cerca de 1 trilhão de combinações). Atualização 07/12/2026: o limite de tentativas ficou no próprio banco, não na rota do site e sem `consume_api_rate_limit` (que não está em produção). `private.join_classroom` conta cada tentativa em `private.classroom_join_attempts` (10 por conta a cada 15 minutos, janela fixa, erro `AA429`); código inexistente devolve NULL para a contagem não ser desfeita. Migração `20261206180000_classroom_join_rate_limit` (lote 2). O lote 3 (`20261207010000_classroom_hardening`) trava a turma durante a entrada, torna repetições sem erro e recusa mudar alunos de turma arquivada (`AA409`).
- Mural da turma (lote 4, 13/12/2026, migração `20261214000000_classroom_board`): mensagens sem tempo real, só texto (1 a 1000 caracteres), visíveis à turma ativa. A leitura passa por `list_classroom_posts`, que nunca devolve o identificador de quem escreveu (só "você", "quem ensina" ou "aluno"). Quem escreveu apaga a própria mensagem; quem ensina oculta qualquer uma e vê denúncias; a mensagem oculta continua guardada para moderação. 5 mensagens por minuto por conta (`AA429`); turma arquivada é só leitura (`AA409`). Ainda sem: filtro de palavras, acesso do responsável, prazo de guarda das mensagens (dependem de AA-011) e tempo real (item 9 da proposta).
- Sem trilha de auditoria própria além de `updated_at`; registrar quem removeu/readmitiu fica para o lote 2 (DEP-C17-03, parte de auditoria).
