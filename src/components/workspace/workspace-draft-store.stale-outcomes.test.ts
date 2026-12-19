// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  getDraftGeneration, hasProtectedDrafts, publishTransientDraft, readDraft,
  resetVolatileWorkspaceDraftsForTests, setCurrentDraftContext,
} from "./workspace-draft-store";
import type { WorkspaceDraftState } from "./PageEditor";

const newerDraft = (saveStatus: WorkspaceDraftState["saveStatus"] = "saving"): WorkspaceDraftState => ({
  pageId: "page-a", title: "Edição recente",
  content: { type: "document", blocks: [{ type: "paragraph", content: "Conteúdo recente" }] },
  revision: 12, dirty: true, saving: true, recoveryCopyRevision: null, saveStatus,
});
const olderResult = (saveStatus: WorkspaceDraftState["saveStatus"]): WorkspaceDraftState => ({
  pageId: "page-a", title: "Edição anterior",
  content: { type: "document", blocks: [{ type: "paragraph", content: "Conteúdo antigo" }] },
  revision: 11, dirty: true, saving: false, recoveryCopyRevision: null, saveStatus,
});

describe("stale Workspace save settlements", () => {
  beforeEach(() => {
    resetVolatileWorkspaceDraftsForTests();
    setCurrentDraftContext("student-a", "session-a");
  });

  it.each([
    ["unconfirmed", "unconfirmed"],
    ["conflict", "conflict"],
    ["error", "error"],
    ["saved", "idle"],
  ] as const)("keeps newer authored content after stale %s, with status %s", (result, expected) => {
    const fresh = newerDraft();
    publishTransientDraft("student-a", "session-a", fresh);
    const initialGeneration = getDraftGeneration("student-a", "session-a");
    publishTransientDraft("student-a", "session-a", olderResult(result));
    const kept = readDraft("student-a", "session-a", "page-a");
    expect(kept).toMatchObject({
      title: fresh.title, content: fresh.content, revision: fresh.revision,
      dirty: true, saving: false, saveStatus: expected,
    });
    expect(getDraftGeneration("student-a", "session-a")).toBeGreaterThan(initialGeneration);
    expect(hasProtectedDrafts("student-a", "session-a")).toBe(true);
  });

  it("never downgrades a newer uncertain snapshot on a stale success", () => {
    publishTransientDraft("student-a", "session-a", newerDraft("unconfirmed"));
    publishTransientDraft("student-a", "session-a", olderResult("saved"));
    expect(readDraft("student-a", "session-a", "page-a")).toMatchObject({
      title: "Edição recente", revision: 12, saving: false, saveStatus: "unconfirmed",
    });
  });

  it("prioritizes an uncertain response over an older stored conflict", () => {
    publishTransientDraft("student-a", "session-a", newerDraft("conflict"));
    publishTransientDraft("student-a", "session-a", olderResult("unconfirmed"));
    expect(readDraft("student-a", "session-a", "page-a")?.saveStatus).toBe("unconfirmed");
  });
});
