begin;
create extension if not exists pgtap with schema extensions;
select extensions.plan(16);

insert into auth.users (id, email)
values
('98000000-0000-4000-8000-000000000001', 'comparison-a@example.test'),
('98000000-0000-4000-8000-000000000002', 'comparison-b@example.test');

select extensions.ok(
    has_function_privilege(
        'authenticated',
        'public.begin_mestre_comparison(text, text)',
        'EXECUTE'
    ),
    'authenticated can reserve'
);
select extensions.ok(
    not has_function_privilege(
        'anon',
        'public.begin_mestre_comparison(text, text)',
        'EXECUTE'
    ),
    'anon cannot reserve'
);
select extensions.ok(
    not has_table_privilege(
        'authenticated',
        'private.mestre_comparison_requests',
        'SELECT'
    ),
    'results are private'
);

select set_config(
    'request.jwt.claim.sub',
    '98000000-0000-4000-8000-000000000001',
    true
);
select set_config(
    'request.jwt.claims',
    '{"sub":"98000000-0000-4000-8000-000000000001","role":"authenticated"}',
    true
);
set local role authenticated;

select extensions.is(
    (select state from public.begin_mestre_comparison('key', repeat('a', 64))),
    'started',
    'first request reserves'
);
select extensions.is(
    (select state from public.begin_mestre_comparison('key', repeat('a', 64))),
    'pending',
    'same request stays pending'
);
select extensions.is(
    (select state from public.begin_mestre_comparison('key', repeat('b', 64))),
    'conflict',
    'different input conflicts'
);
select extensions.throws_ok(
  $$select public.finish_mestre_comparison(
    'key',
    repeat('a', 64),
    200,
    jsonb_build_object('output', repeat('x', 270000)),
    null
  )$$,
  '22023',
  'Resposta inválida.',
  'oversized response body is rejected'
);
select extensions.is(
    public.finish_mestre_comparison(
        'key',
        repeat('a', 64),
        429,
        '{"error":"limited"}'::jsonb,
        '17'
    ),
    true,
    'finish stores response'
);
select extensions.is(
    public.finish_mestre_comparison(
        'key',
        repeat('a', 64),
        200,
        '{"output":"overwrite"}'::jsonb,
        null
    ),
    false,
    'finished result cannot be overwritten'
);
select extensions.is(
    (select state from public.begin_mestre_comparison('key', repeat('a', 64))),
    'completed',
    'completed result is replayed'
);
select extensions.is(
    (
        select response_status
        from public.begin_mestre_comparison('key', repeat('a', 64))
    ),
    429,
    'status is replayed'
);
select extensions.is(
    (
        select response_body
        from public.begin_mestre_comparison('key', repeat('a', 64))
    ),
    '{"error":"limited"}'::jsonb,
    'body is replayed'
);
select extensions.is(
    (
        select retry_after
        from public.begin_mestre_comparison('key', repeat('a', 64))
    ),
    '17',
    'retry-after is replayed'
);
select extensions.throws_ok(
  $$select * from public.begin_mestre_comparison(
    'invalid key',
    repeat('a', 64)
  )$$,
  '22023',
  'Chave ou hash inválido.',
  'invalid key is rejected'
);

reset role;
select set_config(
    'request.jwt.claim.sub',
    '98000000-0000-4000-8000-000000000002',
    true
);
select set_config(
    'request.jwt.claims',
    '{"sub":"98000000-0000-4000-8000-000000000002","role":"authenticated"}',
    true
);
set local role authenticated;

select extensions.is(
    (select state from public.begin_mestre_comparison('key', repeat('b', 64))),
    'started',
    'same key is independent for another user'
);

reset role;
update private.mestre_comparison_requests
set created_at = now() - interval '25 hours'
where subject_id = '98000000-0000-4000-8000-000000000002';

set local role authenticated;
select extensions.is(
    (select state from public.begin_mestre_comparison('key', repeat('a', 64))),
    'started',
    'expired key starts a new operation'
);

select extensions.finish() as test_summary;
rollback;
