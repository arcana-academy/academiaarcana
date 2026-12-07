import type { Chapter, Notebook, Page, PageContent } from "@/domains/learning";

export type QuickPageResult = {
  notebook: Notebook;
  notebookCreated: boolean;
  chapter: Chapter;
  chapterCreated: boolean;
  page: Page;
};

type RpcResult = {
  data: unknown;
  error: { message: string } | null;
};

type SupabaseClientLike = {
  rpc: (
    functionName: string,
    parameters: Record<string, unknown>,
  ) => PromiseLike<RpcResult>;
};

type WorkspaceCreationRepository = {
  createNotebook(input: { id: string; grimoireId: string; title: string }): Promise<Notebook>;
  createChapter(input: { id: string; notebookId: string; title: string }): Promise<Chapter>;
  createPage(input: { id: string; chapterId: string; title: string }): Promise<Page>;
  createQuickPage(input: {
    id: string;
    grimoireId: string;
    notebookId: string | null;
    title: string;
  }): Promise<QuickPageResult>;
};

/** Check that an unknown payload is a non-null, non-array object. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Require an RPC payload to be an object and identify malformed responses. */
function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) throw new Error(`Resposta inválida do Supabase: ${label}.`);
  return value;
}

/** Read a required non-empty string field from a database row. */
function readString(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`Resposta inválida do Supabase: campo ${key}.`);
  }
  return value;
}

/** Read a non-negative integer position returned by PostgreSQL. */
function readPosition(row: Record<string, unknown>): number {
  const value = row.position;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error("Resposta inválida do Supabase: posição.");
  }
  return value;
}

/** Convert a validated Supabase notebook row to the learning domain model. */
function toNotebook(value: unknown): Notebook {
  const row = readRecord(value, "caderno");
  return {
    id: readString(row, "id"),
    grimoireId: readString(row, "grimoire_id"),
    title: readString(row, "title"),
    ...(typeof row.description === "string" ? { description: row.description } : {}),
    position: readPosition(row),
    createdAt: readString(row, "created_at"),
    updatedAt: readString(row, "updated_at"),
  };
}

/** Convert a validated Supabase chapter row to the learning domain model. */
function toChapter(value: unknown): Chapter {
  const row = readRecord(value, "capítulo");
  return {
    id: readString(row, "id"),
    notebookId: readString(row, "notebook_id"),
    title: readString(row, "title"),
    position: readPosition(row),
    createdAt: readString(row, "created_at"),
    updatedAt: readString(row, "updated_at"),
  };
}

/** Validate the document block structure returned for a page. */
function toPageContent(value: unknown): PageContent {
  if (!isRecord(value) || value.type !== "document" || !Array.isArray(value.blocks)) {
    throw new Error("Resposta inválida do Supabase: conteúdo da página.");
  }
  if (!value.blocks.every((block) =>
    isRecord(block) && typeof block.type === "string" && typeof block.content === "string"
  )) {
    throw new Error("Resposta inválida do Supabase: blocos da página.");
  }
  return value as PageContent;
}

/** Convert a validated Supabase page row, including its revision, to the domain model. */
function toPage(value: unknown): Page {
  const row = readRecord(value, "página");
  const revision = row.revision;
  return {
    id: readString(row, "id"),
    chapterId: readString(row, "chapter_id"),
    title: readString(row, "title"),
    content: toPageContent(row.content),
    position: readPosition(row),
    createdAt: readString(row, "created_at"),
    updatedAt: readString(row, "updated_at"),
    ...(typeof revision === "number" && Number.isSafeInteger(revision)
      ? { revision }
      : {}),
  };
}

/** Provide transaction-backed Workspace hierarchy creation through Supabase RPCs. */
export function createWorkspaceCreationRepository(
  supabase: SupabaseClientLike,
): WorkspaceCreationRepository {
  /** Execute one creation RPC and propagate the database's original error. */
  async function call(name: string, parameters: Record<string, unknown>): Promise<unknown> {
    const result = await supabase.rpc(name, parameters);
    if (result.error) throw new Error(result.error.message);
    return result.data;
  }

  return {
    async createNotebook(input) {
      return toNotebook(await call("create_workspace_notebook", {
        p_grimoire_id: input.grimoireId,
        p_notebook_id: input.id,
        p_title: input.title,
      }));
    },
    async createChapter(input) {
      return toChapter(await call("create_workspace_chapter", {
        p_notebook_id: input.notebookId,
        p_chapter_id: input.id,
        p_title: input.title,
      }));
    },
    async createPage(input) {
      return toPage(await call("create_workspace_page", {
        p_chapter_id: input.chapterId,
        p_page_id: input.id,
        p_title: input.title,
      }));
    },
    async createQuickPage(input) {
      const row = readRecord(await call("create_workspace_quick_page", {
        p_grimoire_id: input.grimoireId,
        p_notebook_id: input.notebookId,
        p_page_id: input.id,
        p_title: input.title,
      }), "criação rápida");
      if (typeof row.notebook_created !== "boolean" || typeof row.chapter_created !== "boolean") {
        throw new Error("Resposta inválida do Supabase: estado da criação rápida.");
      }
      return {
        notebook: toNotebook(row.notebook),
        notebookCreated: row.notebook_created,
        chapter: toChapter(row.chapter),
        chapterCreated: row.chapter_created,
        page: toPage(row.page),
      };
    },
  };
}
