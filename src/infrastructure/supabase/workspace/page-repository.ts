import type {
  Page,
  PageConditionalUpdateResult,
  PageMovementRepository,
  PageRepository,
} from "@/domains/learning";

type SupabaseQueryResult<T> = {
  data: T;
  error: { message: string } | null;
};

type SupabaseQuery = {
  select: (columns?: string) => SupabaseQuery;
  insert: (values: Record<string, unknown>) => SupabaseQuery;
  update: (values: Record<string, unknown>) => SupabaseQuery;
  delete: () => SupabaseQuery;
  eq: (column: string, value: string | number) => SupabaseQuery;
  order: (column: string, options?: { ascending?: boolean }) => SupabaseQuery;
  single: () => Promise<SupabaseQueryResult<Record<string, unknown>>>;
  maybeSingle: () => Promise<
    SupabaseQueryResult<Record<string, unknown> | null>
  >;
  then: (
    resolve: (
      value: SupabaseQueryResult<
        Record<string, unknown> | Record<string, unknown>[] | null
      >,
    ) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise<unknown>;
};

type SupabaseRpcResult = PromiseLike<
  SupabaseQueryResult<Record<string, unknown> | null>
>;

type SupabaseClientLike = {
  from: (table: string) => SupabaseQuery;
  rpc?: (
    functionName: string,
    parameters: Record<string, unknown>,
  ) => SupabaseRpcResult;
};

type PageRow = {
  id: string;
  chapter_id: string;
  title: string;
  content: Page["content"];
  position: number;
  created_at: string;
  updated_at: string;
  /** Controlled by the database trigger; never written by the application. */
  revision?: number;
};

/** Map a stored page row to the learning domain shape. */
function toDomain(row: PageRow): Page {
  return {
    id: row.id,
    chapterId: row.chapter_id,
    title: row.title,
    content: row.content,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(typeof row.revision === "number" ? { revision: row.revision } : {}),
  };
}

/** Read a stored revision from an untyped row, or null when absent. */
function readRevision(row: unknown): number | null {
  if (typeof row !== "object" || row === null) return null;
  const value = (row as { revision?: unknown }).revision;
  return typeof value === "number" && Number.isSafeInteger(value) ? value : null;
}

/** Map a domain page to the row inserted into Supabase. */
function toRow(page: Page): PageRow {
  return {
    id: page.id,
    chapter_id: page.chapterId,
    title: page.title,
    content: page.content,
    position: page.position,
    created_at: page.createdAt,
    updated_at: page.updatedAt,
  };
}

/** Reject anything other than a non-negative safe integer revision. */
function assertExpectedRevision(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("Revisão esperada da página inválida.");
  }
}

/** Refuse an uncorrelated or invalid row after a conditional update. */
function readSingleUpdatedRow(
  rows: Record<string, unknown>[], requestedPageId: string, expectedRevision: number,
): PageRow | null {
  if (rows.length > 1) throw new Error("Resposta inválida ao salvar a página.");
  if (rows.length === 0) return null;
  const row = rows[0];
  const revision = readRevision(row);
  // A fulfilled query alone does not prove that this page was updated.
  // Revisions never decrease, and a no-op write may retain the same revision.
  if (row.id !== requestedPageId || revision === null ||
      revision < 0 || revision < expectedRevision) {
    throw new Error("Resposta inválida ao salvar a página.");
  }
  return row as PageRow;
}

/** Read the stored revision of exactly one visible row, otherwise null. */
function readOnlyRevision(rows: Record<string, unknown>[]): number | null {
  return rows.length === 1 ? readRevision(rows[0]) : null;
}

/** Build the column values for a conditional title/content save. */
function toContentUpdateValues(
  changes: Pick<Partial<Page>, "title" | "content" | "updatedAt">,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  if (changes.title !== undefined) values.title = changes.title;
  if (changes.content !== undefined) values.content = changes.content;
  if (changes.updatedAt !== undefined) values.updated_at = changes.updatedAt;
  return values;
}

/** Unwrap a list query result, rejecting errors and non-array payloads. */
function readRows(result: unknown, invalidMessage: string): Record<string, unknown>[] {
  const rows = throwIfError(
    result as SupabaseQueryResult<
      Record<string, unknown> | Record<string, unknown>[] | null
    >,
  );
  if (!Array.isArray(rows)) throw new Error(invalidMessage);
  return rows;
}

