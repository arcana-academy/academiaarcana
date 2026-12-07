-- Workspace hierarchy creation: atomic quick-create and parent-row serialization.
-- Candidate migration for review. CI applies it only to disposable local Supabase.
-- Never apply to hosted Supabase without separate authorization.

create or replace function public.create_workspace_notebook(
  p_grimoire_id uuid, p_notebook_id uuid, p_title text
)
returns jsonb
language plpgsql volatile security invoker
set search_path = ''
as $$
declare
  v_parent_id uuid;
  v_position integer;
  v_notebook public.notebooks%rowtype;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Autenticação necessária.';
  end if;
  if p_grimoire_id is null or p_notebook_id is null
    or nullif(btrim(p_title), '') is null then
    raise exception using errcode = '22023', message = 'Dados do caderno inválidos.';
  end if;

  select g.id into v_parent_id
  from public.grimoires as g
  where g.id = p_grimoire_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Grimório não encontrado.';
  end if;

  select coalesce(max(n.position) + 1, 0) into v_position
  from public.notebooks as n
  where n.grimoire_id = p_grimoire_id;

  insert into public.notebooks (id, grimoire_id, title, position)
  values (p_notebook_id, p_grimoire_id, btrim(p_title), v_position)
  returning * into v_notebook;

  return to_jsonb(v_notebook);
end;
$$;

create or replace function public.create_workspace_chapter(
  p_notebook_id uuid, p_chapter_id uuid, p_title text
)
returns jsonb
language plpgsql volatile security invoker
set search_path = ''
as $$
declare
  v_parent_id uuid;
  v_position integer;
  v_chapter public.chapters%rowtype;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Autenticação necessária.';
  end if;
  if p_notebook_id is null or p_chapter_id is null
    or nullif(btrim(p_title), '') is null then
    raise exception using errcode = '22023', message = 'Dados do capítulo inválidos.';
  end if;

  select n.id into v_parent_id
  from public.notebooks as n
  where n.id = p_notebook_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Caderno não encontrado.';
  end if;

  select coalesce(max(c.position) + 1, 0) into v_position
  from public.chapters as c
  where c.notebook_id = p_notebook_id;

  insert into public.chapters (id, notebook_id, title, position)
  values (p_chapter_id, p_notebook_id, btrim(p_title), v_position)
  returning * into v_chapter;

  return to_jsonb(v_chapter);
end;
$$;

create or replace function public.create_workspace_page(
  p_chapter_id uuid, p_page_id uuid, p_title text
)
returns jsonb
language plpgsql volatile security invoker
set search_path = ''
as $$
declare
  v_parent_id uuid;
  v_position integer;
  v_page public.pages%rowtype;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Autenticação necessária.';
  end if;
  if p_chapter_id is null or p_page_id is null
    or nullif(btrim(p_title), '') is null then
    raise exception using errcode = '22023', message = 'Dados da página inválidos.';
  end if;

  select c.id into v_parent_id
  from public.chapters as c
  where c.id = p_chapter_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Capítulo não encontrado.';
  end if;

  select coalesce(max(p.position) + 1, 0) into v_position
  from public.pages as p
  where p.chapter_id = p_chapter_id;

  insert into public.pages (id, chapter_id, title, content, position)
  values (
    p_page_id, p_chapter_id, btrim(p_title),
    jsonb_build_object(
      'type', 'document',
      'blocks', jsonb_build_array(
        jsonb_build_object('type', 'paragraph', 'content', '')
      )
    ),
    v_position
  )
  returning * into v_page;

  return to_jsonb(v_page);
end;
$$;

create or replace function public.create_workspace_quick_page(
  p_grimoire_id uuid, p_notebook_id uuid, p_page_id uuid, p_title text
)
returns jsonb
language plpgsql volatile security invoker
set search_path = ''
as $$
declare
  v_parent_id uuid;
  v_notebook public.notebooks%rowtype;
  v_chapter public.chapters%rowtype;
  v_notebook_created boolean := false;
  v_chapter_created boolean := false;
  v_position integer;
  v_page jsonb;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Autenticação necessária.';
  end if;
  if p_grimoire_id is null or p_page_id is null
    or nullif(btrim(p_title), '') is null then
    raise exception using errcode = '22023', message = 'Dados da página inválidos.';
  end if;

  -- Stable lock order: grimoire -> notebook -> chapter.
  select g.id into v_parent_id
  from public.grimoires as g
  where g.id = p_grimoire_id
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Grimório não encontrado.';
  end if;

  if p_notebook_id is not null then
    select n.* into v_notebook
    from public.notebooks as n
    where n.id = p_notebook_id and n.grimoire_id = p_grimoire_id
    for update;

    if not found then
      raise exception using errcode = 'P0002', message = 'Caderno não encontrado.';
    end if;
  else
    select n.* into v_notebook
    from public.notebooks as n
    where n.grimoire_id = p_grimoire_id and n.title = 'Geral'
    order by n.position, n.id
    limit 1
    for update;

    if not found then
      select coalesce(max(n.position) + 1, 0) into v_position
      from public.notebooks as n
      where n.grimoire_id = p_grimoire_id;

      insert into public.notebooks (grimoire_id, title, position)
      values (p_grimoire_id, 'Geral', v_position)
      returning * into v_notebook;
      v_notebook_created := true;
    end if;
  end if;

  select c.* into v_chapter
  from public.chapters as c
  where c.notebook_id = v_notebook.id and c.title = 'Geral'
  order by c.position, c.id
  limit 1
  for update;

  if not found then
    select coalesce(max(c.position) + 1, 0) into v_position
    from public.chapters as c
    where c.notebook_id = v_notebook.id;

    insert into public.chapters (notebook_id, title, position)
    values (v_notebook.id, 'Geral', v_position)
    returning * into v_chapter;
    v_chapter_created := true;
  end if;

  -- Same transaction: any later error rolls back newly inserted levels.
  v_page := public.create_workspace_page(v_chapter.id, p_page_id, p_title);

  return jsonb_build_object(
    'notebook', to_jsonb(v_notebook),
    'notebook_created', v_notebook_created,
    'chapter', to_jsonb(v_chapter),
    'chapter_created', v_chapter_created,
    'page', v_page
  );
end;
$$;

revoke all on function public.create_workspace_notebook(uuid, uuid, text)
  from public, anon, service_role;
revoke all on function public.create_workspace_chapter(uuid, uuid, text)
  from public, anon, service_role;
revoke all on function public.create_workspace_page(uuid, uuid, text)
  from public, anon, service_role;
revoke all on function public.create_workspace_quick_page(uuid, uuid, uuid, text)
  from public, anon, service_role;

grant execute on function public.create_workspace_notebook(uuid, uuid, text)
  to authenticated;
grant execute on function public.create_workspace_chapter(uuid, uuid, text)
  to authenticated;
grant execute on function public.create_workspace_page(uuid, uuid, text)
  to authenticated;
grant execute on function public.create_workspace_quick_page(uuid, uuid, uuid, text)
  to authenticated;
