import { describe, expect, it } from "vitest";
import { createPageRepository } from "./page-repository";

const row = {
  id: "page-a", chapter_id: "chapter-a", title: "Minha revisão",
  content: { type: "document", blocks: [{ type: "paragraph", content: "Texto" }] },
  position: 0, created_at: "2026-12-18T00:00:00Z", updated_at: "2026-12-18T00:00:00Z", revision: 5,
};

/** Synthetic, read-only Supabase contract: no network or database calls. */
function makeRepository(updatedRows: Record<string, unknown>[]) {
  const operations: string[] = [];
  const fakeClient = {
    from: (_table: string) => {
      let isUpdate = false;
      const query = {
        update: (_values: Record<string, unknown>) => {
          isUpdate = true;
          operations.push("update");
          return query;
        },
        select: (_columns: string) => query,
        eq: (_column: string, _value: string | number) => query,
        then: (resolve: (value: unknown) => unknown) => Promise.resolve({
          data: isUpdate ? updatedRows : [{ revision: 8 }],
          error: null,
        }).then(resolve),
      };
      return query;
    },
  };
  const repository = createPageRepository(fakeClient as unknown as Parameters<typeof createPageRepository>[0]);
  const save = () => repository.updateIfRevision("page-a", 4, {
    title: "Minha revisão", content: row.content as Parameters<typeof repository.updateIfRevision>[2]["content"],
    updatedAt: "2026-12-18T00:00:00Z",
  });
  return { save, operations };
}

describe("page repository CAS response correlation", () => {
  it("accepts one matching response with a monotonic revision", async () => {
    const { save, operations } = makeRepository([row]);
    await expect(save()).resolves.toMatchObject({ status: "updated", page: { id: "page-a", revision: 5 } });
    expect(operations).toEqual(["update"]);
  });

  it.each([
    ["different page", { ...row, id: "page-b" }],
    ["missing revision", { ...row, revision: undefined }],
    ["negative revision", { ...row, revision: -1 }],
    ["stale revision", { ...row, revision: 3 }],
    ["fractional revision", { ...row, revision: 4.5 }],
  ])("rejects an untrustworthy %s response", async (_name, returnedRow) => {
    const { save } = makeRepository([returnedRow]);
    await expect(save()).rejects.toThrow("Resposta inválida ao salvar a página.");
  });

  it("preserves the conflict path when no row was updated", async () => {
    const { save, operations } = makeRepository([]);
    await expect(save()).resolves.toMatchObject({ status: "conflict", pageId: "page-a", currentRevision: 8 });
    expect(operations).toEqual(["update"]);
  });

  it("rejects multiple update results", async () => {
    const { save } = makeRepository([row, { ...row, id: "page-b" }]);
    await expect(save()).rejects.toThrow("Resposta inválida ao salvar a página.");
  });
});
