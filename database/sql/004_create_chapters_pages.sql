begin;

create table public.chapters (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    notebook_id uuid not null,
    title text not null,
    created_at timestamptz not null default now(),

    constraint chapters_title_valid
        check (char_length(title) between 2 and 120 and title = trim(title)),

    constraint chapters_notebook_owner_fk
        foreign key (notebook_id, user_id)
        references public.notebooks (id, user_id)
        on delete cascade,

    constraint chapters_id_user_unique unique (id, user_id)
);

create index chapters_owner_notebook_idx
    on public.chapters (user_id, notebook_id, created_at desc);

alter table public.chapters enable row level security;

revoke all on public.chapters from public, anon, authenticated;
grant select on public.chapters to authenticated;
grant insert (user_id, notebook_id, title)
    on public.chapters to authenticated;
grant update (title) on public.chapters to authenticated;

create policy "chapters_select_own"
    on public.chapters for select to authenticated
    using ((select auth.uid()) = user_id);

create policy "chapters_insert_own"
    on public.chapters for insert to authenticated
    with check ((select auth.uid()) = user_id);

create policy "chapters_update_own"
    on public.chapters for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);


create table public.pages (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    chapter_id uuid not null,
    title text not null,
    content text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint pages_title_valid
        check (char_length(title) between 1 and 160 and title = trim(title)),

    constraint pages_content_valid
        check (char_length(content) <= 1000000),

    constraint pages_chapter_owner_fk
        foreign key (chapter_id, user_id)
        references public.chapters (id, user_id)
        on delete cascade
);

create index pages_owner_chapter_idx
    on public.pages (user_id, chapter_id, created_at desc);

alter table public.pages enable row level security;

revoke all on public.pages from public, anon, authenticated;
grant select on public.pages to authenticated;
grant insert (user_id, chapter_id, title, content)
    on public.pages to authenticated;
grant update (title, content, updated_at)
    on public.pages to authenticated;

create policy "pages_select_own"
    on public.pages for select to authenticated
    using ((select auth.uid()) = user_id);

create policy "pages_insert_own"
    on public.pages for insert to authenticated
    with check ((select auth.uid()) = user_id);

create policy "pages_update_own"
    on public.pages for update to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

commit;
