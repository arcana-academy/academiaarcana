-- AA-ET17.12D.7A.4.19
-- Guarda o texto anterior de uma página quando ele é substituído.
-- Não altera nem apaga nenhuma página: o histórico começa vazio.
begin;

create table public.page_versions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    page_id uuid not null references public.pages(id) on delete cascade,
    title text not null,
    content text not null,
    -- Momento em que este texto deixou de ser o atual.
    replaced_at timestamptz not null default now()
);

create index page_versions_page_idx
    on public.page_versions (page_id, replaced_at desc);

create index page_versions_user_idx
    on public.page_versions (user_id);

alter table public.page_versions enable row level security;

-- A aplicação só lê o histórico; quem grava é o gatilho abaixo.
revoke all on public.page_versions
    from public, anon, authenticated, service_role;
grant select on public.page_versions to authenticated;

create policy "page_versions_select_own"
    on public.page_versions for select to authenticated
    using ((select auth.uid()) = user_id);

-- security definer: grava no histórico sem dar essa permissão à aplicação.
-- Usa apenas os dados da própria página que está sendo alterada.
create function public.keep_page_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    -- Salvamentos seguidos contam como uma edição só: guarda no máximo uma
    -- versão a cada 5 minutos. Guarda sempre quando mais da metade do texto
    -- some ou quando uma versão antiga está sendo recuperada.
    if char_length(new.content) >= char_length(old.content) / 2
        and exists (
            select 1 from public.page_versions v
            where v.page_id = old.id
              and v.replaced_at > now() - interval '5 minutes'
        )
        and not exists (
            select 1 from public.page_versions v
            where v.page_id = old.id
              and v.title = new.title
              and v.content = new.content
        )
    then
        return null;
    end if;

    insert into public.page_versions (user_id, page_id, title, content)
    values (old.user_id, old.id, old.title, old.content);

    -- Mantém as 30 versões mais recentes de cada página.
    delete from public.page_versions v
    where v.page_id = old.id
      and v.id not in (
          select r.id from public.page_versions r
          where r.page_id = old.id
          order by r.replaced_at desc, r.id desc
          limit 30
      );

    return null;
end;
$$;

revoke all on function public.keep_page_version()
    from public, anon, authenticated, service_role;

create trigger pages_keep_version
    after update of title, content on public.pages
    for each row
    when (
        old.content <> ''
        and (old.title, old.content) is distinct from (new.title, new.content)
    )
    execute function public.keep_page_version();

commit;
