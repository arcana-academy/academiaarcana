-- Harden friend_connections RLS so a blocked user cannot delete the `blocked`
-- row and immediately send a new friend request, and enforce valid recipient
-- status transitions at the database boundary (not only in application code).
--
-- STATUS: DRAFT / NO-GO. Written for review only. Do NOT apply to the
-- production project without the Founder's explicit authorization.
--
-- Note on block ownership:
--   In the current schema (`public.friend_connections`), `requester_id` cannot
--   INSERT a `blocked` row (`20261007170500`) nor UPDATE any row
--   (`20261006162332`). Only `recipient_id` can transition a row to `blocked`.
--   If future product work allows `requester_id` to initiate a block, add an
--   explicit `blocked_by uuid` column (or a dedicated `user_blocks` table)
--   before relaxing these policies.
--
-- Allowed transitions for `recipient_id` UPDATE (columns `status`, `updated_at`):
--   * `pending`  -> `accepted` | `blocked`
--   * `accepted` -> `blocked` (or idempotent `accepted`)
--   * `blocked`  -> (no UPDATE allowed; recipient unblocks only via DELETE)
--   * Reverting any row to `pending` is denied by WITH CHECK (`42501`).
--
-- Allowed DELETE:
--   * `pending` or `accepted`: either `requester_id` or `recipient_id`.
--   * `blocked`: ONLY `recipient_id` (the party who applied the block).
--
-- Rollback (manual, only with authorization): restore the previous
-- `friend_connections_update_recipient` (20261006162332) and
-- `friend_connections_delete_participant` (20260929153000) policies.

drop policy if exists
  "friend_connections_update_recipient"
on public.friend_connections;

create policy "friend_connections_update_recipient"
  on public.friend_connections
  for update
  to authenticated
  using (
    recipient_id = (select auth.uid())
    and status in ('pending', 'accepted')
  )
  with check (
    recipient_id = (select auth.uid())
    and status in ('accepted', 'blocked')
  );

drop policy if exists
  "friend_connections_delete_participant"
on public.friend_connections;

create policy "friend_connections_delete_participant"
  on public.friend_connections
  for delete
  to authenticated
  using (
    (
      status in ('pending', 'accepted')
      and (
        requester_id = (select auth.uid())
        or recipient_id = (select auth.uid())
      )
    )
    or (
      status = 'blocked'
      and recipient_id = (select auth.uid())
    )
  );
