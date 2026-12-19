// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  beginLogout, hasProtectedDrafts, needsDraftProtection, publishTransientDraft,
  readDraft, resetVolatileWorkspaceDraftsForTests, setCurrentDraftContext,
} from "./workspace-draft-store";
import type { WorkspaceDraftState } from "./PageEditor";

const snapshot = (saveStatus: WorkspaceDraftState["saveStatus"]): WorkspaceDraftState => ({
  pageId: "page-1", title: "Texto local",
  content: { type: "document", blocks: [] }, revision: 7,
  dirty: false, saving: false, recoveryCopyRevision: null, saveStatus,
});

describe("workspace draft conflict protection", () => {
  beforeEach(() => resetVolatileWorkspaceDraftsForTests());

  it("protects unresolved conflict without depending on dirty", () => {
    setCurrentDraftContext("student-a", "session-a");
    const conflict = snapshot("conflict");
    expect(needsDraftProtection(conflict)).toBe(true);
    publishTransientDraft("student-a", "session-a", conflict);
    expect(readDraft("student-a", "session-a", "page-1")).toEqual(conflict);
    expect(hasProtectedDrafts("student-a", "session-a")).toBe(true);
    expect(beginLogout("student-a", "session-a", "local")).toBe(false);
  });

  it("continues to release a clean idle snapshot", () => {
    setCurrentDraftContext("student-a", "session-a");
    const clean = snapshot("idle");
    expect(needsDraftProtection(clean)).toBe(false);
    publishTransientDraft("student-a", "session-a", clean);
    expect(readDraft("student-a", "session-a", "page-1")).toBeNull();
    expect(beginLogout("student-a", "session-a", "local")).toBe(true);
  });
});
