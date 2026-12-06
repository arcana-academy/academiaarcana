-- Lote 1 · Salas e mentoria: privilégios, RLS e regras de vínculo.
-- Usuários sintéticos; tudo é desfeito no rollback final.
begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(41);

-- Ajudantes só desta sessão de teste.
create function pg_temp.uid(p_who text)
returns uuid
language sql
immutable
as $$
  select ('d1000000-0000-4000-8000-00000000000' || p_who)::uuid;
$$;

-- Faz as próximas consultas rodarem como a pessoa p_who ('1' a '4').
create function pg_temp.act(p_who text)
returns void
language sql
as $$
  select set_config(
    'request.jwt.claim.sub', pg_temp.uid(p_who)::text, true
  );
  select set_config(
    'request.jwt.claims',
    json_build_object(
      'sub', pg_temp.uid(p_who), 'role', 'authenticated'
    )::text,
    true
  );
$$;

grant execute on function pg_temp.uid(text) to authenticated;

-- 1 = professora A, 2 = aluno B, 3 = aluno C, 4 = pessoa D sem vínculo.
insert into auth.users (id, email) values
(pg_temp.uid('1'), 'prof-a@example.test'),
(pg_temp.uid('2'), 'aluno-b@example.test'),
(pg_temp.uid('3'), 'aluno-c@example.test'),
(pg_temp.uid('4'), 'estranho-d@example.test');

-- ------------------------------------------------------------- privilégios
select extensions.ok(
  not has_table_privilege('anon', 'public.classrooms', 'SELECT'),
  'anon não lê salas'
);
select extensions.ok(
  not has_table_privilege('anon', 'public.classroom_members', 'SELECT'),
  'anon não lê membros'
);
select extensions.ok(
  not has_table_privilege('anon', 'public.mentorship_links', 'SELECT'),
  'anon não lê mentorias'
);
select extensions.ok(
  not has_table_privilege('authenticated', 'public.classrooms', 'INSERT'),
  'authenticated não insere sala direto'
);
select extensions.ok(
  not has_table_privilege(
    'authenticated', 'public.classroom_members', 'INSERT'
  ),
  'authenticated não insere membro direto'
);
select extensions.ok(
  not has_table_privilege(
    'authenticated', 'public.classroom_members', 'UPDATE'
  ),
  'authenticated não altera membro direto'
);
select extensions.ok(
  not has_table_privilege(
    'authenticated', 'public.mentorship_links', 'UPDATE'
  ),
  'authenticated não altera mentoria direto'
);
select extensions.ok(
  not has_function_privilege(
    'anon', 'public.join_classroom(text)', 'EXECUTE'
  ),
  'anon não entra em sala'
);
select extensions.ok(
  not has_function_privilege(
    'anon', 'public.create_classroom(text)', 'EXECUTE'
  ),
  'anon não cria sala'
);
select extensions.ok(
  not has_function_privilege(
    'authenticated', 'private.new_classroom_join_code()', 'EXECUTE'
  ),
  'gerador de código é interno'
);

-- ------------------------------------------------ professora A cria sala
select pg_temp.act('1');
set local role authenticated;

create temporary table _room on commit drop as
select * from public.create_classroom('  Turma de Biologia  ');

select extensions.is(
  (select r.title from _room as r),
  'Turma de Biologia',
  'título salvo sem espaços extras'
);
select extensions.matches(
  (select r.join_code from _room as r),
  '^[A-HJ-NP-Z2-9]{8}$',
  'código de entrada tem 8 caracteres legíveis'
);
select extensions.is(
  (
    select m.membership_role || '/' || m.status
    from public.classroom_members as m
    where m.classroom_id = (select r.id from _room as r)
  ),
  'teacher/active',
  'quem cria a sala vira professor ativo'
);
select extensions.throws_ok(
  $$ select public.create_classroom('   ') $$,
  '23514', null, 'título vazio é recusado'
);
select extensions.throws_ok(
  $$
    insert into public.classrooms (owner_id, title, join_code)
    values (pg_temp.uid('1'), 'x', 'ABCDEFGH')
  $$,
  '42501', null, 'inserção direta em salas é negada'
);
reset role;

-- --------------------------------------------- aluno B entra pelo código
select pg_temp.act('2');
set local role authenticated;

select extensions.is(
  (select count(*)::int from public.classrooms),
  0,
  'antes de entrar, aluno não vê a sala'
);
select extensions.is(
  public.join_classroom(lower((select r.join_code from _room as r))),
  (select r.id from _room as r),
  'aluno entra com o código (maiúsculas/minúsculas tanto faz)'
);
select extensions.is(
  (select count(*)::int from public.classrooms),
  1,
  'depois de entrar, aluno vê a sala'
);
select extensions.lives_ok(
  format(
    'select public.join_classroom(%L)',
    (select r.join_code from _room as r)
  ),
  'entrar de novo não duplica nem dá erro'
);
select extensions.throws_ok(
  $$ select public.join_classroom('ZZZZZZZZ') $$,
  'P0002', null, 'código inexistente é recusado'
);
select extensions.throws_ok(
  format(
    'select public.archive_classroom(%L)',
    (select r.id from _room as r)
  ),
  '42501', null, 'aluno não arquiva a sala'
);
select extensions.throws_ok(
  format(
    'select public.set_classroom_student_status(%L, %L, %L)',
    (select r.id from _room as r), pg_temp.uid('3'), 'removed'
  ),
  '42501', null, 'aluno não remove colegas'
);
reset role;

