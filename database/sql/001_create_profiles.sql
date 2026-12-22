begin;

create table public.profiles (
    user_id uuid primary key
        references auth.users(id)
        on delete cascade,

    display_name text not null,

    created_at timestamptz not null
        default now(),

    constraint profiles_display_name_valid
        check (
            char_length(trim(display_name))
            between 2 and 80
            and display_name = trim(display_name)
        )
);

alter table public.profiles
    enable row level security;

revoke all privileges
    on table public.profiles
    from public, anon, authenticated, service_role;

grant select
    on table public.profiles
    to authenticated;

grant insert (user_id, display_name)
    on table public.profiles
    to authenticated;

grant update (display_name)
    on table public.profiles
    to authenticated;

create policy "profiles_select_own"
    on public.profiles
    for select
    to authenticated
    using ((select auth.uid()) = user_id);

create policy "profiles_insert_own"
    on public.profiles
    for insert
    to authenticated
    with check ((select auth.uid()) = user_id);

create policy "profiles_update_own"
    on public.profiles
    for update
    to authenticated
    using ((select auth.uid()) = user_id)
    with check ((select auth.uid()) = user_id);

commit;
