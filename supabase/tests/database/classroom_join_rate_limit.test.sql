-- Lote 2 · Limite de tentativas do código de entrada em sala.
-- Usuários sintéticos; tudo é desfeito no rollback final.
begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(9);

create function pg_temp.uid(p_who text)
returns uuid
language sql
immutable
as $$
  select ('d2000000-0000-4000-8000-00000000000' || p_who)::uuid;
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

-- 1 = professora, 2 = quem tenta adivinhar, 3 = outra pessoa.
insert into auth.users (id, email) values
  (pg_temp.uid('1'), 'prof-limite@example.test'),
  (pg_temp.uid('2'), 'tentativas@example.test'),
  (pg_temp.uid('3'), 'outra@example.test');

select extensions.ok(
  not has_table_privilege(
    'authenticated', 'private.classroom_join_attempts', 'SELECT'
  ),
  'authenticated não lê a contagem de tentativas'
);

select pg_temp.act('1');
set local role authenticated;
create temp table _room on commit drop as
select
  c.id,
  c.join_code
from public.create_classroom('Turma do limite') as c;
reset role;
grant select on _room to authenticated;

-- Pessoa 2 erra 10 códigos: cada erro devolve NULL e fica contado.
select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  public.join_classroom('ZZZZZZZZ'),
  null,
  'código errado devolve NULL'
);
select public.join_classroom('ZZZZZZZZ')
from generate_series(1, 9);
reset role;

select extensions.is(
  (
    select a.attempt_count from private.classroom_join_attempts as a
    where a.subject_id = pg_temp.uid('2')
  ),
  10,
  'os erros ficam contados (não são desfeitos)'
);

select pg_temp.act('2');
set local role authenticated;
select extensions.throws_ok(
  format(
    'select public.join_classroom(%L)',
    (select r.join_code from _room as r)
  ),
  'AA429', null, 'a 11ª tentativa é recusada, mesmo com o código certo'
);
reset role;

select extensions.is(
  (
    select count(*)::int from public.classroom_members as m
    where m.member_id = pg_temp.uid('2')
  ),
  0,
  'quem passou do limite não entrou na sala'
);

-- A outra pessoa não é afetada pelo limite da pessoa 2.
select pg_temp.act('3');
set local role authenticated;
select extensions.is(
  public.join_classroom((select r.join_code from _room as r)),
  (select r.id from _room as r),
  'o limite é por conta: outra pessoa entra normalmente'
);
reset role;

-- Janela seguinte: a contagem antiga é apagada e a pessoa 2 volta a tentar.
update private.classroom_join_attempts
set window_start = window_start - interval '1 hour'
where subject_id = pg_temp.uid('2');

select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  public.join_classroom((select r.join_code from _room as r)),
  (select r.id from _room as r),
  'na janela seguinte a pessoa volta a poder entrar'
);
reset role;

select extensions.is(
  (
    select count(*)::int from private.classroom_join_attempts as a
    where a.subject_id = pg_temp.uid('2')
  ),
  1,
  'só a janela atual fica guardada'
);

select pg_temp.act('2');
set local role anon;
select extensions.throws_ok(
  $$ select public.join_classroom('ZZZZZZZZ') $$,
  '42501', null, 'anon não chama a função'
);
reset role;

select extensions.finish();
rollback;
