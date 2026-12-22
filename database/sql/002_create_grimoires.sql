begin;

create table public.grimoires (
    id uuid primary key
        default gen_random_uuid(),

    user_id uuid not null
        references auth.users(id)
        on delete cascade,

    title text not null,

    description text not null
        default '',

    created_at timestamptz not null
        default now(),

    constraint grimoires_title_valid
        check (
            char_length(trim(title)) between 2 and 120
            and title = trim(title)
        ),

    constraint grimoires_description_valid
        check (
            char_length(description) <= 2000
        ),

    constraint grimoires_id_user_unique
        unique (id, user_id)
);

create index grimoires_user_created_idx
    on public.grimoires (user_id, created_at desc);

alter table public.grimoires
    enable row level security;

revoke all privileges
    on table public.grimoires
    from public, anon, authenticated, service_role;

grant select
    on table public.grimoires
    to authenticated;

grant insert (user_id, title, description)
    on table public.grimoires
    to authenticated;

grant update (title, description)
    on table public.grimoires
    to authenticated;

create policy "grimoires_select_own"
    on public.grimoires
    for select
    to authenticated
    using ((select auth.uid()) = user_id);

create policy "grimoires_insert_own"
    on public.grimoires
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

create policy "grimoires_update_own"
    on public.grimoires
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

commit;
