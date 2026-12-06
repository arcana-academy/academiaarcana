-- Lote 1 · Salas (professor → sala → alunos) e vínculos de mentoria/tutoria.
-- Decisão da Fundadora em 06/12/2026: um login só; papéis liberados por vínculo
-- aceito. Ver docs/architecture/AA-ARCH-ACESSOS-POR-VINCULO-ADR-V01.md.
--
-- Escopo deliberadamente mínimo:
-- * Não há tabela de responsáveis, idade ou consentimento (depende de AA-011).
-- * Não há nomes, e-mails ou dados de estudo: só identificadores e estados.
-- * O cliente não escreve direto nas tabelas; toda escrita passa por funções
--   que conferem quem está pedindo (auth.uid()) e o estado atual do vínculo.
-- * Professor vê a lista de membros da própria sala; aluno vê só a própria
--   linha (não vê colegas).

create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  join_code text not null unique check (join_code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_classrooms_owner on public.classrooms (owner_id);

create table public.classroom_members (
  classroom_id uuid not null
    references public.classrooms (id) on delete cascade,
  member_id uuid not null references auth.users (id) on delete cascade,
  membership_role text not null
    check (membership_role in ('teacher', 'student')),
  status text not null default 'active'
    check (status in ('active', 'left', 'removed')),
  joined_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (classroom_id, member_id)
);

create index idx_classroom_members_member
  on public.classroom_members (member_id, status);

create table public.mentorship_links (
  id uuid primary key default gen_random_uuid(),
  mentor_id uuid not null references auth.users (id) on delete cascade,
  learner_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('mentor', 'tutor')),
  status text not null default 'pending'
    check (status in ('pending', 'active', 'declined', 'ended')),
  requested_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (mentor_id <> learner_id),
  check (requested_by in (mentor_id, learner_id))
);

-- No máximo um vínculo aberto (pendente ou ativo) por par e tipo.
create unique index uq_mentorship_links_open_pair
  on public.mentorship_links (mentor_id, learner_id, kind)
  where status in ('pending', 'active');

create index idx_mentorship_links_mentor
  on public.mentorship_links (mentor_id, status);
create index idx_mentorship_links_learner
  on public.mentorship_links (learner_id, status);

-- ---------------------------------------------------------------------------
-- Funções auxiliares de RLS (evitam recursão entre políticas)
-- ---------------------------------------------------------------------------

create or replace function private.is_active_classroom_member(
  p_classroom_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.classroom_members m
     where m.classroom_id = p_classroom_id
       and m.member_id = (select auth.uid())
       and m.status = 'active'
  );
$$;

create or replace function private.is_active_classroom_teacher(
  p_classroom_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.classroom_members m
     where m.classroom_id = p_classroom_id
       and m.member_id = (select auth.uid())
       and m.membership_role = 'teacher'
       and m.status = 'active'
  );
$$;

-- ---------------------------------------------------------------------------
-- RLS e privilégios: só leitura direta; escrita apenas pelas funções abaixo.
-- ---------------------------------------------------------------------------

alter table public.classrooms enable row level security;
alter table public.classroom_members enable row level security;
alter table public.mentorship_links enable row level security;

create policy classrooms_select_active_member
  on public.classrooms for select to authenticated
  using ((select private.is_active_classroom_member(id)));

create policy classroom_members_select_self_or_teacher
  on public.classroom_members for select to authenticated
  using (
    member_id = (select auth.uid())
    or (select private.is_active_classroom_teacher(classroom_id))
  );

create policy mentorship_links_select_participant
  on public.mentorship_links for select to authenticated
  using (
    mentor_id = (select auth.uid())
    or learner_id = (select auth.uid())
  );

revoke all on public.classrooms from anon, authenticated;
revoke all on public.classroom_members from anon, authenticated;
revoke all on public.mentorship_links from anon, authenticated;

grant select on public.classrooms to authenticated;
grant select on public.classroom_members to authenticated;
grant select on public.mentorship_links to authenticated;

-- ---------------------------------------------------------------------------
-- Operações (núcleo SECURITY DEFINER em private; fachada INVOKER em public)
-- ---------------------------------------------------------------------------

create or replace function private.new_classroom_join_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  -- Bytes de gen_random_uuid() (gerador criptográfico); só os bytes sem bits
  -- fixos de versão/variante. 256 é múltiplo de 32, então não há viés.
  v_positions constant integer[] := array[0, 1, 2, 3, 4, 5, 9, 10];
  v_bytes bytea;
  v_code text;
  v_i integer;
