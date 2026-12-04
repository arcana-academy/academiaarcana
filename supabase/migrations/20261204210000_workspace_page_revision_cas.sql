-- AA-008 / DEC-CAS-01/B: database-controlled, monotonic page revision for
-- conditional (compare-and-set) saves from the Workspace editor.
--
-- STATUS: DRAFT / NO-GO. Written for review only. Do NOT apply to the
-- production project without the Founder's explicit authorization.
--
-- Effects:
--   * adds public.pages.revision (bigint, not null, default 0); existing rows
--     start at 0 and no user content is rewritten;
--   * a trigger owns the value: inserts always start at 0, and an update
--     increments it by exactly 1 when title, content or chapter_id change.
--     Position-only updates (move/reorder) keep the revision, so moving a page
--     never makes an open editor report a false conflict;
--   * any revision value sent by a client is ignored (the trigger overrides it).
--
-- The application then saves with
--   update pages set ... where id = $id and revision = $expected
-- which Postgres evaluates atomically: a stale editor matches zero rows and
-- receives a conflict instead of overwriting the newer save.
--
-- Deploy order (required): apply this migration BEFORE deploying the
-- application code that saves with expectedRevision. The new code filters on
-- pages.revision; without the column every Workspace page save fails. The old
-- code keeps working after this migration (the trigger only bumps revision).
--
-- Rollback (manual, only with authorization):
--   drop trigger if exists pages_revision_guard on public.pages;
--   drop function if exists public.guard_workspace_page_revision();
--   alter table public.pages drop column if exists revision;

alter table public.pages
  add column if not exists revision bigint not null default 0;

alter table public.pages
  drop constraint if exists pages_revision_non_negative;

alter table public.pages
  add constraint pages_revision_non_negative check (revision >= 0);

create or replace function public.guard_workspace_page_revision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.revision := 0;
    return new;
  end if;

  if new.title is distinct from old.title
    or new.content is distinct from old.content
    or new.chapter_id is distinct from old.chapter_id then
    new.revision := old.revision + 1;
  else
    new.revision := old.revision;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_workspace_page_revision() from public;
revoke all on function public.guard_workspace_page_revision() from anon, authenticated;

drop trigger if exists pages_revision_guard on public.pages;

create trigger pages_revision_guard
  before insert or update on public.pages
  for each row
  execute function public.guard_workspace_page_revision();
