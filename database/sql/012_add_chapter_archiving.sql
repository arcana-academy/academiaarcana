-- AA-ET17.12D.7A.4.20
-- Permite arquivar e restaurar capítulos. Arquivar só marca a data:
-- o capítulo e todas as suas páginas continuam guardados.
-- Não altera nem apaga nenhum registro existente: nenhum capítulo nasce arquivado.
--
-- A política de alteração de chapters continua limitando a gravação à própria conta.
begin;

alter table public.chapters
    add column archived_at timestamptz;

grant update (archived_at) on public.chapters to authenticated;

commit;
