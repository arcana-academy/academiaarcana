import { describe, expect, it, vi } from "vitest";
import { createWorkspaceCreationRepository } from "./workspace-creation-repository";

const notebook = {
  id: "n1", grimoire_id: "g1", title: "Geral", description: null, position: 0,
  created_at: "2026-12-07T00:00:00.000Z", updated_at: "2026-12-07T00:00:00.000Z",
};
const chapter = {
  id: "c1", notebook_id: "n1", title: "Geral", position: 0,
  created_at: "2026-12-07T00:00:00.000Z", updated_at: "2026-12-07T00:00:00.000Z",
};
const page = {
  id: "p1", chapter_id: "c1", title: "Resumo",
  content: { type: "document", blocks: [{ type: "paragraph", content: "" }] },
  position: 0, revision: 0,
  created_at: "2026-12-07T00:00:00.000Z", updated_at: "2026-12-07T00:00:00.000Z",
};
const ok = (data: unknown) => ({ data, error: null });

describe("Workspace creation repository", () => {
  it("maps quick-page RPC rows and created flags", async () => {
    const rpc = vi.fn().mockResolvedValue(ok({
      notebook, notebook_created: true, chapter, chapter_created: true, page,
    }));
    const repository = createWorkspaceCreationRepository({ rpc });
    const result = await repository.createQuickPage({
      id: "p1", grimoireId: "g1", notebookId: null, title: "Resumo",
    });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("create_workspace_quick_page", {
      p_grimoire_id: "g1", p_notebook_id: null, p_page_id: "p1", p_title: "Resumo",
    });
    expect(result).toMatchObject({
      notebook: { id: "n1", title: "Geral" }, notebookCreated: true,
      chapter: { id: "c1", title: "Geral" }, chapterCreated: true,
      page: { id: "p1", revision: 0 },
    });
  });

  it("uses the parent-locking RPCs for normal hierarchy creation", async () => {
    const rpc = vi.fn()
      .mockResolvedValueOnce(ok(notebook))
      .mockResolvedValueOnce(ok(chapter))
      .mockResolvedValueOnce(ok(page));
    const repository = createWorkspaceCreationRepository({ rpc });
    await repository.createNotebook({ id: "n1", grimoireId: "g1", title: "Geral" });
    await repository.createChapter({ id: "c1", notebookId: "n1", title: "Geral" });
    await repository.createPage({ id: "p1", chapterId: "c1", title: "Resumo" });
    expect(rpc.mock.calls.map(([name]) => name)).toEqual([
      "create_workspace_notebook", "create_workspace_chapter", "create_workspace_page",
    ]);
  });

  it("rejects incomplete RPC payloads", async () => {
    const repository = createWorkspaceCreationRepository({
      rpc: vi.fn().mockResolvedValue(ok({ notebook })),
    });
    await expect(repository.createQuickPage({
      id: "p1", grimoireId: "g1", notebookId: null, title: "Resumo",
    })).rejects.toThrow("Resposta inválida do Supabase");
  });

  it("propagates database errors", async () => {
    const repository = createWorkspaceCreationRepository({
      rpc: vi.fn().mockResolvedValue({ data: null, error: { message: "Caderno não encontrado." } }),
    });
    await expect(repository.createPage({
      id: "p1", chapterId: "c1", title: "Resumo",
    })).rejects.toThrow("Caderno não encontrado.");
  });
});
