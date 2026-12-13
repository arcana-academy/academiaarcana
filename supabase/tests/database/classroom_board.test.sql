-- Lote 4 · Mural da turma: quem lê, quem escreve, moderação e limites.
-- Usuários sintéticos; tudo é desfeito no rollback final.
begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(22);

create function pg_temp.uid(p_who text)
returns uuid
language sql
immutable
as $$
  select ('d4000000-0000-4000-8000-00000000000' || p_who)::uuid;
$$;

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

-- 1 = professora, 2 e 3 = alunos, 4 = pessoa de fora.
insert into auth.users (id, email) values
  (pg_temp.uid('1'), 'prof-mural@example.test'),
  (pg_temp.uid('2'), 'aluno-mural@example.test'),
  (pg_temp.uid('3'), 'aluna-mural@example.test'),
  (pg_temp.uid('4'), 'fora-mural@example.test');

create temp table _ids (k text primary key, v uuid);
grant select, insert on _ids to authenticated;

select pg_temp.act('1');
set local role authenticated;
create temp table _room on commit drop as
select c.id, c.join_code
  from public.create_classroom('Turma do mural') as c;
reset role;
grant select on _room to authenticated;

select pg_temp.act('2');
set local role authenticated;
select public.join_classroom((select r.join_code from _room as r));
insert into _ids values ('aluno', public.post_classroom_message(
  (select r.id from _room as r), '  Professora, a prova é amanhã?  '
));
reset role;

select pg_temp.act('3');
set local role authenticated;
select public.join_classroom((select r.join_code from _room as r));
reset role;

select pg_temp.act('1');
set local role authenticated;
insert into _ids values ('prof', public.post_classroom_message(
  (select r.id from _room as r), 'Sim, às 8h.'
));
reset role;

-- Tudo roda numa transação só (now() igual para todas as linhas): a
-- pergunta do aluno passa a ter sido feita um minuto antes, para a ordem
-- não depender do desempate pelo identificador.
update public.classroom_posts
   set created_at = now() - interval '1 minute'
 where id = (select v from _ids where k = 'aluno');

-- ------------------------------------------------------- leitura
select pg_temp.act('3');
set local role authenticated;
select extensions.is(
  (select count(*)::integer
     from public.list_classroom_posts((select r.id from _room as r), 50, 0)),
  2, 'aluna vê as duas mensagens da turma'
);
select extensions.is(
  (select p.author_kind
     from public.list_classroom_posts((select r.id from _room as r), 50, 0) p
    where p.id = (select v from _ids where k = 'prof')),
  'teacher', 'mensagem da professora aparece como da professora'
);
select extensions.is(
  (select p.author_kind
     from public.list_classroom_posts((select r.id from _room as r), 50, 0) p
    where p.id = (select v from _ids where k = 'aluno')),
  'student', 'mensagem de colega aparece só como de aluno'
);
select extensions.is(
  (select p.id
     from public.list_classroom_posts((select r.id from _room as r), 1, 0) p),
  (select v from _ids where k = 'prof'),
  'a mais recente vem primeiro'
);
reset role;

select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  (select p.body
     from public.list_classroom_posts((select r.id from _room as r), 50, 0) p
    where p.author_kind = 'self'),
  'Professora, a prova é amanhã?',
  'quem escreveu vê a própria mensagem, sem espaços nas pontas'
);
select extensions.throws_ok(
  format('select public.post_classroom_message(%L, %L)',
         (select r.id from _room as r), '   '),
  '22023', null, 'mensagem vazia é recusada'
);
select extensions.throws_ok(
  format('select public.post_classroom_message(%L, %L)',
         (select r.id from _room as r), repeat('a', 1001)),
  '22023', null, 'mensagem com mais de 1000 caracteres é recusada'
);
reset role;

