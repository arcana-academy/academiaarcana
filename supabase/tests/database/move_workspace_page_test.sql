begin;

create extension if not exists pgtap with schema extensions;

select extensions.no_plan();

select extensions.ok(
  to_regprocedure('public.move_workspace_page(uuid,text)') is not null,
  'a RPC move_workspace_page existe'
);
select extensions.is(
  (select proc.provolatile from pg_proc as proc
   where proc.oid = to_regprocedure('public.move_workspace_page(uuid,text)')),
  'v',
  'a RPC é VOLATILE'
);
select extensions.ok(
  not (select proc.prosecdef from pg_proc as proc
       where proc.oid = to_regprocedure('public.move_workspace_page(uuid,text)')),
  'a RPC é SECURITY INVOKER'
);
select extensions.ok(
  exists (
    select 1 from pg_proc as proc
    where proc.oid = to_regprocedure('public.move_workspace_page(uuid,text)')
      and proc.proconfig @> array['search_path=""']
  ),
  'a RPC fixa search_path vazio'
);
select extensions.ok(
  has_function_privilege(
    'authenticated', 'public.move_workspace_page(uuid,text)', 'execute'
  ),
  'authenticated pode executar a RPC'
);
select extensions.ok(
  not has_function_privilege(
    'anon', 'public.move_workspace_page(uuid,text)', 'execute'
  ),
  'anon não pode executar a RPC'
);
select extensions.ok(
  not has_function_privilege(
    'service_role', 'public.move_workspace_page(uuid,text)', 'execute'
  ),
  'service_role não pode executar a RPC'
);
select extensions.ok(
  to_regprocedure('public.create_workspace_notebook(uuid,uuid,text)') is not null,
  'RPC create_workspace_notebook existe'
);
select extensions.ok(
  to_regprocedure('public.create_workspace_chapter(uuid,uuid,text)') is not null,
  'RPC create_workspace_chapter existe'
);
select extensions.ok(
  to_regprocedure('public.create_workspace_page(uuid,uuid,text)') is not null,
  'RPC create_workspace_page existe'
);
select extensions.ok(
  to_regprocedure('public.create_workspace_quick_page(uuid,uuid,uuid,text)') is not null,
  'RPC create_workspace_quick_page existe'
);
select extensions.ok(
  not (select p.prosecdef from pg_proc as p
       where p.oid = to_regprocedure('public.create_workspace_quick_page(uuid,uuid,uuid,text)')),
  'RPC de criação rápida usa SECURITY INVOKER'
);
select extensions.ok(
  exists (select 1 from pg_proc as p
    where p.oid = to_regprocedure('public.create_workspace_quick_page(uuid,uuid,uuid,text)')
      and p.proconfig @> array['search_path=""']),
  'RPC de criação rápida fixa search_path vazio'
);
select extensions.ok(
  has_function_privilege('authenticated', 'public.create_workspace_quick_page(uuid,uuid,uuid,text)', 'execute'),
  'authenticated pode executar a criação rápida'
);
select extensions.ok(
  not has_function_privilege('anon', 'public.create_workspace_quick_page(uuid,uuid,uuid,text)', 'execute'),
  'anon não pode executar a criação rápida'
);
select extensions.ok(
  not has_function_privilege('service_role', 'public.create_workspace_quick_page(uuid,uuid,uuid,text)', 'execute'),
  'service_role não pode executar a criação rápida'
);
select extensions.ok(
  exists (
    select 1 from pg_constraint as constraint_row
    where constraint_row.conrelid = 'public.pages'::regclass
      and constraint_row.conname = 'pages_chapter_id_position_unique'
      and constraint_row.contype = 'u'
      and constraint_row.condeferrable
      and not constraint_row.condeferred
  ),
  'UNIQUE(chapter_id, position) é deferrable e inicialmente imediata'
);

insert into auth.users (id, email)
values
  ('00000000-0000-4000-8000-000000000001', 'move-owner-1@example.com'),
  ('00000000-0000-4000-8000-000000000002', 'move-owner-2@example.com');

