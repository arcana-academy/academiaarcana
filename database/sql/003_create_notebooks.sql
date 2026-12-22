begin;

create table public.notebooks (
    id uuid primary key
        default gen_random_uuid(),

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    grimoire_id uuid not null,

    title text not null,

    description text not null
        default '',

    created_at timestamptz not null
        default now(),

    constraint notebooks_title_valid
        check (
            char_length(title) between 2 and 120
            and title = trim(title)
        ),

    constraint notebooks_description_valid
        check (char_length(description) <= 2000),

    constraint notebooks_grimoire_owner_fk
        foreign key (grimoire_id, user_id)
        references public.grimoires (id, user_id)
        on delete cascade,

    constraint notebooks_id_user_unique
        unique (id, user_id)
);

create index notebooks_owner_grimoire_idx
    on public.notebooks
    (user_id, grimoire_id, created_at desc);

alter table public.notebooks
    enable row level security;

revoke all privileges
    on table public.notebooks
    from public, anon, authenticated, service_role;

grant select
    on table public.notebooks
    to authenticated;

grant insert (user_id, grimoire_id, title, description)
    on table public.notebooks
    to authenticated;

grant update (title, description)
    on table public.notebooks
    to authenticated;

create policy "notebooks_select_own"
    on public.notebooks
    for select
    to authenticated
    using ((select auth.uid()) = user_id);

create policy "notebooks_insert_own"
    on public.notebooks
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

create policy "notebooks_update_own"
    on public.notebooks
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

commit;
