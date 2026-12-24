-- AA-ET17.12D.7A.4.21
-- Permite arquivar e restaurar cadernos e grimórios. Arquivar só marca a data:
-- cadernos, capítulos e páginas continuam guardados.
-- Não altera nem apaga nenhum registro existente: nada nasce arquivado.
--
-- As políticas de alteração continuam limitando a gravação à própria conta.
begin;

alter table public.notebooks
    add column archived_at timestamptz;

alter table public.grimoires
    add column archived_at timestamptz;

grant update (archived_at) on public.notebooks to authenticated;
grant update (archived_at) on public.grimoires to authenticated;

commit;