-- aluno C também entra
select pg_temp.act('3');
set local role authenticated;
select public.join_classroom((select r.join_code from _room as r));
select extensions.is(
  (select count(*)::int from public.classroom_members),
  1,
  'aluno vê só a própria participação, não a lista de colegas'
);
reset role;

-- ------------------------------------------------------------ estranho D
select pg_temp.act('4');
set local role authenticated;
select extensions.is(
  (select count(*)::int from public.classrooms),
  0,
  'quem não está na sala não a vê'
);
select extensions.is(
  (select count(*)::int from public.classroom_members),
  0,
  'quem não está na sala não vê membros'
);
reset role;

-- --------------------------------------------- professora vê e remove
select pg_temp.act('1');
set local role authenticated;
select extensions.is(
  (select count(*)::int from public.classroom_members),
  3,
  'professor vê todos os membros da própria sala'
);
select extensions.lives_ok(
  format(
    'select public.set_classroom_student_status(%L, %L, %L)',
    (select r.id from _room as r), pg_temp.uid('3'), 'removed'
  ),
  'professor remove um aluno'
);
reset role;

select pg_temp.act('3');
set local role authenticated;
select extensions.is(
  (select count(*)::int from public.classrooms),
  0,
  'aluno removido deixa de ver a sala'
);
select extensions.throws_ok(
  format(
    'select public.join_classroom(%L)',
    (select r.join_code from _room as r)
  ),
  '42501', null, 'aluno removido não volta sozinho pelo código'
);
reset role;

-- aluno B sai por conta própria e depois volta
select pg_temp.act('2');
set local role authenticated;
select public.leave_classroom((select r.id from _room as r));
select extensions.is(
  (select count(*)::int from public.classrooms),
  0,
  'quem sai deixa de ver a sala'
);
select public.join_classroom((select r.join_code from _room as r));
select extensions.is(
  (select count(*)::int from public.classrooms),
  1,
  'quem saiu pode voltar pelo código'
);
reset role;

-- professora arquiva: ninguém novo entra
select pg_temp.act('1');
set local role authenticated;
select public.archive_classroom((select r.id from _room as r));
reset role;

select pg_temp.act('4');
set local role authenticated;
select extensions.throws_ok(
  format(
    'select public.join_classroom(%L)',
    (select r.join_code from _room as r)
  ),
  'P0002', null, 'sala arquivada não aceita novos alunos'
);

-- -------------------------------------------------------------- mentoria
-- D convida B, e D seria o mentor.
create temporary table _link on commit drop as
select * from public.request_mentorship(pg_temp.uid('2'), 'mentor', 'mentor');

select extensions.is(
  (select l.status from _link as l),
  'pending',
  'convite de mentoria nasce pendente'
);
select extensions.throws_ok(
  format(
    'select public.respond_mentorship(%L, true)',
    (select l.id from _link as l)
  ),
  'P0002', null, 'quem convidou não aceita o próprio convite'
);
select extensions.throws_ok(
  format(
    'select public.request_mentorship(%L, %L, %L)',
    pg_temp.uid('2'), 'mentor', 'mentor'
  ),
  '23505', null, 'não há dois convites abertos iguais'
);
select extensions.throws_ok(
  format(
    'select public.request_mentorship(%L, %L, %L)',
    pg_temp.uid('4'), 'tutor', 'learner'
  ),
  '22023', null, 'ninguém se convida para si mesmo'
);
reset role;

select pg_temp.act('3');
set local role authenticated;
select extensions.is(
  (select count(*)::int from public.mentorship_links),
  0,
  'terceiros não veem a mentoria'
);
select extensions.throws_ok(
  format(
    'select public.end_mentorship(%L)',
    (select l.id from _link as l)
  ),
  'P0002', null, 'terceiros não encerram a mentoria'
);
reset role;

select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  (
    select r.status
    from public.respond_mentorship((select l.id from _link as l), true) as r
  ),
  'active',
  'quem foi convidado aceita'
);
select extensions.lives_ok(
  format(
    'select public.end_mentorship(%L)',
    (select l.id from _link as l)
  ),
  'qualquer participante encerra'
);
select extensions.is(
  (
    select m.status
    from public.mentorship_links as m
    where m.id = (select l.id from _link as l)
  ),
  'ended',
  'vínculo encerrado fica registrado como encerrado'
);
reset role;

select * from extensions.finish();
rollback;
