-- AA-ET17.12D.7A.4.22
-- Guarda a ordem manual dos cadernos no próprio grimório, do mesmo modo que
-- a 009 fez com os capítulos no caderno.
-- Não altera nem apaga nenhum registro existente: a lista começa vazia e,
-- enquanto estiver vazia, a tela do grimório continua como antes.
--
-- A política grimoires_update_own continua limitando a gravação à própria conta.
begin;

alter table public.grimoires
    add column notebook_order uuid[] not null default '{}'
    constraint grimoires_notebook_order_valid check (
        cardinality(notebook_order) <= 1000
        and array_position(notebook_order, null) is null
    );

grant update (notebook_order) on public.grimoires to authenticated;

commit;
