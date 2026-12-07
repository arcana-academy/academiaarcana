-- Lote 3 · Ajustes de Turmas: repetições, turma arquivada, reentrada.
-- Usuários sintéticos; tudo é desfeito no rollback final.
begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(14);

create function pg_temp.uid(p_who text)
returns uuid
language sql
immutable
as $$
  select ('d3000000-0000-4000-8000-00000000000' || p_who)::uuid;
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

-- 1 = professora, 2 e 3 = alunos.
insert into auth.users (id, email) values
  (pg_temp.uid('1'), 'prof-ajustes@example.test'),
  (pg_temp.uid('2'), 'aluno-ajustes@example.test'),
  (pg_temp.uid('3'), 'aluna-ajustes@example.test');

-- ----------------------------------------------- criação repetida
select pg_temp.act('1');
set local role authenticated;
create temp table _room on commit drop as
select
  c.id,
  c.join_code
from public.create_classroom('Turma dos ajustes') as c;
select extensions.is(
  (select c.id from public.create_classroom('Turma dos ajustes') as c),
  (select r.id from _room as r),
  'o mesmo envio repetido devolve a turma já criada'
);
select extensions.isnt(
  (select c.id from public.create_classroom('Outra turma') as c),
  (select r.id from _room as r),
  'outro nome cria outra turma'
);
select extensions.is(
  public.join_classroom((select r.join_code from _room as r)),
  (select r.id from _room as r),
  'professora que usa o próprio código só é levada à turma'
);
reset role;
grant select on _room to authenticated;

-- ------------------------------------------- entrada e reentrada
select pg_temp.act('2');
set local role authenticated;
select public.join_classroom((select r.join_code from _room as r));
select extensions.lives_ok(
  format(
    'select public.join_classroom(%L)',
    (select r.join_code from _room as r)
  ),
  'entrar duas vezes não dá erro'
);
select public.leave_classroom((select r.id from _room as r));
select extensions.lives_ok(
  format(
    'select public.leave_classroom(%L)',
    (select r.id from _room as r)
  ),
  'sair de novo (pedido repetido) não dá erro'
);
reset role;

-- Simula que a primeira entrada foi há um dia.
update public.classroom_members
   set joined_at = now() - interval '1 day'
 where classroom_id = (select r.id from _room as r)
   and member_id = pg_temp.uid('2');

select pg_temp.act('2');
set local role authenticated;
select public.join_classroom((select r.join_code from _room as r));
select extensions.ok(
  (
    select m.joined_at > now() - interval '1 minute'
      from public.classroom_members as m
     where m.member_id = pg_temp.uid('2')
  ),
  'quem volta ganha nova data de entrada'
);
reset role;

-- ------------------------------------------ remover e readmitir
select pg_temp.act('3');
set local role authenticated;
select public.join_classroom((select r.join_code from _room as r));
reset role;

select pg_temp.act('1');
set local role authenticated;
select public.set_classroom_student_status(
  (select r.id from _room as r), pg_temp.uid('3'), 'removed'
);
select extensions.lives_ok(
  format(
    'select public.set_classroom_student_status(%L, %L, %L)',
    (select r.id from _room as r), pg_temp.uid('3'), 'removed'
  ),
  'remover de novo (pedido repetido) não dá erro'
);
select public.set_classroom_student_status(
  (select r.id from _room as r), pg_temp.uid('3'), 'active'
);
select extensions.lives_ok(
  format(
    'select public.set_classroom_student_status(%L, %L, %L)',
    (select r.id from _room as r), pg_temp.uid('3'), 'active'
  ),
  'readmitir de novo (pedido repetido) não dá erro'
);
select extensions.is(
  (
    select m.status
      from public.classroom_members as m
     where m.classroom_id = (select r.id from _room as r)
       and m.member_id = pg_temp.uid('3')
  ),
  'active',
  'aluna readmitida está ativa'
);
select extensions.throws_ok(
  format(
    'select public.set_classroom_student_status(%L, %L, %L)',
    (select r.id from _room as r), pg_temp.uid('9'), 'removed'
  ),
  'P0002', null, 'aluno que não está na turma continua dando erro'
);

-- ------------------------------------------------ turma arquivada
select public.archive_classroom((select r.id from _room as r));
select extensions.throws_ok(
  format(
    'select public.set_classroom_student_status(%L, %L, %L)',
    (select r.id from _room as r), pg_temp.uid('3'), 'removed'
  ),
  'AA409', null, 'turma arquivada não aceita remover aluno'
);
select extensions.is(
  (
    select m.status
      from public.classroom_members as m
     where m.classroom_id = (select r.id from _room as r)
       and m.member_id = pg_temp.uid('3')
  ),
  'active',
  'aluna continua ativa depois da recusa'
);
reset role;

select pg_temp.act('3');
set local role authenticated;
select public.leave_classroom((select r.id from _room as r));
reset role;

select pg_temp.act('3');
set local role authenticated;
select extensions.is(
  public.join_classroom((select r.join_code from _room as r)),
  null,
  'turma arquivada não aceita entrada pelo código'
);
reset role;

select extensions.ok(
  not has_function_privilege(
    'anon', 'public.join_classroom(text)', 'EXECUTE'
  ),
  'anon continua sem chamar a função'
);

select extensions.finish();
rollback;
