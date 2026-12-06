-- Lote 1 · Salas e mentoria: privilégios, RLS e regras de vínculo.
-- Usuários sintéticos; tudo é desfeito no rollback final.
begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(41);

insert into auth.users (id, email) values
  ('d1000000-0000-4000-8000-000000000001', 'prof-a@example.test'),
  ('d1000000-0000-4000-8000-000000000002', 'aluno-b@example.test'),
  ('d1000000-0000-4000-8000-000000000003', 'aluno-c@example.test'),
  ('d1000000-0000-4000-8000-000000000004', 'estranho-d@example.test');

-- ---------------------------------------------------------------- privilégios
select extensions.ok(not has_table_privilege('anon', 'public.classrooms', 'SELECT'), 'anon não lê salas');
select extensions.ok(not has_table_privilege('anon', 'public.classroom_members', 'SELECT'), 'anon não lê membros');
select extensions.ok(not has_table_privilege('anon', 'public.mentorship_links', 'SELECT'), 'anon não lê mentorias');
select extensions.ok(not has_table_privilege('authenticated', 'public.classrooms', 'INSERT'), 'authenticated não insere sala direto');
select extensions.ok(not has_table_privilege('authenticated', 'public.classroom_members', 'INSERT'), 'authenticated não insere membro direto');
select extensions.ok(not has_table_privilege('authenticated', 'public.classroom_members', 'UPDATE'), 'authenticated não altera membro direto');
select extensions.ok(not has_table_privilege('authenticated', 'public.mentorship_links', 'UPDATE'), 'authenticated não altera mentoria direto');
select extensions.ok(not has_function_privilege('anon', 'public.join_classroom(text)', 'EXECUTE'), 'anon não entra em sala');
select extensions.ok(not has_function_privilege('anon', 'public.create_classroom(text)', 'EXECUTE'), 'anon não cria sala');
select extensions.ok(not has_function_privilege('authenticated', 'private.new_classroom_join_code()', 'EXECUTE'), 'gerador de código é interno');

-- ---------------------------------------------------------------- professor A cria sala
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

create temporary table if not exists _room on commit drop as
  select * from public.create_classroom('  Turma de Biologia  ');
grant select on _room to authenticated;

select extensions.is((select title from _room), 'Turma de Biologia', 'título salvo sem espaços extras');
select extensions.matches((select join_code from _room), '^[A-HJ-NP-Z2-9]{8}$', 'código de entrada tem 8 caracteres legíveis');
select extensions.is(
  (select membership_role || '/' || status from public.classroom_members where classroom_id = (select id from _room)),
  'teacher/active',
  'quem cria a sala vira professor ativo'
);
select extensions.throws_ok(
  $$ select public.create_classroom('   ') $$, '23514', null, 'título vazio é recusado'
);
select extensions.throws_ok(
  $$ insert into public.classrooms (owner_id, title, join_code)
     values ('d1000000-0000-4000-8000-000000000001', 'x', 'ABCDEFGH') $$,
  '42501', null, 'inserção direta em salas é negada'
);
reset role;

-- ---------------------------------------------------------------- aluno B entra pelo código
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

select extensions.is((select count(*)::int from public.classrooms), 0, 'antes de entrar, aluno não vê a sala');
select extensions.is(
  public.join_classroom(lower((select join_code from _room))),
  (select id from _room),
  'aluno entra com o código (maiúsculas/minúsculas tanto faz)'
);
select extensions.is((select count(*)::int from public.classrooms), 1, 'depois de entrar, aluno vê a sala');
select extensions.lives_ok(
  format('select public.join_classroom(%L)', (select join_code from _room)),
  'entrar de novo não duplica nem dá erro'
);
select extensions.throws_ok($$ select public.join_classroom('ZZZZZZZZ') $$, 'P0002', null, 'código inexistente é recusado');
select extensions.throws_ok(
  format('select public.archive_classroom(%L)', (select id from _room)),
  '42501', null, 'aluno não arquiva a sala'
);
select extensions.throws_ok(
  format('select public.set_classroom_student_status(%L, %L, %L)', (select id from _room),
         'd1000000-0000-4000-8000-000000000003', 'removed'),
  '42501', null, 'aluno não remove colegas'
);
reset role;

