"use server";

import type {
  Chapter,
  Grimoire,
  Notebook,
  Page,
  PageContent,
  PageProgressStatus,
  PageMoveDirection,
  PageMoveResult,
  PageSaveActionResult,
} from "@/domains/learning";
import { SupabasePageProgressRepository } from "@/infrastructure/supabase/learning/page-progress-repository";
import { createChapterRepository } from "@/infrastructure/supabase/workspace/chapter-repository";
import { createGrimoireRepository } from "@/infrastructure/supabase/workspace/grimoire-repository";
import { createNotebookRepository } from "@/infrastructure/supabase/workspace/notebook-repository";
import { createPageRepository } from "@/infrastructure/supabase/workspace/page-repository";
import { settleWorkspacePageSave } from "@/application/learning/workspace/settle-page-save";
import { createWorkspaceCreationRepository } from "@/infrastructure/supabase/workspace/workspace-creation-repository";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { createClient } from "@/lib/supabase/server";
import { revalidateLearningViews } from "@/lib/learning/revalidate-learning-views";

type UpdatePageInput = {
  id: string;
  title: string;
  content: PageContent;
  /** Revision the editor loaded or last saved (AA-008 CAS). */
  expectedRevision: number;
};

type CreateGrimoireInput = {
  title: string;
};

type CreateNotebookInput = {
  grimoireId: string;
  title: string;
};

type CreateChapterInput = {
  notebookId: string;
  title: string;
};

type CreatePageInput = {
  chapterId: string;
  title: string;
};


type RenameWorkspaceItemInput = {
  id: string;
  title: string;
};

type MoveWorkspacePageInput = {
  id: string;
  direction: PageMoveDirection;
};

type MoveWorkspacePageResult = PageMoveResult;


type RepositoryClient = Parameters<typeof createPageRepository>[0];

