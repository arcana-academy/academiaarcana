export type PageContentBlock = {
    type: string;
    content: string;
    accessibility?: { description?: string; decorative?: boolean };
  };
  
  export type PageContent = {
    type: "document";
    blocks: PageContentBlock[];
  };
  
  export type Grimoire = {
    id: string;
    ownerId: string;
    title: string;
    description?: string;
    icon?: string;
    cover?: string;
    createdAt: string;
    updatedAt: string;
  };
  
  export type Notebook = {
    id: string;
    grimoireId: string;
    title: string;
    description?: string;
    position: number;
    createdAt: string;
    updatedAt: string;
  };
  
  export type Chapter = {
    id: string;
    notebookId: string;
    title: string;
    position: number;
    createdAt: string;
    updatedAt: string;
  };
  
  export type Page = {
    id: string;
    chapterId: string;
    title: string;
    content: PageContent;
    position: number;
    createdAt: string;
    updatedAt: string;
    /**
     * Database-controlled, monotonic content revision (AA-008 / DEC-CAS-01/B).
     * Optional only so that fixtures built before the column existed keep
     * compiling; every row read from Supabase carries it.
     */
    revision?: number;
  };

  /** A conditional page write was refused because another save landed first. */
  export type PageSaveConflict = {
    status: "conflict";
    pageId: string;
    /** Revision currently stored, or null when the page is no longer readable. */
    currentRevision: number | null;
  };

  /** The server could not establish whether its conditional write took effect. */
  export type PageSaveUnconfirmed = { status: "unconfirmed"; pageId: string };
  export type PageSaveActionResult = Page | PageSaveConflict | PageSaveUnconfirmed;

  export function isPageSaveUnconfirmed(value: unknown): value is PageSaveUnconfirmed {
    return typeof value === "object" && value !== null &&
      (value as { status?: unknown }).status === "unconfirmed" &&
      typeof (value as { pageId?: unknown }).pageId === "string";
  }

  export type PageConditionalUpdateResult =
    | { status: "updated"; page: Page }
    | PageSaveConflict;

  /** Narrow a save response to the conflict outcome. */
  export function isPageSaveConflict(value: unknown): value is PageSaveConflict {
    return typeof value === "object" && value !== null &&
      (value as { status?: unknown }).status === "conflict" &&
      typeof (value as { pageId?: unknown }).pageId === "string";
  }
  
export type PageMoveDirection = "up" | "down";

export type PageMoveResult = {
  movedPage: Page;
  swappedPage: Page | null;
};


  export type WorkspaceState = {
    grimoireId: string | null;
    notebookId: string | null;
    chapterId: string | null;
    pageId: string | null;
  };
  
  export interface GrimoireRepository {
    create(grimoire: Grimoire): Promise<Grimoire>;
    getById(id: string): Promise<Grimoire | null>;
    listByOwner(ownerId: string): Promise<Grimoire[]>;
    update(id: string, changes: Partial<Grimoire>): Promise<Grimoire>;
    delete(id: string): Promise<void>;
  }
  
  export interface NotebookRepository {
    create(notebook: Notebook): Promise<Notebook>;
    listByGrimoire(grimoireId: string): Promise<Notebook[]>;
    getById(id: string): Promise<Notebook | null>;
    update(id: string, changes: Partial<Notebook>): Promise<Notebook>;
    delete(id: string): Promise<void>;
    reorder(id: string, position: number): Promise<void>;
  }
  
  export interface ChapterRepository {
    create(chapter: Chapter): Promise<Chapter>;
    listByNotebook(notebookId: string): Promise<Chapter[]>;
    getById(id: string): Promise<Chapter | null>;
    update(id: string, changes: Partial<Chapter>): Promise<Chapter>;
    delete(id: string): Promise<void>;
    reorder(id: string, position: number): Promise<void>;
  }
  
  export interface PageRepository {
    create(page: Page): Promise<Page>;
    listByChapter(chapterId: string): Promise<Page[]>;
    getById(id: string): Promise<Page | null>;
    update(id: string, changes: Partial<Page>): Promise<Page>;
    /**
     * Atomically apply title/content changes only when the stored revision
     * still equals expectedRevision. Never overwrites a divergent revision.
     */
    updateIfRevision(
      id: string,
      expectedRevision: number,
      changes: Pick<Partial<Page>, "title" | "content" | "updatedAt">,
    ): Promise<PageConditionalUpdateResult>;
    delete(id: string): Promise<void>;
    reorder(id: string, position: number): Promise<void>;
  }

  export interface PageMovementRepository {
    move(
      id: string,
      direction: PageMoveDirection,
    ): Promise<PageMoveResult | null>;
  }