begin
  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_code := '';
    foreach v_i in array v_positions loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_bytes, v_i) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.classrooms c where c.join_code = v_code);
  end loop;
  return v_code;
end;
$$;

create or replace function private.create_classroom(p_title text)
returns public.classrooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_room public.classrooms;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  insert into public.classrooms (owner_id, title, join_code)
  values (v_actor, btrim(p_title), private.new_classroom_join_code())
  returning * into v_room;

  insert into public.classroom_members (
    classroom_id, member_id, membership_role, status
  )
  values (v_room.id, v_actor, 'teacher', 'active');

  return v_room;
end;
$$;

create or replace function private.join_classroom(p_join_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_room_id uuid;
  v_existing public.classroom_members;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  select c.id into v_room_id
    from public.classrooms c
   where c.join_code = upper(btrim(p_join_code))
     and c.archived_at is null;

  if v_room_id is null then
    raise exception using errcode = 'P0002', message = 'Sala não encontrada.';
  end if;

  select * into v_existing
    from public.classroom_members m
   where m.classroom_id = v_room_id
     and m.member_id = v_actor
   for update;

  if found then
    if v_existing.membership_role = 'teacher' then
      raise exception using errcode = '22023', message = 'Você já é professor desta sala.';
    elsif v_existing.status = 'removed' then
      -- Quem foi removido pelo professor só volta se o professor o readmitir.
      raise exception using errcode = '42501', message = 'Entrada não permitida nesta sala.';
    elsif v_existing.status = 'left' then
      update public.classroom_members
         set status = 'active', updated_at = now()
       where classroom_id = v_room_id and member_id = v_actor;
    end if;
  else
    insert into public.classroom_members (
    classroom_id, member_id, membership_role, status
  )
    values (v_room_id, v_actor, 'student', 'active');
  end if;

  return v_room_id;
end;
$$;

create or replace function private.leave_classroom(p_classroom_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  update public.classroom_members
     set status = 'left', updated_at = now()
   where classroom_id = p_classroom_id
     and member_id = v_actor
     and membership_role = 'student'
     and status = 'active';

  if not found then
    raise exception using errcode = 'P0002', message = 'Participação não encontrada.';
  end if;
end;
$$;

create or replace function private.set_classroom_student_status(
  p_classroom_id uuid,
  p_student_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  if p_status not in ('active', 'removed') then
    raise exception using errcode = '22023', message = 'Estado inválido.';
  end if;

  if not exists (
    select 1 from public.classrooms c
     where c.id = p_classroom_id and c.owner_id = v_actor
  ) then
    raise exception using errcode = '42501', message = 'Somente quem criou a sala pode fazer isso.';
  end if;

  update public.classroom_members
     set status = p_status, updated_at = now()
   where classroom_id = p_classroom_id
     and member_id = p_student_id
     and membership_role = 'student'
     -- Readmitir só quem foi removido; quem saiu por conta própria entra de novo pelo código.
     and status = case when p_status = 'active' then 'removed' else 'active' end;

  if not found then
    raise exception using errcode = 'P0002', message = 'Aluno não encontrado nesta sala.';
  end if;
end;
$$;

create or replace function private.archive_classroom(p_classroom_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  update public.classrooms
     set archived_at = coalesce(archived_at, now()), updated_at = now()
   where id = p_classroom_id and owner_id = v_actor;

  if not found then
    raise exception using errcode = '42501', message = 'Somente quem criou a sala pode fazer isso.';
  end if;
end;
$$;

create or replace function private.request_mentorship(
  p_other_user_id uuid,
  p_kind text,
  p_i_am text
)
returns public.mentorship_links
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_link public.mentorship_links;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  if p_i_am not in ('mentor', 'learner') then
    raise exception using errcode = '22023', message = 'Papel inválido.';
  end if;

  if p_other_user_id is null or p_other_user_id = v_actor then
    raise exception using errcode = '22023', message = 'Convite inválido.';
  end if;

  insert into public.mentorship_links (mentor_id, learner_id, kind, status, requested_by)
  values (
    case when p_i_am = 'mentor' then v_actor else p_other_user_id end,
    case when p_i_am = 'learner' then v_actor else p_other_user_id end,
    p_kind,
    'pending',
    v_actor
  )
  returning * into v_link;

  return v_link;
end;
$$;

create or replace function private.respond_mentorship(
  p_link_id uuid,
  p_accept boolean
)
returns public.mentorship_links
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_link public.mentorship_links;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  -- Só a outra pessoa (quem recebeu o convite) responde.
  update public.mentorship_links l
     set status = case when p_accept then 'active' else 'declined' end,
         updated_at = now()
   where l.id = p_link_id
     and l.status = 'pending'
     and l.requested_by <> v_actor
     and v_actor in (l.mentor_id, l.learner_id)
  returning * into v_link;

  if not found then
    raise exception using errcode = 'P0002', message = 'Convite não encontrado.';
  end if;

  return v_link;
end;
$$;

create or replace function private.end_mentorship(p_link_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  -- Qualquer um dos dois pode encerrar, ou cancelar um convite pendente.
  update public.mentorship_links l
     set status = 'ended', updated_at = now()
   where l.id = p_link_id
     and l.status in ('pending', 'active')
     and v_actor in (l.mentor_id, l.learner_id);

  if not found then
    raise exception using errcode = 'P0002', message = 'Vínculo não encontrado.';
  end if;
end;
$$;

-- Fachadas públicas (SECURITY INVOKER) chamadas pelo site.

create or replace function public.create_classroom(p_title text)
returns public.classrooms
language sql security invoker set search_path = ''
as $$ select * from private.create_classroom(p_title); $$;

create or replace function public.join_classroom(p_join_code text)
returns uuid
language sql security invoker set search_path = ''
as $$ select private.join_classroom(p_join_code); $$;

create or replace function public.leave_classroom(p_classroom_id uuid)
returns void
language sql security invoker set search_path = ''
as $$ select private.leave_classroom(p_classroom_id); $$;

create or replace function public.set_classroom_student_status(
  p_classroom_id uuid, p_student_id uuid, p_status text
)
returns void
language sql security invoker set search_path = ''
as $$
  select private.set_classroom_student_status(
    p_classroom_id, p_student_id, p_status
  );
$$;

create or replace function public.archive_classroom(p_classroom_id uuid)
returns void
language sql security invoker set search_path = ''
as $$ select private.archive_classroom(p_classroom_id); $$;

create or replace function public.request_mentorship(
  p_other_user_id uuid, p_kind text, p_i_am text
)
returns public.mentorship_links
language sql security invoker set search_path = ''
as $$
  select * from private.request_mentorship(p_other_user_id, p_kind, p_i_am);
$$;

create or replace function public.respond_mentorship(
  p_link_id uuid,
  p_accept boolean
)
returns public.mentorship_links
language sql security invoker set search_path = ''
as $$ select * from private.respond_mentorship(p_link_id, p_accept); $$;

create or replace function public.end_mentorship(p_link_id uuid)
returns void
language sql security invoker set search_path = ''
as $$ select private.end_mentorship(p_link_id); $$;

-- Privilégios de execução: nada para public/anon; só authenticated.
do $$
declare
  v_fn text;
begin
  foreach v_fn in array array[
    'private.is_active_classroom_member(uuid)',
    'private.is_active_classroom_teacher(uuid)',
    'private.new_classroom_join_code()',
    'private.create_classroom(text)',
    'private.join_classroom(text)',
    'private.leave_classroom(uuid)',
    'private.set_classroom_student_status(uuid, uuid, text)',
    'private.archive_classroom(uuid)',
    'private.request_mentorship(uuid, text, text)',
    'private.respond_mentorship(uuid, boolean)',
    'private.end_mentorship(uuid)',
    'public.create_classroom(text)',
    'public.join_classroom(text)',
    'public.leave_classroom(uuid)',
    'public.set_classroom_student_status(uuid, uuid, text)',
    'public.archive_classroom(uuid)',
    'public.request_mentorship(uuid, text, text)',
    'public.respond_mentorship(uuid, boolean)',
    'public.end_mentorship(uuid)'
  ]
  loop
    execute format('revoke all on function %s from public, anon', v_fn);
    execute format('grant execute on function %s to authenticated', v_fn);
  end loop;
end;
$$;

-- O gerador de código é interno: nem authenticated chama direto.
revoke execute on function private.new_classroom_join_code() from authenticated;