/** Accept only a non-negative safe integer as the revision a save replaces. */
function isValidExpectedRevision(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/**
 * Persist an authenticated Workspace page update only when the stored revision
 * still matches the one the editor started from (AA-008 / DEC-CAS-01/B).
 * A divergent revision returns a conflict and never overwrites the newer save.
 */
export async function updateWorkspacePage(
  input: UpdatePageInput,
): Promise<PageSaveActionResult> {
  await requireAuthenticatedUser();

  const title = input.title.trim();
  if (!title) {
    throw new Error("O título da página é obrigatório.");
  }

  if (!isValidExpectedRevision(input.expectedRevision)) {
    throw new Error("A versão da página não foi informada. Recarregue a página.");
  }

  // Only authentication and preflight validation can fail before the write.
  // Transport, persistence and revalidation failures cannot prove the write
  // did not land, so return a serializable unconfirmed outcome instead.
  return settleWorkspacePageSave(input.id, input.expectedRevision, async () => {
    const supabase = await createClient();
    const repository = createPageRepository(supabase as unknown as RepositoryClient);
    return repository.updateIfRevision(input.id, input.expectedRevision, {
      title,
      content: input.content,
      updatedAt: new Date().toISOString(),
    });
  }, () => revalidateLearningViews("page-content-changed"));
}

/** Create an authenticated Workspace page at the end of its chapter. */
export async function createWorkspacePage(
  input: CreatePageInput,
): Promise<Page> {
  await requireAuthenticatedUser();
  const title = normalizeQuickPageTitle(input.title);

  const supabase = await createClient();
  const repository = createWorkspaceCreationRepository(
    supabase as unknown as Parameters<typeof createWorkspaceCreationRepository>[0],
  );
  const created = await repository.createPage({
    id: globalThis.crypto.randomUUID(),
    chapterId: input.chapterId,
    title,
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return created;
}

/** Delete an authenticated Workspace page through the learning repository. */
export async function deleteWorkspacePage(id: string): Promise<void> {
  await requireAuthenticatedUser();

  const supabase = await createClient();
  const repository = createPageRepository(
    supabase as unknown as RepositoryClient,
  );

  await repository.delete(id);
  revalidateLearningViews("learning-hierarchy-changed");
}

/** Create an authenticated Workspace chapter at the end of its notebook. */
export async function createWorkspaceChapter(
  input: CreateChapterInput,
): Promise<Chapter> {
  await requireAuthenticatedUser();
  const title = input.title.trim();
  if (!title) throw new Error("O título do capítulo é obrigatório.");

  const supabase = await createClient();
  const repository = createWorkspaceCreationRepository(
    supabase as unknown as Parameters<typeof createWorkspaceCreationRepository>[0],
  );
  const created = await repository.createChapter({
    id: globalThis.crypto.randomUUID(),
    notebookId: input.notebookId,
    title,
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return created;
}


/** Create an authenticated Workspace notebook at the end of its grimoire. */
export async function createWorkspaceNotebook(
  input: CreateNotebookInput,
): Promise<Notebook> {
  await requireAuthenticatedUser();
  const title = input.title.trim();
  if (!title) throw new Error("O título do caderno é obrigatório.");

  const supabase = await createClient();
  const repository = createWorkspaceCreationRepository(
    supabase as unknown as Parameters<typeof createWorkspaceCreationRepository>[0],
  );
  const created = await repository.createNotebook({
    id: globalThis.crypto.randomUUID(),
    grimoireId: input.grimoireId,
    title,
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return created;
}


/** Create an authenticated Workspace grimoire for the current user. */
export async function createWorkspaceGrimoire(
  input: CreateGrimoireInput,
): Promise<Grimoire> {
  const claims = await requireAuthenticatedUser();

  const supabase = await createClient();
  const repository = createGrimoireRepository(
    supabase as unknown as Parameters<typeof createGrimoireRepository>[0],
  );

  const title = input.title.trim();
  if (!title) {
    throw new Error("O título do grimório é obrigatório.");
  }

  const now = new Date().toISOString();

  const created = await repository.create({
    id: globalThis.crypto.randomUUID(),
    ownerId: claims.sub,
    title,
    createdAt: now,
    updatedAt: now,
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return created;
}

/** Persist the authenticated learning progress for one page. */
export async function setWorkspacePageProgress(input: {
  pageId: string;
  status: PageProgressStatus;
}): Promise<void> {
  const claims = await requireAuthenticatedUser();
  if (!["not-started", "in-progress", "completed"].includes(input.status)) {
    throw new Error("Estado de progresso inválido.");
  }
  const supabase = await createClient();
  const repository = new SupabasePageProgressRepository(supabase);

  await repository.setStatus(
    claims.sub,
    input.pageId,
    input.status,
    input.status === "completed" ? new Date().toISOString() : null,
  );
  revalidateLearningViews("page-progress-changed");
}

/** Move an authenticated Workspace page one position within its chapter. */
export async function moveWorkspacePage(
  input: MoveWorkspacePageInput,
): Promise<MoveWorkspacePageResult> {
  await requireAuthenticatedUser();

  if (input.direction !== "up" && input.direction !== "down") {
    throw new Error("Direção de movimento inválida.");
  }

  const supabase = await createClient();
  const repository = createPageRepository(
    supabase as unknown as RepositoryClient,
  );
  const result = await repository.move(input.id, input.direction);

  if (!result) {
    throw new Error("Página não encontrada.");
  }

  if (result.swappedPage) {
    revalidateLearningViews("learning-hierarchy-changed");
  }
  return result;
}


/** Rename an authenticated Workspace grimoire. */
export async function renameWorkspaceGrimoire(
  input: RenameWorkspaceItemInput,
): Promise<Grimoire> {
  await requireAuthenticatedUser();

  const supabase = await createClient();
  const repository = createGrimoireRepository(
    supabase as unknown as Parameters<typeof createGrimoireRepository>[0],
  );

  const title = input.title.trim();
  if (!title) {
    throw new Error("O título do grimório é obrigatório.");
  }

  const updated = await repository.update(input.id, {
    title,
    updatedAt: new Date().toISOString(),
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return updated;
}

/** Rename an authenticated Workspace notebook. */
export async function renameWorkspaceNotebook(
  input: RenameWorkspaceItemInput,
): Promise<Notebook> {
  await requireAuthenticatedUser();

  const supabase = await createClient();
  const repository = createNotebookRepository(
    supabase as unknown as Parameters<typeof createNotebookRepository>[0],
  );

  const title = input.title.trim();
  if (!title) {
    throw new Error("O título do caderno é obrigatório.");
  }

  const updated = await repository.update(input.id, {
    title,
    updatedAt: new Date().toISOString(),
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return updated;
}

/** Rename an authenticated Workspace chapter. */
export async function renameWorkspaceChapter(
  input: RenameWorkspaceItemInput,
): Promise<Chapter> {
  await requireAuthenticatedUser();

  const supabase = await createClient();
  const repository = createChapterRepository(
    supabase as unknown as Parameters<typeof createChapterRepository>[0],
  );

  const title = input.title.trim();
  if (!title) {
    throw new Error("O título do capítulo é obrigatório.");
  }

  const updated = await repository.update(input.id, {
    title,
    updatedAt: new Date().toISOString(),
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return updated;
}

/** Normalize a quick-page title and reject an empty submission. */
function normalizeQuickPageTitle(value: string): string {
  const title = value.trim();
  if (!title) throw new Error("O título da página é obrigatório.");
  return title;
}

type CreateQuickPageInput = {
  grimoireId: string;
  notebookId: string | null;
  title: string;
};

export type QuickPageResult = {
  notebook: Notebook;
  notebookCreated: boolean;
  chapter: Chapter;
  chapterCreated: boolean;
  page: Page;
};

/** Create the page and missing "Geral" hierarchy levels in one transaction. */
export async function createWorkspaceQuickPage(
  input: CreateQuickPageInput,
): Promise<QuickPageResult> {
  await requireAuthenticatedUser();
  const title = normalizeQuickPageTitle(input.title);

  const supabase = await createClient();
  const repository = createWorkspaceCreationRepository(
    supabase as unknown as Parameters<typeof createWorkspaceCreationRepository>[0],
  );
  const result = await repository.createQuickPage({
    id: globalThis.crypto.randomUUID(),
    grimoireId: input.grimoireId,
    notebookId: input.notebookId,
    title,
  });
  revalidateLearningViews("learning-hierarchy-changed");
  return result;
}
