-- Lote 2 · Limite de tentativas para entrar em sala pelo código.
-- Autorização da Fundadora em 06/12/2026 ("Tudo": lote 2 = telas de Turmas +
-- limite de tentativas do código).
-- Ver docs/architecture/AA-ARCH-ACESSOS-POR-VINCULO-ADR-V01.md.
--
-- Por quê: o código tem 8 caracteres de 32 símbolos (~1,1 trilhão de
-- combinações), mas sem limite uma conta poderia testar códigos sem parar.
--
-- Como:
-- * Cada conta pode tentar no máximo 10 códigos a cada 15 minutos (janela
--   fixa). Acertos também contam.
-- * Código inexistente (ou de sala arquivada) passa a devolver NULL em vez de
--   erro. Um erro desfaria a transação e apagaria a contagem da tentativa.
-- * Ao passar do limite, a função recusa com o código 'AA429'.
-- * A contagem fica em `private`, fora do alcance da API de dados.
-- * Não depende de `consume_api_rate_limit` (20261024181000), que ainda não
--   está no banco de produção.

create table private.classroom_join_attempts (
  subject_id uuid not null references auth.users (id) on delete cascade,
  window_start timestamptz not null,
  attempt_count integer not null default 0 check (attempt_count >= 0),
  primary key (subject_id, window_start)
);

revoke all on private.classroom_join_attempts from public, anon, authenticated;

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

  -- Janelas antigas desta conta não servem mais.
  delete from private.classroom_join_attempts a
   where a.subject_id = v_actor
     and a.window_start < v_window_start;

  -- O upsert trava a linha: tentativas simultâneas não se perdem.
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

  select c.id into v_room_id
    from public.classrooms c
   where c.join_code = upper(btrim(coalesce(p_join_code, '')))
     and c.archived_at is null;

  if v_room_id is null then
    -- Sem erro, para a tentativa continuar contada.
    return null;
  end if;

  select * into v_existing
    from public.classroom_members m
   where m.classroom_id = v_room_id
     and m.member_id = v_actor
   for update;

  if found then
    if v_existing.membership_role = 'teacher' then
      raise exception using
        errcode = '22023', message = 'Você já é professor desta sala.';
    elsif v_existing.status = 'removed' then
      -- Quem foi removido pelo professor só volta se o professor o readmitir.
      raise exception using
        errcode = '42501', message = 'Entrada não permitida nesta sala.';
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

revoke all on function private.join_classroom(text) from public, anon;
grant execute on function private.join_classroom(text) to authenticated;