insert into public.grimoires (id, owner_id, title)
values
  ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Owner 1'),
  ('10000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Owner 2'),
  ('10000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'Quick page owner 1'),
  ('10000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'Quick page rollback owner 1');

insert into public.notebooks (id, grimoire_id, title, position)
values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Notebook 1', 0),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Notebook 2', 0);

insert into public.chapters (id, notebook_id, title, position)
values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Chapter 1', 0),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'Chapter 2', 0);

insert into public.pages (id, chapter_id, title, position)
values
  ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 'Page 1', 0),
  ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', 'Page 2', 1),
  ('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', 'Page 3', 2),
  ('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000002', 'Other owner', 0);

select set_config(
  'request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;

-- AA-008: exercise the trigger and the CAS predicate used by the app.
select extensions.is(
    (
        select revision from public.pages
        where id = '40000000-0000-4000-8000-000000000001'
    ),
    0::bigint, 'nova página começa na revisão zero'
);
update public.pages set revision = 999, position = 10
where id = '40000000-0000-4000-8000-000000000001';
select extensions.is(
    (
        select revision from public.pages
        where id = '40000000-0000-4000-8000-000000000001'
    ),
    0::bigint, 'reordenação e revisão enviada não alteram a revisão'
);
update public.pages set position = 0
where id = '40000000-0000-4000-8000-000000000001';
with updated as (
  update public.pages set title = 'Saved', revision = 999
  where id = '40000000-0000-4000-8000-000000000001' and revision = 0
  returning id
)

select extensions.is(
    (select count(*) from updated), 1::bigint, 'primeiro CAS grava'
);
with updated as (
  update public.pages set title = 'Stale'
  where id = '40000000-0000-4000-8000-000000000001' and revision = 0
  returning id
)

select extensions.is(
    (select count(*) from updated), 0::bigint, 'CAS antigo não sobrescreve'
);
select extensions.is(
    (
        select revision from public.pages
        where id = '40000000-0000-4000-8000-000000000001'
    ),
    1::bigint, 'gatilho controla revisão de alteração de conteúdo'
);
select extensions.is(
    (
        select title from public.pages
        where id = '40000000-0000-4000-8000-000000000001'
    ),
    'Saved', 'conteúdo salvo é preservado após CAS antigo'
);

select set_config(
  'workspace_creation.quick_result',
  public.create_workspace_quick_page(
    '10000000-0000-4000-8000-000000000003', null,
    '50000000-0000-4000-8000-000000000001', 'Resumo rápido'
  )::text, true
);
select extensions.is(
  current_setting('workspace_creation.quick_result')::jsonb #>> '{notebook,title}',
  'Geral', 'criação rápida cria caderno Geral'
);
select extensions.is(
  current_setting('workspace_creation.quick_result')::jsonb #>> '{chapter,title}',
  'Geral', 'criação rápida cria capítulo Geral'
);
select extensions.is(
  current_setting('workspace_creation.quick_result')::jsonb #>> '{page,title}',
  'Resumo rápido', 'criação rápida cria a página solicitada'
);
select extensions.is(
  current_setting('workspace_creation.quick_result')::jsonb #>> '{page,position}',
  '0', 'primeira página rápida recebe posição zero'
);
select extensions.is(
  current_setting('workspace_creation.quick_result')::jsonb #>> '{page,content,blocks,0,type}',
  'paragraph', 'página rápida nasce com bloco de texto'
);
select extensions.is(
  current_setting('workspace_creation.quick_result')::jsonb #>> '{notebook_created}',
  'true', 'resultado sinaliza caderno criado'
);
select extensions.is(
  current_setting('workspace_creation.quick_result')::jsonb #>> '{chapter_created}',
  'true', 'resultado sinaliza capítulo criado'
);

select set_config(
  'workspace_creation.reuse_result',
  public.create_workspace_quick_page(
    '10000000-0000-4000-8000-000000000003',
    (current_setting('workspace_creation.quick_result')::jsonb #>> '{notebook,id}')::uuid,
    '50000000-0000-4000-8000-000000000002', 'Segundo resumo'
  )::text, true
);
select extensions.is(
  current_setting('workspace_creation.reuse_result')::jsonb #>> '{notebook_created}',
  'false', 'criação rápida reutiliza caderno Geral'
);
select extensions.is(
  current_setting('workspace_creation.reuse_result')::jsonb #>> '{chapter_created}',
  'false', 'criação rápida reutiliza capítulo Geral'
);
select extensions.is(
  current_setting('workspace_creation.reuse_result')::jsonb #>> '{page,position}',
  '1', 'páginas rápidas sucessivas mantêm posições distintas'
);

select set_config(
  'workspace_creation.notebook_result',
  public.create_workspace_notebook(
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000003', 'Caderno adicional'
  )::text, true
);
select extensions.is(
  current_setting('workspace_creation.notebook_result')::jsonb #>> '{position}',
  '1', 'caderno usa posição seguinte sob bloqueio do grimório'
);

select set_config(
  'workspace_creation.chapter_result',
  public.create_workspace_chapter(
    '20000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000003', 'Capítulo adicional'
  )::text, true
);
select extensions.is(
  current_setting('workspace_creation.chapter_result')::jsonb #>> '{position}',
  '0', 'capítulo usa posição seguinte sob bloqueio do caderno'
);

select set_config(
  'workspace_creation.page_result',
  public.create_workspace_page(
    '30000000-0000-4000-8000-000000000003',
    '40000000-0000-4000-8000-000000000005', 'Página adicional'
  )::text, true
);
select extensions.is(
  current_setting('workspace_creation.page_result')::jsonb #>> '{position}',
  '0', 'página usa posição seguinte sob bloqueio do capítulo'
);

select extensions.throws_ok(
  $$select public.create_workspace_quick_page(
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000002',
    '50000000-0000-4000-8000-000000000003', 'Página não autorizada'
  )$$,
  'P0002', 'Caderno não encontrado.',
  'criação rápida recusa caderno de outro grimório/usuário'
);

reset role;
create function pg_temp.fail_workspace_quick_page_test()
returns trigger
language plpgsql
as $$
begin
  raise exception 'falha controlada na criação da página' using errcode = 'P0001';
end;
$$;

create trigger workspace_quick_page_test_failure
before insert on public.pages
for each row
when (new.title = 'Falha controlada')
execute function pg_temp.fail_workspace_quick_page_test();

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true
);
set local role authenticated;

select extensions.throws_ok(
  $$select public.create_workspace_quick_page(
    '10000000-0000-4000-8000-000000000004', null,
    '50000000-0000-4000-8000-000000000004', 'Falha controlada'
  )$$,
  'P0001', 'falha controlada na criação da página',
  'falha na página interrompe toda a criação rápida'
);

reset role;
select extensions.is(
  (select count(*)::integer from public.notebooks
   where grimoire_id = '10000000-0000-4000-8000-000000000004'),
  0, 'rollback remove o caderno criado antes da falha'
);
select extensions.is(
  (select count(*)::integer from public.chapters c
   join public.notebooks n on n.id = c.notebook_id
   where n.grimoire_id = '10000000-0000-4000-8000-000000000004'),
  0, 'rollback remove o capítulo criado antes da falha'
);
drop trigger workspace_quick_page_test_failure on public.pages;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}', true
);
set local role authenticated;

