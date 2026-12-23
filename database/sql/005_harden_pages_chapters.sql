-- Aplicada no Supabase em 2026-12-23, com aprovação da Fundadora.
-- Não altera nem apaga nenhum registro existente.
begin;

-- 1. Alinha chapters e pages com profiles, grimoires e notebooks:
--    a chave de serviço fica sem nenhum privilégio nessas tabelas.
revoke all privileges
    on table public.chapters, public.pages
    from service_role;

-- 2. A data de atualização da página passa a ser definida pelo banco,
--    e não pelo valor enviado pela aplicação.
create function public.set_page_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
    new.updated_at := now();
    return new;
end;
$$;

revoke all on function public.set_page_updated_at()
    from public, anon, authenticated, service_role;

create trigger pages_set_updated_at
    before update on public.pages
    for each row
    execute function public.set_page_updated_at();

-- 3. Tabelas novas criadas pelo papel postgres deixam de nascer com
--    TRUNCATE e outros privilégios para os papéis da API.
alter default privileges for role postgres in schema public
    revoke all on tables from anon, authenticated, service_role;

commit;
