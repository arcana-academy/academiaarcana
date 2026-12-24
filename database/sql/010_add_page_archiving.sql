-- AA-ET17.12D.7A.4.18
-- Permite arquivar e restaurar páginas. Arquivar só marca a data:
-- o texto, as imagens e o capítulo da página continuam guardados.
-- Não altera nem apaga nenhum registro existente: nenhuma página nasce arquivada.
--
-- A política pages_update_own continua limitando a gravação à própria conta.
begin;

alter table public.pages
    add column archived_at timestamptz;

grant update (archived_at) on public.pages to authenticated;

commit;
