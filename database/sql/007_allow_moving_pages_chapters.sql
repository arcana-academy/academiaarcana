-- AA-ET17.12D.7A.4.12
-- Permite mover páginas entre capítulos e capítulos entre cadernos.
-- Não altera nem apaga nenhum registro existente.
--
-- O isolamento entre contas continua garantido:
--   * as políticas *_update_own só alcançam linhas da própria conta;
--   * user_id continua sem permissão de alteração;
--   * as chaves pages_chapter_owner_fk e chapters_notebook_owner_fk
--     exigem que o destino pertença à mesma conta.
begin;

grant update (chapter_id) on public.pages to authenticated;
grant update (notebook_id) on public.chapters to authenticated;

commit;
