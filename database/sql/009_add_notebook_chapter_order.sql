-- AA-ET17.12D.7A.4.17
-- Guarda a ordem manual dos capítulos no próprio caderno, do mesmo modo que
-- a 008 fez com as páginas no capítulo.
-- Não altera nem apaga nenhum registro existente: a lista começa vazia e,
-- enquanto estiver vazia, a tela do caderno continua como antes.
--
-- A política notebooks_update_own continua limitando a gravação à própria conta.
begin;

alter table public.notebooks
    add column chapter_order uuid[] not null default '{}'
    constraint notebooks_chapter_order_valid check (
        cardinality(chapter_order) <= 1000
        and array_position(chapter_order, null) is null
    );

grant update (chapter_order) on public.notebooks to authenticated;

commit;
