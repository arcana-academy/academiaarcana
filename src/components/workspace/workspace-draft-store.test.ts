// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  beginLogout, clearConfirmedSessionDrafts, getDraftGeneration,
  hasProtectedDrafts, hasUncertainLogout,
  publishTransientDraft, readDraft, resetVolatileWorkspaceDraftsForTests,
  setCurrentDraftContext, setLogoutOutcome,
} from "./workspace-draft-store";
import type { WorkspaceDraftState } from "./PageEditor";

const draft = (pageId: string): WorkspaceDraftState => ({
  pageId, title: "Conteúdo de teste", content: { type: "document", blocks: [] },
  revision: 1, dirty: true, saving: false, recoveryCopyRevision: null, saveStatus: "idle",
});

describe("tab-local scoped drafts", () => {
  beforeEach(() => { resetVolatileWorkspaceDraftsForTests(); });

  it("blocks logout for protected drafts in any page of a verified session", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    expect(hasProtectedDrafts("a", "session-a")).toBe(true);
    expect(beginLogout("a", "session-a")).toBe(false);
  });

  it("allows a separately requested global emergency with drafts without clearing them", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    expect(beginLogout("a", "session-a", "local")).toBe(false);
    expect(beginLogout("a", "session-a", "global")).toBe(true);
    expect(clearConfirmedSessionDrafts("a", "session-a")).toBe(false);
    expect(readDraft("a", "session-a", "p1")).not.toBeNull();
  });

  it("invalidates prior risk acknowledgement after a new draft event", () => {
    setCurrentDraftContext("a", "session-a");
    const before = getDraftGeneration("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    expect(getDraftGeneration("a", "session-a")).toBeGreaterThan(before);
  });

  it("quarantines a different session of the same person", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    setCurrentDraftContext("a", "session-b");
    expect(readDraft("a", "session-a", "p1")).toBeNull();
    expect(hasProtectedDrafts("a", "session-b")).toBe(false);
  });

  it("never exposes A data to B, even when their page ids coincide", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    setCurrentDraftContext("b", "session-b");
    expect(readDraft("a", "session-a", "p1")).toBeNull();
    expect(readDraft("b", "session-b", "p1")).toBeNull();
    expect(beginLogout("b", "session-b")).toBe(true);
  });

  it("keeps a late save conflict on the newer draft without replacing its edits", () => {
    setCurrentDraftContext("a", "session-a");
    const newer = { ...draft("p1"), title: "Novo texto", revision: 2, saving: true };
    publishTransientDraft("a", "session-a", newer);
    publishTransientDraft("a", "session-a", { ...draft("p1"), saveStatus: "conflict" });
    const current = readDraft("a", "session-a", "p1");
    expect(current?.saveStatus).toBe("conflict");
    expect(current?.saving).toBe(false);
    expect(current?.revision).toBe(2);
    expect(current?.title).toBe("Novo texto");
    expect(current?.dirty).toBe(true);
    expect(beginLogout("a", "session-a")).toBe(false);
  });

  it("does not mark newer edits as saved when an older save succeeds", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", { ...draft("p1"), revision: 2, saving: true });
    publishTransientDraft("a", "session-a", { ...draft("p1"), dirty: false, saveStatus: "saved" });
    const current = readDraft("a", "session-a", "p1");
    expect(current?.saveStatus).toBe("idle");
    expect(current?.saving).toBe(false);
    expect(current?.dirty).toBe(true);
    expect(current?.revision).toBe(2);
  });

  it("does not automatically re-submit an uncertain logout", () => {
    setCurrentDraftContext("a", "session-a");
    expect(beginLogout("a", "session-a")).toBe(true);
    setLogoutOutcome("a", "session-a", "uncertain");
    expect(hasUncertainLogout("a", "session-a")).toBe(true);
    expect(beginLogout("a", "session-a")).toBe(false);
    expect(clearConfirmedSessionDrafts("a", "session-a")).toBe(true);
  });
  it("ignores an outcome correlated with a different attempt", () => {
    setCurrentDraftContext("a", "session-a");
    expect(beginLogout("a", "session-a", "local", "attempt-1")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "rejected", "attempt-0")).toBe(false);
    expect(hasUncertainLogout("a", "session-a")).toBe(true);
    expect(beginLogout("a", "session-a", "local", "attempt-2")).toBe(false);
  });

  it("does not let a stale confirmation release or clear the active attempt", () => {
    setCurrentDraftContext("a", "session-a");
    expect(beginLogout("a", "session-a", "global", "attempt-1")).toBe(true);
    publishTransientDraft("a", "session-a", draft("p1"));
    expect(setLogoutOutcome("a", "session-a", "confirmed", "attempt-0")).toBe(false);
    expect(hasUncertainLogout("a", "session-a")).toBe(true);
    expect(readDraft("a", "session-a", "p1")).not.toBeNull();
  });

  it("does not recreate a rejected attempt from a late confirmation", () => {
    setCurrentDraftContext("a", "session-a");
    expect(beginLogout("a", "session-a", "local", "first")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "rejected", "first")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "confirmed", "first")).toBe(false);
    expect(hasUncertainLogout("a", "session-a")).toBe(false);
    expect(beginLogout("a", "session-a", "local", "next")).toBe(true);
  });

  it("does not release a confirmed logout on a duplicate rejection", () => {
    setCurrentDraftContext("a", "session-a");
    expect(beginLogout("a", "session-a", "local", "first")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "confirmed", "first")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "rejected", "first")).toBe(false);
    expect(beginLogout("a", "session-a", "local", "next")).toBe(false);
  });

  it("keeps uncertain logout and protected drafts after a late rejection", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    expect(beginLogout("a", "session-a", "global", "first")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "uncertain", "first")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "rejected", "first")).toBe(false);
    expect(hasUncertainLogout("a", "session-a")).toBe(true);
    expect(beginLogout("a", "session-a", "global", "next")).toBe(false);
    expect(readDraft("a", "session-a", "p1")).not.toBeNull();
  });

  it("applies the outcome of the active attempt", () => {
    setCurrentDraftContext("a", "session-a");
    expect(beginLogout("a", "session-a", "local", "attempt-1")).toBe(true);
    expect(setLogoutOutcome("a", "session-a", "rejected", "attempt-1")).toBe(true);
    expect(hasUncertainLogout("a", "session-a")).toBe(false);
    expect(beginLogout("a", "session-a", "local", "attempt-2")).toBe(true);
  });
});
