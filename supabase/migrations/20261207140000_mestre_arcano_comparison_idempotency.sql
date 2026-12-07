-- Shared across application instances. Keys and results belong to auth.uid(),
-- never to an identity supplied by the caller. A reservation is never taken
-- over during its 24-hour lifetime, even if the worker dies after billing.
-- Candidate migration (DRAFT/NO-GO): CI applies only to disposable local DB.
-- Never apply to hosted Supabase without separate Founder authorization.
create schema if not exists private;

create table private.mestre_comparison_requests (
  subject_id uuid not null references auth.users (id) on delete cascade,
  request_key text not null,
  input_hash text not null,
  created_at timestamptz not null default now(),
  response_status integer,
  response_body jsonb,
  retry_after text,
  primary key (subject_id, request_key)
);

create index mestre_comparison_requests_created_at_idx
  on private.mestre_comparison_requests (created_at);

revoke all on private.mestre_comparison_requests
  from public, anon, authenticated, service_role;

create function public.begin_mestre_comparison(
  p_key text,
  p_input_hash text
)
returns table (
  state text,
  response_status integer,
  response_body jsonb,
  retry_after text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_row private.mestre_comparison_requests%rowtype;
  v_inserted integer;
begin
  if v_user is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;
  if p_key is null
    or p_key !~ '^[A-Za-z0-9._~-]{1,128}$'
    or p_input_hash is null
    or p_input_hash !~ '^[0-9a-f]{64}$'
  then
    raise exception using
      errcode = '22023',
      message = 'Chave ou hash inválido.';
  end if;

  -- Serialize per user: the limit also bounds direct RPC calls that never
  -- finish. Prune a bounded batch globally so inactive users' data expires.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text, 0)
  );

  delete from private.mestre_comparison_requests
  where (subject_id, request_key) in (
    select r.subject_id, r.request_key
    from private.mestre_comparison_requests as r
    where r.created_at < now() - interval '24 hours'
    order by r.created_at
    limit 100
    for update skip locked
  );

  -- Expire this user's remaining rows even if the global batch was full.
  delete from private.mestre_comparison_requests as r
  where (r.subject_id, r.request_key) in (
    select expired.subject_id, expired.request_key
    from private.mestre_comparison_requests as expired
    where expired.subject_id = v_user
      and expired.created_at < now() - interval '24 hours'
    for update skip locked
  );

  select * into v_row
  from private.mestre_comparison_requests as r
  where r.subject_id = v_user
    and r.request_key = p_key;

  if found then
    -- A concurrent global cleanup may have locked this expired row.
    if v_row.created_at < now() - interval '24 hours' then
      return query
        select 'capacity'::text, null::integer, null::jsonb, null::text;
    elsif v_row.input_hash <> p_input_hash then
      return query
        select 'conflict'::text, null::integer, null::jsonb, null::text;
    elsif v_row.response_status is null then
      return query
        select 'pending'::text, null::integer, null::jsonb, null::text;
    else
      return query
        select
          'completed'::text,
          v_row.response_status,
          v_row.response_body,
          v_row.retry_after;
    end if;
    return;
  end if;

  if (
    select count(*)
    from private.mestre_comparison_requests as r
    where r.subject_id = v_user
  ) >= 100 then
    return query
      select 'capacity'::text, null::integer, null::jsonb, null::text;
    return;
  end if;

  insert into private.mestre_comparison_requests (
    subject_id,
    request_key,
    input_hash
  )
  values (v_user, p_key, p_input_hash)
  on conflict do nothing;

  get diagnostics v_inserted = row_count;
  if v_inserted <> 1 then
    raise exception 'Falha ao reservar operação.';
  end if;

  return query
    select 'started'::text, null::integer, null::jsonb, null::text;
end;
$$;

create function public.finish_mestre_comparison(
  p_key text,
  p_input_hash text,
  p_status integer,
  p_body jsonb,
  p_retry_after text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception using errcode = '42501', message = 'Não autenticado.';
  end if;
  if p_key is null
    or p_key !~ '^[A-Za-z0-9._~-]{1,128}$'
    or p_input_hash is null
    or p_input_hash !~ '^[0-9a-f]{64}$'
    or p_status is null
    or p_status not in (200, 429, 502, 503)
    or p_body is null
    or pg_catalog.octet_length(p_body::text) > 262144
    or (p_retry_after is not null and p_retry_after !~ '^[0-9]{1,6}$')
  then
    raise exception using errcode = '22023', message = 'Resposta inválida.';
  end if;

  update private.mestre_comparison_requests as r
  set
    response_status = p_status,
    response_body = p_body,
    retry_after = p_retry_after
  where r.subject_id = v_user
    and r.request_key = p_key
    and r.input_hash = p_input_hash
    and r.response_status is null
    and r.created_at >= now() - interval '24 hours';

  return found;
end;
$$;

revoke all on function public.begin_mestre_comparison(text, text)
  from public, anon, service_role;
revoke all on function public.finish_mestre_comparison(
  text, text, integer, jsonb, text
)
  from public, anon, service_role;
grant execute on function public.begin_mestre_comparison(text, text)
  to authenticated;
grant execute on function public.finish_mestre_comparison(
  text, text, integer, jsonb, text
)
  to authenticated;