function throwIfError<T>(result: SupabaseQueryResult<T>): T {
  if (result.error) {
    throw new Error(result.error.message);
  }

  return result.data;
}

export function createPageRepository(
  supabase: SupabaseClientLike,
): PageRepository & PageMovementRepository {
  return {
    async create(page) {
      const result = await supabase
        .from("pages")
        .insert(toRow(page))
        .select("*")
        .single();

      return toDomain(throwIfError(result) as PageRow);
    },

    async listByChapter(chapterId) {
      const result = await supabase
        .from("pages")
        .select("*")
        .eq("chapter_id", chapterId)
        .order("position", { ascending: true });

      const rows = throwIfError(
        result as SupabaseQueryResult<
          Record<string, unknown> | Record<string, unknown>[]
        >,
      );

      return (rows as PageRow[]).map(toDomain);
    },

    async getById(id) {
      const result = await supabase
        .from("pages")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      const row = throwIfError(result);
      return row ? toDomain(row as PageRow) : null;
    },

    async update(id, changes) {
      const values: Record<string, unknown> = {};

      if (changes.chapterId !== undefined) {
        values.chapter_id = changes.chapterId;
      }

      if (changes.title !== undefined) {
        values.title = changes.title;
      }

      if (changes.content !== undefined) {
        values.content = changes.content;
      }

      if (changes.position !== undefined) {
        values.position = changes.position;
      }

      if (changes.updatedAt !== undefined) {
        values.updated_at = changes.updatedAt;
      }

      const result = await supabase
        .from("pages")
        .update(values)
        .eq("id", id)
        .select("*")
        .single();

      return toDomain(throwIfError(result) as PageRow);
    },

    async updateIfRevision(id, expectedRevision, changes): Promise<PageConditionalUpdateResult> {
      assertExpectedRevision(expectedRevision);

      // One UPDATE ... WHERE id = $1 AND revision = $2: Postgres evaluates the
      // condition and the write atomically, so a concurrent save can never be
      // silently overwritten. The trigger bumps revision on every content change.
      const result = await supabase
        .from("pages")
        .update(toContentUpdateValues(changes))
        .eq("id", id)
        .eq("revision", expectedRevision)
        .select("*");
      const rows = readRows(result, "Resposta inválida ao salvar a página.");

      const updatedRow = readSingleUpdatedRow(rows, id, expectedRevision);
      if (updatedRow) {
        return { status: "updated", page: toDomain(updatedRow) };
      }

      // Nothing matched: the revision diverged or the page is no longer
      // visible. Report the stored revision without retrying the write.
      const current = await supabase
        .from("pages")
        .select("revision")
        .eq("id", id);

      return {
        status: "conflict",
        pageId: id,
        currentRevision: readOnlyRevision(
          readRows(current, "Resposta inválida ao consultar a página."),
        ),
      };
    },

    async delete(id) {
      const result = await supabase.from("pages").delete().eq("id", id);

      throwIfError(
        result as SupabaseQueryResult<Record<string, unknown> | null>,
      );
    },

    async move(id, direction) {
      if (!supabase.rpc) {
        throw new Error("Operação de mover página indisponível.");
      }

      const result = await supabase.rpc("move_workspace_page", {
        p_page_id: id,
        p_direction: direction,
      });
      const data = throwIfError(result);

      if (data === null || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Resposta inválida ao mover a página.");
      }

      if (data.moved_page === null && data.swapped_page === null) {
        return null;
      }

      if (
        typeof data.moved_page !== "object" ||
        data.moved_page === null ||
        (data.swapped_page !== null && typeof data.swapped_page !== "object")
      ) {
        throw new Error("Resposta inválida ao mover a página.");
      }

      return {
        movedPage: toDomain(data.moved_page as PageRow),
        swappedPage:
          data.swapped_page === null
            ? null
            : toDomain(data.swapped_page as PageRow),
      };
    },

    async reorder(id, position) {
      const result = await supabase
        .from("pages")
        .update({ position })
        .eq("id", id);

      throwIfError(
        result as SupabaseQueryResult<Record<string, unknown> | null>,
      );
    },
  };
}