select set_config(
  'move_test.result',
  public.move_workspace_page(
    '40000000-0000-4000-8000-000000000001', 'down'
  )::text,
  true
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{moved_page,id}',
  '40000000-0000-4000-8000-000000000001',
  'movimento para baixo identifica moved_page'
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{moved_page,position}',
  '1',
  'movimento para baixo retorna a nova posição'
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{swapped_page,id}',
  '40000000-0000-4000-8000-000000000002',
  'movimento para baixo identifica swapped_page'
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{swapped_page,position}',
  '0',
  'movimento para baixo retorna a posição trocada'
);
select extensions.is(
  (select string_agg(position::text, ',' order by position)
   from public.pages
   where chapter_id = '30000000-0000-4000-8000-000000000001'),
  '0,1,2',
  'swap para baixo persiste posições únicas'
);

select set_config(
  'move_test.result',
  public.move_workspace_page(
    '40000000-0000-4000-8000-000000000001', 'up'
  )::text,
  true
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{moved_page,position}',
  '0',
  'movimento para cima retorna a nova posição'
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{swapped_page,position}',
  '1',
  'movimento para cima retorna a posição trocada'
);


select set_config(
  'move_test.result',
  public.move_workspace_page(
    '40000000-0000-4000-8000-000000000001', 'up'
  )::text,
  true
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{moved_page,position}',
  '0',
  'primeiro item mantém posição no limite superior'
);
select extensions.is(
  current_setting('move_test.result')::jsonb -> 'swapped_page',
  'null'::jsonb,
  'primeiro item retorna swapped_page nulo'
);

