-- Lote 4 · Mural da turma (mensagens sem tempo real), item 6 da proposta
-- PROPOSTA-ACESSOS-SALA-DE-AULA-V01 ("Mural/mensagens da sala: avisos do
-- professor e perguntas, com denúncia e moderação").
-- Pedido da Fundadora em 13/12/2026 ("Ir para o próximo passo"), como PR
-- rascunho. Aplicar no Supabase só com autorização própria.
--
-- Regras:
-- * Só quem participa da turma agora (ativo) lê e escreve.
-- * Turma arquivada fica só para leitura.
-- * Texto puro, 1 a 1000 caracteres; sem fotos, arquivos ou links clicáveis.
-- * Sem mensagens privadas: tudo o que se escreve fica visível à turma e a
--   quem ensina.
-- * Ninguém recebe o identificador de quem escreveu: a leitura devolve só
--   "professor", "você" ou "aluno" (os alunos não se veem; AA-011).
-- * Quem escreveu pode apagar a própria mensagem; quem ensina pode ocultar
--   qualquer uma. A mensagem oculta continua guardada para a moderação.
-- * Aluno pode denunciar mensagem de outra pessoa; quem ensina vê o total.
-- * No máximo 5 mensagens por minuto por pessoa (erro 'AA429').
-- * Nenhum acesso direto às tabelas: tudo passa pelas funções abaixo.

create table public.classroom_posts (
  id uuid primary key default gen_random_uuid(),
  classroom_id uuid not null
    references public.classrooms (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  hidden_by uuid references auth.users (id) on delete set null
);

create index idx_classroom_posts_room_created
  on public.classroom_posts (classroom_id, created_at desc, id desc);
create index idx_classroom_posts_author_created
  on public.classroom_posts (author_id, created_at desc);

create table public.classroom_post_reports (
  post_id uuid not null
    references public.classroom_posts (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, reporter_id)
);

create index idx_classroom_post_reports_reporter
  on public.classroom_post_reports (reporter_id);

alter table public.classroom_posts enable row level security;
alter table public.classroom_post_reports enable row level security;

-- Sem políticas: com RLS ligado e sem GRANT, o site não lê nem escreve direto.
revoke all on public.classroom_posts from public, anon, authenticated;
revoke all on public.classroom_post_reports from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Leitura
-- ---------------------------------------------------------------------------

create or replace function private.list_classroom_posts(
  p_classroom_id uuid,
  p_limit integer,
  p_offset integer
)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_kind text,
  is_mine boolean,
  is_hidden boolean,
  report_count integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_role text;
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
  v_offset integer := least(greatest(coalesce(p_offset, 0), 0), 100000);
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  select m.membership_role into v_role
    from public.classroom_members m
   where m.classroom_id = p_classroom_id
     and m.member_id = v_actor
     and m.status = 'active';

  if v_role is null then
    raise exception using
      errcode = '42501', message = 'Você não participa desta turma.';
  end if;

  return query
    select p.id,
           -- Mensagem oculta: só quem ensina ainda lê o texto (moderação).
           case when p.hidden_at is null or v_role = 'teacher'
                then p.body else null end,
           p.created_at,
           case
             when p.author_id = v_actor then 'self'
             when exists (
               select 1 from public.classroom_members t
                where t.classroom_id = p.classroom_id
                  and t.member_id = p.author_id
                  and t.membership_role = 'teacher'
             ) then 'teacher'
             else 'student'
           end,
           p.author_id = v_actor,
           p.hidden_at is not null,
           case when v_role = 'teacher' then (
             select count(*)::integer
               from public.classroom_post_reports r
              where r.post_id = p.id
           ) else 0 end
      from public.classroom_posts p
     where p.classroom_id = p_classroom_id
       -- Aluno não vê as mensagens ocultas de outras pessoas.
       and (p.hidden_at is null or v_role = 'teacher')
     order by p.created_at desc, p.id desc
     limit v_limit
    offset v_offset;
end;
$$;

-- ---------------------------------------------------------------------------
-- Escrita
-- ---------------------------------------------------------------------------

create or replace function private.post_classroom_message(
  p_classroom_id uuid,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_max_per_minute constant integer := 5;
  v_actor uuid := (select auth.uid());
  v_body text := btrim(coalesce(p_body, ''));
  v_archived_at timestamptz;
  v_recent integer;
  v_id uuid;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  if char_length(v_body) not between 1 and 1000 then
    raise exception using
      errcode = '22023', message = 'Escreva de 1 a 1000 caracteres.';
  end if;

  -- FOR SHARE: arquivar a turma espera este envio terminar, e vice-versa.
  select c.archived_at into v_archived_at
    from public.classrooms c
    join public.classroom_members m
      on m.classroom_id = c.id
     and m.member_id = v_actor
     and m.status = 'active'
   where c.id = p_classroom_id
     for share of c;

  if not found then
    raise exception using
      errcode = '42501', message = 'Você não participa desta turma.';
  end if;

  if v_archived_at is not null then
    raise exception using
      errcode = 'AA409', message = 'Turma arquivada: o mural é só leitura.';
  end if;

  -- Um envio por vez para cada pessoa, para a contagem abaixo valer.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('classroom_post:' || v_actor::text, 0)
  );

  select count(*) into v_recent
    from public.classroom_posts p
   where p.author_id = v_actor
     and p.created_at > pg_catalog.now() - interval '1 minute';

  if v_recent >= c_max_per_minute then
    raise exception using
      errcode = 'AA429',
      message = 'Muitas mensagens seguidas. Aguarde um minuto.';
  end if;

  insert into public.classroom_posts (classroom_id, author_id, body)
  values (p_classroom_id, v_actor, v_body)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function private.hide_classroom_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_post public.classroom_posts;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  select * into v_post
    from public.classroom_posts p
   where p.id = p_post_id
     for update;

  -- Quem escreveu (se ainda participa) ou quem ensina na turma.
  if not found or not exists (
    select 1 from public.classroom_members m
     where m.classroom_id = v_post.classroom_id
       and m.member_id = v_actor
       and m.status = 'active'
       and (m.membership_role = 'teacher' or v_post.author_id = v_actor)
  ) then
    raise exception using
      errcode = 'P0002', message = 'Mensagem não encontrada.';
  end if;

  if v_post.hidden_at is not null then
    return; -- Já oculta: repetir não é erro.
  end if;

  update public.classroom_posts
     set hidden_at = now(), hidden_by = v_actor
   where id = p_post_id;
end;
$$;

create or replace function private.report_classroom_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_post public.classroom_posts;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  select * into v_post
    from public.classroom_posts p
   where p.id = p_post_id
     and p.hidden_at is null
     and p.author_id <> v_actor;

  if not found or not exists (
    select 1 from public.classroom_members m
     where m.classroom_id = v_post.classroom_id
       and m.member_id = v_actor
       and m.status = 'active'
  ) then
    raise exception using
      errcode = 'P0002', message = 'Mensagem não encontrada.';
  end if;

  insert into public.classroom_post_reports (post_id, reporter_id)
  values (p_post_id, v_actor)
  on conflict (post_id, reporter_id) do nothing;
end;
$$;

-- Fachadas públicas (SECURITY INVOKER) chamadas pelo site.

create or replace function public.list_classroom_posts(
  p_classroom_id uuid, p_limit integer, p_offset integer
)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_kind text,
  is_mine boolean,
  is_hidden boolean,
  report_count integer
)
language sql stable security invoker set search_path = ''
as $$
  select * from private.list_classroom_posts(p_classroom_id, p_limit, p_offset);
$$;

create or replace function public.post_classroom_message(
  p_classroom_id uuid, p_body text
)
returns uuid
language sql security invoker set search_path = ''
as $$ select private.post_classroom_message(p_classroom_id, p_body); $$;

create or replace function public.hide_classroom_post(p_post_id uuid)
returns void
language sql security invoker set search_path = ''
as $$ select private.hide_classroom_post(p_post_id); $$;

create or replace function public.report_classroom_post(p_post_id uuid)
returns void
language sql security invoker set search_path = ''
as $$ select private.report_classroom_post(p_post_id); $$;

-- Privilégios de execução: nada para public/anon; só authenticated.
do $$
declare
  v_fn text;
begin
  foreach v_fn in array array[
    'private.list_classroom_posts(uuid, integer, integer)',
    'private.post_classroom_message(uuid, text)',
    'private.hide_classroom_post(uuid)',
    'private.report_classroom_post(uuid)',
    'public.list_classroom_posts(uuid, integer, integer)',
    'public.post_classroom_message(uuid, text)',
    'public.hide_classroom_post(uuid)',
    'public.report_classroom_post(uuid)'
  ]
  loop
    execute format('revoke all on function %s from public, anon', v_fn);
    execute format('grant execute on function %s to authenticated', v_fn);
  end loop;
end;
$$;