-- aluno C também entra
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select public.join_classroom((select join_code from _room));
select extensions.is(
  (select count(*)::int from public.classroom_members),
  1,
  'aluno vê só a própria participação, não a lista de colegas'
);
reset role;

-- ---------------------------------------------------------------- estranho D
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
select extensions.is((select count(*)::int from public.classrooms), 0, 'quem não está na sala não a vê');
select extensions.is((select count(*)::int from public.classroom_members), 0, 'quem não está na sala não vê membros');
reset role;

-- ---------------------------------------------------------------- professor vê e remove
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
select extensions.is((select count(*)::int from public.classroom_members), 3, 'professor vê todos os membros da própria sala');
select extensions.lives_ok(
  format('select public.set_classroom_student_status(%L, %L, %L)', (select id from _room),
         'd1000000-0000-4000-8000-000000000003', 'removed'),
  'professor remove um aluno'
);
reset role;

select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select extensions.is((select count(*)::int from public.classrooms), 0, 'aluno removido deixa de ver a sala');
select extensions.throws_ok(
  format('select public.join_classroom(%L)', (select join_code from _room)),
  '42501', null, 'aluno removido não volta sozinho pelo código'
);
reset role;

-- aluno B sai por conta própria e depois volta
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select public.leave_classroom((select id from _room));
select extensions.is((select count(*)::int from public.classrooms), 0, 'quem sai deixa de ver a sala');
select public.join_classroom((select join_code from _room));
select extensions.is((select count(*)::int from public.classrooms), 1, 'quem saiu pode voltar pelo código');
reset role;

-- professor arquiva: ninguém novo entra
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
select public.archive_classroom((select id from _room));
reset role;
select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
select extensions.throws_ok(
  format('select public.join_classroom(%L)', (select join_code from _room)),
  'P0002', null, 'sala arquivada não aceita novos alunos'
);

-- ---------------------------------------------------------------- mentoria
-- D convida B para ser mentor de B.
create temporary table if not exists _link on commit drop as
  select * from public.request_mentorship('d1000000-0000-4000-8000-000000000002', 'mentor', 'mentor');
grant select on _link to authenticated;
select extensions.is((select status from _link), 'pending', 'convite de mentoria nasce pendente');
select extensions.throws_ok(
  format('select public.respond_mentorship(%L, true)', (select id from _link)),
  'P0002', null, 'quem convidou não aceita o próprio convite'
);
select extensions.throws_ok(
  $$ select public.request_mentorship('d1000000-0000-4000-8000-000000000002', 'mentor', 'mentor') $$,
  '23505', null, 'não há dois convites abertos iguais'
);
select extensions.throws_ok(
  $$ select public.request_mentorship('d1000000-0000-4000-8000-000000000004', 'tutor', 'learner') $$,
  '22023', null, 'ninguém se convida para si mesmo'
);
reset role;

select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
select extensions.is((select count(*)::int from public.mentorship_links), 0, 'terceiros não veem a mentoria');
select extensions.throws_ok(
  format('select public.end_mentorship(%L)', (select id from _link)),
  'P0002', null, 'terceiros não encerram a mentoria'
);
reset role;

select set_config('request.jwt.claim.sub', 'd1000000-0000-4000-8000-000000000002', true);
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;
select extensions.is(
  (select status from public.respond_mentorship((select id from _link), true)),
  'active', 'quem foi convidado aceita'
);
select extensions.lives_ok(
  format('select public.end_mentorship(%L)', (select id from _link)),
  'qualquer participante encerra'
);
select extensions.is(
  (select status from public.mentorship_links where id = (select id from _link)),
  'ended', 'vínculo encerrado fica registrado como encerrado'
);
reset role;

select * from extensions.finish();
rollback;
