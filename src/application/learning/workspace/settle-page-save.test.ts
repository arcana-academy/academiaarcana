import { describe, expect, it, vi } from "vitest";
import type { Page } from "@/domains/learning";
import { settleWorkspacePageSave } from "./settle-page-save";

const page: Page = {
  id: "page-a",
  chapterId: "chapter-a",
  revision: 5,
  title: "Texto",
  content: { type: "document", blocks: [] },
  position: 0,
  createdAt: "2026-12-18T00:00:00.000Z",
  updatedAt: "2026-12-18T00:00:00.000Z",
};

describe("Workspace uncertain save settlement", () => {
  it("returns a matched save once and revalidates", async () => {
    const update = vi.fn(async () => ({ status: "updated" as const, page }));
    const revalidate = vi.fn();
    await expect(settleWorkspacePageSave("page-a", 4, update, revalidate)).resolves.toEqual(page);
    expect(update).toHaveBeenCalledOnce();
    expect(revalidate).toHaveBeenCalledOnce();
  });

  it("keeps genuine CAS conflicts distinct from ambiguous failures", async () => {
    const conflict = { status: "conflict" as const, pageId: "page-a", currentRevision: 7 };
    const revalidate = vi.fn();
    await expect(settleWorkspacePageSave("page-a", 4, async () => conflict, revalidate)).resolves.toEqual(conflict);
    await expect(settleWorkspacePageSave("page-a", 4, async () => {throw new Error("lost response");}, revalidate))
      .resolves.toEqual({ status: "unconfirmed", pageId: "page-a" });
    expect(revalidate).not.toHaveBeenCalled();
  });

  it("never returns a false success after revalidation fails", async () => {
    const update = vi.fn(async () => ({ status: "updated" as const, page }));
    await expect(settleWorkspacePageSave("page-a", 4, update, () => {throw new Error("revalidation");}))
      .resolves.toEqual({ status: "unconfirmed", pageId: "page-a" });
    expect(update).toHaveBeenCalledOnce();
  });
});
