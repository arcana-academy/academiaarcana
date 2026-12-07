-- Lote 3 · Ajustes de Turmas apontados na revisão automática do #910.
-- Autorização da Fundadora em 07/12/2026 ("Pode fazer o lote 3"), como PR
-- rascunho. Aplicar no Supabase só com autorização própria.
-- Ver docs/architecture/AA-ARCH-ACESSOS-POR-VINCULO-ADR-V01.md.
--
-- O que muda (sem tabela nova, sem mudar permissões):
-- * join_classroom: trava a turma enquanto confere se está aberta (arquivar
--   ao mesmo tempo não deixa ninguém entrar numa turma fechada); dois cliques
--   simultâneos não dão erro; quem volta depois de sair ganha nova data de
--   entrada; professor que usa o próprio código só é levado à turma.
-- * leave_classroom e set_classroom_student_status: repetir o pedido já
--   atendido não dá erro.
-- * set_classroom_student_status: turma arquivada não aceita remover nem
--   readmitir (erro 'AA409').
-- * create_classroom: o mesmo envio repetido em poucos segundos devolve a
--   turma já criada, em vez de criar outra igual.

create or replace function private.join_classroom(p_join_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_window_seconds constant integer := 900;
  c_max_attempts constant integer := 10;
  v_actor uuid := (select auth.uid());
  v_window_start timestamptz;
  v_attempts integer;
  v_room_id uuid;
  v_existing public.classroom_members;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  v_window_start := pg_catalog.to_timestamp(
    pg_catalog.floor(
      extract(epoch from pg_catalog.now()) / c_window_seconds
    ) * c_window_seconds
  );

  delete from private.classroom_join_attempts a
   where a.subject_id = v_actor
     and a.window_start < v_window_start;

  insert into private.classroom_join_attempts as a (
    subject_id, window_start, attempt_count
  )
  values (v_actor, v_window_start, 1)
  on conflict (subject_id, window_start)
  do update set attempt_count = a.attempt_count + 1
  returning a.attempt_count into v_attempts;

  if v_attempts > c_max_attempts then
    raise exception using
      errcode = 'AA429',
      message = 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  end if;

  -- FOR SHARE: arquivar (UPDATE) espera esta entrada terminar, e vice-versa.
  select c.id into v_room_id
    from public.classrooms c
   where c.join_code = upper(btrim(coalesce(p_join_code, '')))
     and c.archived_at is null
     for share;

  if v_room_id is null then
    return null;
  end if;

  select * into v_existing
    from public.classroom_members m
   where m.classroom_id = v_room_id
     and m.member_id = v_actor
     for update;

  if not found then
    -- Dois envios ao mesmo tempo: o segundo encontra o vínculo já criado.
    insert into public.classroom_members (
      classroom_id, member_id, membership_role, status
    )
    values (v_room_id, v_actor, 'student', 'active')
    on conflict (classroom_id, member_id) do nothing;
    return v_room_id;
  end if;

  if v_existing.membership_role = 'teacher' then
    -- Quem ensina só é levado à própria turma (e a tentativa fica contada).
    return v_room_id;
  end if;

  if v_existing.status = 'removed' then
    -- Quem foi removido só volta se o professor o readmitir.
    raise exception using
      errcode = '42501', message = 'Entrada não permitida nesta sala.';
  end if;

  if v_existing.status = 'left' then
    update public.classroom_members
       set status = 'active', joined_at = now(), updated_at = now()
     where classroom_id = v_room_id and member_id = v_actor;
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
  v_status text;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  select m.status into v_status
    from public.classroom_members m
   where m.classroom_id = p_classroom_id
     and m.member_id = v_actor
     and m.membership_role = 'student'
     for update;

  if v_status is null then
    raise exception using
      errcode = 'P0002', message = 'Participação não encontrada.';
  end if;

  if v_status = 'active' then
    update public.classroom_members
       set status = 'left', updated_at = now()
     where classroom_id = p_classroom_id and member_id = v_actor;
  end if;
  -- 'left' ou 'removed': a pessoa já está fora; repetir não é erro.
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
  v_archived_at timestamptz;
  v_current text;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  if p_status not in ('active', 'removed') then
    raise exception using errcode = '22023', message = 'Estado inválido.';
  end if;

  select c.archived_at into v_archived_at
    from public.classrooms c
   where c.id = p_classroom_id and c.owner_id = v_actor
     for share;

  if not found then
    raise exception using
      errcode = '42501',
      message = 'Somente quem criou a sala pode fazer isso.';
  end if;

  if v_archived_at is not null then
    raise exception using
      errcode = 'AA409', message = 'Turma arquivada: alunos não mudam mais.';
  end if;

  select m.status into v_current
    from public.classroom_members m
   where m.classroom_id = p_classroom_id
     and m.member_id = p_student_id
     and m.membership_role = 'student'
     for update;

  if v_current is null then
    raise exception using
      errcode = 'P0002', message = 'Aluno não encontrado nesta sala.';
  end if;

  if v_current = p_status then
    return; -- Pedido repetido: já está como pedido.
  end if;

  -- Readmitir só quem foi removido; quem saiu entra de novo pelo código.
  if p_status = 'active' and v_current <> 'removed' then
    raise exception using
      errcode = 'P0002', message = 'Aluno não encontrado nesta sala.';
  end if;

  -- Remover só quem está ativo (quem já saiu não precisa ser removido).
  if p_status = 'removed' and v_current <> 'active' then
    return;
  end if;

  update public.classroom_members
     set status = p_status, updated_at = now()
   where classroom_id = p_classroom_id and member_id = p_student_id;
end;
$$;

create or replace function private.create_classroom(p_title text)
returns public.classrooms
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_repeat_window constant interval := interval '10 seconds';
  v_actor uuid := (select auth.uid());
  v_room public.classrooms;
begin
  if v_actor is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;

  -- Um pedido de criação por vez para cada pessoa.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('create_classroom:' || v_actor::text, 0)
  );

  select * into v_room
    from public.classrooms c
   where c.owner_id = v_actor
     and c.title = btrim(p_title)
     and c.archived_at is null
     and c.created_at > pg_catalog.now() - c_repeat_window
   order by c.created_at desc
   limit 1;

  if found then
    return v_room; -- Mesmo envio repetido: devolve a turma já criada.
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

-- As permissões das funções continuam as do lote 1 e 2
-- (create or replace mantém GRANT/REVOKE existentes).
