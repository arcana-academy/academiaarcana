"use client";

import type { WorkspaceDraftState } from "./PageEditor";

/** Tab-local draft protection. Neither this map nor its keys authorize server operations. */
type LogoutAttempt = { state: "submitting" | "uncertain"; attemptId: string | null };
const drafts: Map<string, WorkspaceDraftState> | null =
  typeof window === "undefined" ? null : new Map();
const listeners = new Set<() => void>();
const attempts = new Map<string, LogoutAttempt>();
const draftGenerations = new Map<string, number>();
let visibleContext: string | null = null;

const scopeKey = (subjectId: string, sessionId: string) => JSON.stringify([subjectId, sessionId]);
const draftKey = (subjectId: string, sessionId: string, pageId: string) =>
  JSON.stringify([subjectId, sessionId, pageId]);
const broadcast = () => { for (const listener of listeners) listener(); };
/** Monotonic, tab-only revision marker. Never includes student content. */
export const getDraftGeneration = (subjectId: string, sessionId: string) =>
  draftGenerations.get(scopeKey(subjectId, sessionId)) ?? 0;
const bumpDraftGeneration = (subjectId: string, sessionId: string) => {
  const key = scopeKey(subjectId, sessionId);
  draftGenerations.set(key, (draftGenerations.get(key) ?? 0) + 1);
};
export const subscribeDrafts = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const emptyDraftSnapshot = (): WorkspaceDraftState | null => null;

export const needsDraftProtection = (draft: WorkspaceDraftState | null) => Boolean(
  draft && (draft.dirty || draft.saving ||
    draft.saveStatus === "saved" || draft.saveStatus === "error" ||
    draft.saveStatus === "conflict" || draft.saveStatus === "unconfirmed"),
);

export function setCurrentDraftContext(subjectId: string | null, sessionId: string | null): void {
  const next = subjectId && sessionId ? scopeKey(subjectId, sessionId) : null;
  if (next === visibleContext) return;
  visibleContext = next;
  broadcast();
}
export const isCurrentDraftContext = (subjectId: string, sessionId: string) =>
  visibleContext === scopeKey(subjectId, sessionId);
export function quarantineVisibleDrafts() { setCurrentDraftContext(null, null); }

export function readDraft(subjectId: string | null, sessionId: string | null, pageId: string | null) {
  if (!drafts || !subjectId || !sessionId || !pageId ||
      !isCurrentDraftContext(subjectId, sessionId)) return null;
  return drafts.get(draftKey(subjectId, sessionId, pageId)) ?? null;
}

export function publishTransientDraft(subjectId: string, sessionId: string, snapshot: WorkspaceDraftState) {
  if (!drafts || !isCurrentDraftContext(subjectId, sessionId)) return;
  const key = draftKey(subjectId, sessionId, snapshot.pageId);
  const previous = drafts.get(key);
  if (previous && previous.revision > snapshot.revision) {
    if (previous.saving && !snapshot.saving) {
      // A stale settlement must not clear a newer unresolved save. In particular,
      // falling back to idle after an unconfirmed response could restart autosave.
      // Preserve the stronger signal without replacing the newer authored revision.
      const statuses = [previous.saveStatus, snapshot.saveStatus];
      const saveStatus = statuses.includes("unconfirmed") ? "unconfirmed"
        : statuses.includes("conflict") ? "conflict"
        : statuses.includes("error") ? "error"
        : "idle";
      drafts.set(key, {
        ...previous,
        saving: false,
        saveStatus,
      });
      bumpDraftGeneration(subjectId, sessionId);
      broadcast();
    }
    return;
  }
  if (needsDraftProtection(snapshot)) drafts.set(key, snapshot);
  else drafts.delete(key);
  bumpDraftGeneration(subjectId, sessionId);
  broadcast();
}

export function discardTransientDraft(subjectId: string | null, sessionId: string, pageId: string | null) {
  if (!drafts || !subjectId || !pageId || !isCurrentDraftContext(subjectId, sessionId)) return;
  drafts.delete(draftKey(subjectId, sessionId, pageId));
  bumpDraftGeneration(subjectId, sessionId);
  broadcast();
}

function scopedDrafts(subjectId: string, sessionId: string) {
  if (!drafts || !isCurrentDraftContext(subjectId, sessionId)) return [] as WorkspaceDraftState[];
  const prefix = JSON.stringify([subjectId, sessionId]).slice(0, -1) + ",";
  return [...drafts.entries()].filter(([key]) => key.startsWith(prefix)).map(([, snapshot]) => snapshot);
}
export const hasProtectedDrafts = (subjectId: string, sessionId: string) =>
  scopedDrafts(subjectId, sessionId).some(needsDraftProtection);
export const hasOtherProtectedDrafts = (subjectId: string, sessionId: string, pageId: string | null) =>
  scopedDrafts(subjectId, sessionId).some(draft => draft.pageId !== pageId && needsDraftProtection(draft));

/** Global emergency is an explicit, separately confirmed exception to local-draft veto. */
export function beginLogout(
  subjectId: string, sessionId: string, scope: "local" | "global" = "local", attemptId: string | null = null,
) {
  const key = scopeKey(subjectId, sessionId);
  if (!isCurrentDraftContext(subjectId, sessionId) || attempts.has(key) ||
      (scope === "local" && hasProtectedDrafts(subjectId, sessionId))) return false;
  attempts.set(key, { state: "submitting", attemptId });
  broadcast();
  return true;
}
export const isLogoutSubmitting = (subjectId: string, sessionId: string) =>
  attempts.get(scopeKey(subjectId, sessionId))?.state === "submitting";
export const hasUncertainLogout = (subjectId: string, sessionId: string) =>
  attempts.get(scopeKey(subjectId, sessionId))?.state === "uncertain";
/**
 * Applies an outcome only to the active attempt. An outcome correlated with another
 * attempt (late or stale response) never confirms nor releases: the session stays
 * uncertain and the call returns false. attemptId is correlation, not authority.
 */
export function setLogoutOutcome(
  subjectId: string, sessionId: string, outcome: "confirmed" | "rejected" | "uncertain",
  attemptId: string | null = null,
) {
  const key = scopeKey(subjectId, sessionId);
  const active = attempts.get(key);
  // Only a pending request may settle. Late responses cannot reopen a terminal state.
  if (active?.state !== "submitting") return false;
  if (active.attemptId !== attemptId) {
    attempts.set(key, { state: "uncertain", attemptId: active.attemptId });
    broadcast();
    return false;
  }
  if (outcome === "rejected") attempts.delete(key);
  // Avoid a second logout after success or transport loss.
  else attempts.set(key, { state: "uncertain", attemptId });
  broadcast();
  return true;
}
export function clearConfirmedSessionDrafts(subjectId: string, sessionId: string) {
  if (!drafts || !isCurrentDraftContext(subjectId, sessionId) ||
      hasProtectedDrafts(subjectId, sessionId)) return false;
  const prefix = JSON.stringify([subjectId, sessionId]).slice(0, -1) + ",";
  for (const key of drafts.keys()) if (key.startsWith(prefix)) drafts.delete(key);
  broadcast();
  return true;
}

/** Test-only reset; never used to clear a student's production data. */
export function resetVolatileWorkspaceDraftsForTests() {
  if (process.env.NODE_ENV !== "test") return;
  drafts?.clear();
  attempts.clear();
  draftGenerations.clear();
  visibleContext = null;
  broadcast();
}
