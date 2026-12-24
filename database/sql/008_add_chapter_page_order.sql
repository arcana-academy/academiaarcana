-- AA-ET17.12D.7A.4.16
-- Guarda a ordem manual das páginas no próprio capítulo.
-- Não altera nem apaga nenhum registro existente: a lista começa vazia e,
-- enquanto estiver vazia, vale a ordem de criação.
--
-- A ordem fica no capítulo, e não em cada página, para que organizar:
--   * seja uma única gravação (nunca fica pela metade);
--   * não mude pages.updated_at, que controla edições em outra aba.
--
-- A política chapters_update_own continua limitando a gravação à própria conta.
begin;

alter table public.chapters
    add column page_order uuid[] not null default '{}'
    constraint chapters_page_order_valid check (
        cardinality(page_order) <= 1000
        and array_position(page_order, null) is null
    );

grant update (page_order) on public.chapters to authenticated;

commit;