select set_config(
  'move_test.result',
  public.move_workspace_page(
    '40000000-0000-4000-8000-000000000003', 'down'
  )::text,
  true
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{moved_page,position}',
  '2',
  'último item mantém posição no limite inferior'
);
select extensions.is(
  current_setting('move_test.result')::jsonb -> 'swapped_page',
  'null'::jsonb,
  'último item retorna swapped_page nulo'
);

select set_config(
  'move_test.result',
  public.move_workspace_page(
    '49999999-9999-4999-8999-999999999999', 'down'
  )::text,
  true
);
select extensions.is(
  current_setting('move_test.result')::jsonb -> 'moved_page',
  'null'::jsonb,
  'página inexistente retorna moved_page nulo'
);

reset role;
select set_config(
  'request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',
  true
);
set local role authenticated;

select set_config(
  'move_test.result',
  public.move_workspace_page(
    '40000000-0000-4000-8000-000000000001', 'down'
  )::text,
  true
);
select extensions.is(
  current_setting('move_test.result')::jsonb -> 'moved_page',
  'null'::jsonb,
  'RLS oculta página de outro owner'
);

select set_config(
  'move_test.result',
  public.move_workspace_page(
    '40000000-0000-4000-8000-000000000004', 'down'
  )::text,
  true
);
select extensions.is(
  current_setting('move_test.result')::jsonb #>> '{moved_page,id}',
  '40000000-0000-4000-8000-000000000004',
  'owner correto consegue mover sua página'
);

select extensions.throws_ok(
  $$select public.move_workspace_page(
    '40000000-0000-4000-8000-000000000004', 'sideways'
  )$$,
  '22023',
  'Direção de movimento inválida.',
  'direção inválida falha explicitamente'
);

reset role;
select extensions.throws_ok(
  $$update public.pages set position = 0
    where id = '40000000-0000-4000-8000-000000000002'$$,
  '23505',
  null,
  'posição duplicada é rejeitada pelo banco'
);
select extensions.is(
  (select position from public.pages
   where id = '40000000-0000-4000-8000-000000000001'),
  0,
  'tentativa duplicada preserva posição da página solicitada'
);
select extensions.is(
  (select position from public.pages
   where id = '40000000-0000-4000-8000-000000000002'),
  1,
  'tentativa duplicada preserva posição da página vizinha'
);

create function pg_temp.fail_move_workspace_page_test()
returns trigger
language plpgsql
as $$
begin
  raise exception 'falha controlada durante swap'
    using errcode = 'P0001';
end;
$$;

create trigger move_workspace_page_test_failure
after update on public.pages
for each row
when (new.id = '40000000-0000-4000-8000-000000000002')
execute function pg_temp.fail_move_workspace_page_test();

select set_config(
  'request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;

select extensions.throws_ok(
  $$select public.move_workspace_page(
    '40000000-0000-4000-8000-000000000001', 'down'
  )$$,
  'P0001',
  'falha controlada durante swap',
  'falha controlada aborta a operação'
);
select extensions.is(
  (select position from public.pages
   where id = '40000000-0000-4000-8000-000000000001'),
  0,
  'rollback preserva posição original da página movida'
);
select extensions.is(
  (select position from public.pages
   where id = '40000000-0000-4000-8000-000000000002'),
  1,
  'rollback preserva posição original da página vizinha'
);

reset role;
drop trigger move_workspace_page_test_failure on public.pages;

select extensions.finish();
rollback;
