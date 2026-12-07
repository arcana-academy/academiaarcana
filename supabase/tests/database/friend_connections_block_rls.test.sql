-- Regression tests for friend_connections block persistence and RLS status transitions.
-- Synthetic users only; everything is rolled back at the end.
begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(16);

create function pg_temp.uid(p_who text)
returns uuid
language sql
immutable
as $$
  select ('e1000000-0000-4000-8000-00000000000' || p_who)::uuid;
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

create function pg_temp.exec_row_count(p_sql text)
returns integer
language plpgsql
as $fn$
declare
  v_count integer;
begin
  execute p_sql;
  get diagnostics v_count = row_count;
  return v_count;
end;
$fn$;

grant execute on function pg_temp.uid(text) to authenticated;
grant execute on function pg_temp.exec_row_count(text) to authenticated;

-- 1 = A, 2 = B, 3 = C, 4 = D (all disjoint synthetic accounts).
insert into auth.users (id, email) values
  (pg_temp.uid('1'), 'qa-block-a@example.test'),
  (pg_temp.uid('2'), 'qa-block-b@example.test'),
  (pg_temp.uid('3'), 'qa-block-c@example.test'),
  (pg_temp.uid('4'), 'qa-block-d@example.test');

insert into public.friend_connections (id, requester_id, recipient_id, status)
values
  ('e2000000-0000-4000-8000-000000000001', pg_temp.uid('1'), pg_temp.uid('2'), 'pending'),
  ('e2000000-0000-4000-8000-000000000002', pg_temp.uid('3'), pg_temp.uid('4'), 'pending'),
  ('e2000000-0000-4000-8000-000000000003', pg_temp.uid('1'), pg_temp.uid('3'), 'pending'),
  ('e2000000-0000-4000-8000-000000000004', pg_temp.uid('1'), pg_temp.uid('4'), 'pending'),
  ('e2000000-0000-4000-8000-000000000005', pg_temp.uid('2'), pg_temp.uid('3'), 'accepted'),
  ('e2000000-0000-4000-8000-000000000006', pg_temp.uid('2'), pg_temp.uid('4'), 'accepted');

-- 1. Recipient B blocks pending request from A.
select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$update public.friend_connections set status = 'blocked' where id = 'e2000000-0000-4000-8000-000000000001'$sql$
  ),
  1,
  'recipient B can block an incoming pending friend request'
);

-- 2-4. Blocked requester A cannot delete the block nor re-insert a pending request.
reset role;
select pg_temp.act('1');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$delete from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000001'$sql$
  ),
  0,
  'blocked requester A cannot delete a blocked friend connection'
);
select extensions.results_eq(
  $sql$select status from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000001'$sql$,
  $expected$values ('blocked'::text)$expected$,
  'blocked connection stays blocked after requester delete attempt'
);
select extensions.throws_ok(
  $sql$
    insert into public.friend_connections (requester_id, recipient_id, status)
    values (pg_temp.uid('1'), pg_temp.uid('2'), 'pending')
  $sql$,
  '23505',
  null,
  'blocked requester A cannot re-request B while the block row persists'
);

-- 5-6. Recipient B cannot reactivate a blocked connection via UPDATE.
reset role;
select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$update public.friend_connections set status = 'accepted' where id = 'e2000000-0000-4000-8000-000000000001'$sql$
  ),
  0,
  'recipient B cannot flip a blocked connection directly to accepted'
);
select extensions.is(
  pg_temp.exec_row_count(
    $sql$update public.friend_connections set status = 'pending' where id = 'e2000000-0000-4000-8000-000000000001'$sql$
  ),
  0,
  'recipient B cannot revert a blocked connection to pending'
);

-- 7. Third party C cannot delete B's block.
reset role;
select pg_temp.act('3');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$delete from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000001'$sql$
  ),
  0,
  'non-participant C cannot delete a blocked connection'
);

-- 8. Recipient B can unblock by deleting the blocked row.
reset role;
select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$delete from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000001'$sql$
  ),
  1,
  'recipient B can delete (unblock) a blocked connection'
);

-- 9-12. Status transition constraints for recipient D on row 2 (C -> D).
reset role;
select pg_temp.act('4');
set local role authenticated;
select extensions.throws_ok(
  $sql$update public.friend_connections set status = 'pending' where id = 'e2000000-0000-4000-8000-000000000002'$sql$,
  '42501',
  null,
  'recipient D cannot update a pending connection back to pending'
);
select extensions.is(
  pg_temp.exec_row_count(
    $sql$update public.friend_connections set status = 'accepted' where id = 'e2000000-0000-4000-8000-000000000002'$sql$
  ),
  1,
  'recipient D can accept a pending connection'
);
select extensions.throws_ok(
  $sql$update public.friend_connections set status = 'pending' where id = 'e2000000-0000-4000-8000-000000000002'$sql$,
  '42501',
  null,
  'recipient D cannot revert an accepted connection to pending'
);
select extensions.is(
  pg_temp.exec_row_count(
    $sql$update public.friend_connections set status = 'blocked' where id = 'e2000000-0000-4000-8000-000000000002'$sql$
  ),
  1,
  'recipient D can block an accepted connection'
);

-- 13-16. Normal cancel, decline, and unfriend deletions still succeed.
reset role;
select pg_temp.act('1');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$delete from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000003'$sql$
  ),
  1,
  'requester A can cancel an outgoing pending request'
);

reset role;
select pg_temp.act('4');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$delete from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000004'$sql$
  ),
  1,
  'recipient D can decline an incoming pending request'
);

reset role;
select pg_temp.act('2');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$delete from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000005'$sql$
  ),
  1,
  'requester B can remove an accepted friendship'
);

reset role;
select pg_temp.act('4');
set local role authenticated;
select extensions.is(
  pg_temp.exec_row_count(
    $sql$delete from public.friend_connections where id = 'e2000000-0000-4000-8000-000000000006'$sql$
  ),
  1,
  'recipient D can remove an accepted friendship'
);

reset role;

select * from extensions.finish();
rollback;