-- --------------------------------------------- pessoa de fora
select pg_temp.act('4');
set local role authenticated;
select extensions.throws_ok(
  format('select * from public.list_classroom_posts(%L, 50, 0)',
         (select r.id from _room as r)),
  '42501', null, 'quem não participa não lê o mural'
);
select extensions.throws_ok(
  format('select public.post_classroom_message(%L, %L)',
         (select r.id from _room as r), 'oi'),
  '42501', null, 'quem não participa não escreve no mural'
);
select extensions.throws_ok(
  'select count(*) from public.classroom_posts',
  '42501', null, 'ninguém lê a tabela direto'
);
reset role;

-- ------------------------------------------------- denúncia
select pg_temp.act('3');
set local role authenticated;
select public.report_classroom_post((select v from _ids where k = 'aluno'));
select extensions.lives_ok(
  format('select public.report_classroom_post(%L)',
         (select v from _ids where k = 'aluno')),
  'denunciar de novo não dá erro'
);
select extensions.throws_ok(
  format('select public.hide_classroom_post(%L)',
         (select v from _ids where k = 'aluno')),
  'P0002', null, 'aluna não apaga mensagem de colega'
);
reset role;

select pg_temp.act('2');
set local role authenticated;
select extensions.throws_ok(
  format('select public.report_classroom_post(%L)',
         (select v from _ids where k = 'aluno')),
  'P0002', null, 'ninguém denuncia a própria mensagem'
);
reset role;

select pg_temp.act('1');
set local role authenticated;
select extensions.is(
  (select p.report_count
     from public.list_classroom_posts((select r.id from _room as r), 50, 0) p
    where p.id = (select v from _ids where k = 'aluno')),
  1, 'professora vê uma denúncia (a repetida não conta)'
);

-- ------------------------------------------------- moderação
select public.hide_classroom_post((select v from _ids where k = 'aluno'));
select extensions.lives_ok(
  format('select public.hide_classroom_post(%L)',
         (select v from _ids where k = 'aluno')),
  'ocultar de novo não dá erro'
);
select extensions.ok(
  (select p.is_hidden and p.body is not null
     from public.list_classroom_posts((select r.id from _room as r), 50, 0) p
    where p.id = (select v from _ids where k = 'aluno')),
  'professora ainda lê a mensagem oculta (moderação)'
);
reset role;

select pg_temp.act('3');
set local role authenticated;
select extensions.is(
  (select count(*)::integer
     from public.list_classroom_posts((select r.id from _room as r), 50, 0)),
  1, 'aluna deixa de ver a mensagem oculta'
);

-- ------------------------------------------------ limite de envio
select public.post_classroom_message((select r.id from _room as r), 'm' || g)
  from generate_series(1, 5) as g;
select extensions.throws_ok(
  format('select public.post_classroom_message(%L, %L)',
         (select r.id from _room as r), 'sexta'),
  'AA429', null, 'sexta mensagem no mesmo minuto é recusada'
);
reset role;

-- ------------------------------------- aluno removido e arquivada
select pg_temp.act('1');
set local role authenticated;
select public.set_classroom_student_status(
  (select r.id from _room as r), pg_temp.uid('2'), 'removed'
);
select public.archive_classroom((select r.id from _room as r));
select extensions.throws_ok(
  format('select public.post_classroom_message(%L, %L)',
         (select r.id from _room as r), 'depois de arquivar'),
  'AA409', null, 'turma arquivada não aceita mensagem nova'
);
reset role;

select pg_temp.act('2');
set local role authenticated;
select extensions.throws_ok(
  format('select * from public.list_classroom_posts(%L, 50, 0)',
         (select r.id from _room as r)),
  '42501', null, 'aluno removido deixa de ler o mural'
);
reset role;

select pg_temp.act('3');
set local role authenticated;
select extensions.ok(
  (select count(*) > 0
     from public.list_classroom_posts((select r.id from _room as r), 50, 0)),
  'turma arquivada continua legível para quem participa'
);
reset role;

select extensions.ok(
  not has_function_privilege(
    'anon', 'public.post_classroom_message(uuid, text)', 'EXECUTE'
  ),
  'anon não chama as funções do mural'
);

select extensions.finish();
rollback;
