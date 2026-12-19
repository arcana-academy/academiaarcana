"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { isPageSaveConflict, isPageSaveUnconfirmed, type Chapter, type Grimoire, type Notebook, type Page, type PageProgressStatus, type PageSaveActionResult, type WorkspaceState } from "@/domains/learning";
import {
  getWorkspaceCanonicalHref,
  openChapter,
  openGrimoire,
  openNotebook,
  openPage,
  resolveWorkspaceState,
} from "@/application/learning/workspace/state";

import { Workspace } from "./Workspace";
import type { WorkspaceDraftState } from "./PageEditor";
import {
  discardTransientDraft,
  emptyDraftSnapshot,
  hasOtherProtectedDrafts,
  hasProtectedDrafts,
  isCurrentDraftContext,
  isLogoutSubmitting,
  needsDraftProtection,
  publishTransientDraft,
  readDraft,
  setCurrentDraftContext,
  subscribeDrafts,
} from "./workspace-draft-store";
import { isMatchingPageSaveResponse } from "./workspace-save-response";
export { resetVolatileWorkspaceDraftsForTests } from "./workspace-draft-store";

type WorkspaceTree = Parameters<typeof Workspace>[0]["tree"];

/** Items persisted by the one-step page shortcut. */
export type QuickPageResult = {
  notebook: Notebook;
  notebookCreated: boolean;
  chapter: Chapter;
  chapterCreated: boolean;
  page: Page;
};

/** Snapshot the selection and draft authorizing an asynchronous creation. */
type CreationOrigin = {
  selection: WorkspaceState;
  selectionEpoch: number;
  ownerId: string | null;
  draft: WorkspaceDraftState | null;
};

function sameWorkspaceSelection(a: WorkspaceState, b: WorkspaceState): boolean {
  return a.grimoireId === b.grimoireId && a.notebookId === b.notebookId &&
    a.chapterId === b.chapterId && a.pageId === b.pageId;
}

/** Allow recovery navigation only to a hierarchy item present in the current tree. */
function isExistingWorkspaceSelection(tree: WorkspaceTree, selection: WorkspaceState): boolean {
  if (!selection.grimoireId) return false;
  const grimoire = tree.grimoires.find((item) => item.id === selection.grimoireId);
  if (!grimoire) return false;
  if (!selection.notebookId) return true;

  const notebook = (grimoire.notebooks ?? [])
    .find((item) => item.id === selection.notebookId);
  if (!notebook) return false;
  if (!selection.chapterId) return true;

  const chapter = (notebook.chapters ?? [])
    .find((item) => item.id === selection.chapterId);
  if (!chapter) return false;
  if (!selection.pageId) return true;

  return (chapter.pages ?? []).some((page) => page.id === selection.pageId);
}

type WorkspaceShellProps = {
  tree: WorkspaceTree;
  initialState: WorkspaceState;
  /** Verified by the server for this render; never inferred from a grimoire. */
  subjectId: string;
  sessionId: string;
  onCreateGrimoire: (input: { title: string }) => Promise<Grimoire>;
  onRenameGrimoire: (input: { id: string; title: string }) => Promise<Grimoire>;
  onRenameNotebook: (input: { id: string; title: string }) => Promise<Notebook>;
  onRenameChapter: (input: { id: string; title: string }) => Promise<Chapter>;
  onCreateNotebook: (input: { grimoireId: string; title: string }) => Promise<Notebook>;
  onCreateChapter: (input: { notebookId: string; title: string }) => Promise<Chapter>;
  onCreatePage: (input: { chapterId: string; title: string }) => Promise<Page>;
  /** Optional one-step path: creates missing "Geral" levels and the page. */
  onCreateQuickPage?: (input: {
    grimoireId: string;
    notebookId: string | null;
    title: string;
  }) => Promise<QuickPageResult>;
  onMovePage: (input: {
    id: string;
    direction: "up" | "down";
  }) => Promise<{
    movedPage: Page;
    swappedPage: Page | null;
  }>;
  onDeletePage: (id: string) => Promise<void>;
  onSavePage: (input: {
    id: string;
    title: string;
    content: Page["content"];
    expectedRevision: number;
  }) => Promise<PageSaveActionResult>;
  initialPageProgress?: Record<string, PageProgressStatus>;
  onSetPageProgress?: (input: {
    pageId: string;
    status: PageProgressStatus;
  }) => Promise<void>;
};

/** Find the selected page in the already-loaded Workspace hierarchy. */
function findSelectedPage(
  tree: WorkspaceTree,
  state: WorkspaceState,
): Page | null {
  const pages = tree.grimoires.flatMap((grimoire) =>
    (grimoire.notebooks ?? []).flatMap((notebook) =>
      (notebook.chapters ?? []).flatMap((chapter) => chapter.pages ?? []),
    ),
  );

  return pages.find((page) => page.id === state.pageId) ?? null;
}

/** Resolve the visible title for the current Workspace selection. */
function findWorkspaceTitle(
  tree: WorkspaceTree,
  state: WorkspaceState,
): string {
  const page = findSelectedPage(tree, state);
  if (page) return page.title;

  const chapters = tree.grimoires.flatMap((grimoire) =>
    (grimoire.notebooks ?? []).flatMap((notebook) => notebook.chapters ?? []),
  );
  const chapter = chapters.find((item) => item.id === state.chapterId);
  if (chapter) return chapter.title;

  const notebooks = tree.grimoires.flatMap(
    (grimoire) => grimoire.notebooks ?? [],
  );
  const notebook = notebooks.find((item) => item.id === state.notebookId);
  if (notebook) return notebook.title;

  const grimoire = tree.grimoires.find(
    (item) => item.id === state.grimoireId,
  );
  if (grimoire) return grimoire.title;

  return "Workspace";
}

/** Avoid duplicated items when the server tree refreshes after a successful creation. */
function mergePersistedAndCreated<T extends { id: string }>(
  persisted: T[],
  created: T[],
): T[] {
  const existingIds = new Set(persisted.map((item) => item.id));
  return [...persisted, ...created.filter((item) => !existingIds.has(item.id))];
}

/** Manage Workspace selection and saved page state on the client. */
export function WorkspaceShell({
  tree,
  initialState,
  subjectId,
  sessionId,
  onCreateGrimoire,
  onRenameGrimoire,
  onRenameNotebook,
  onRenameChapter,
  onCreateNotebook,
  onCreateChapter,
  onCreatePage,
  onCreateQuickPage,
  onMovePage,
  onDeletePage,
  onSavePage,
  initialPageProgress = {},
  onSetPageProgress = async () => undefined,
}: WorkspaceShellProps) {

  const [state, setState] = useState<WorkspaceState>(initialState);
  const latestSelectionRef = useRef(state);
  const selectionEpochRef = useRef(0);
  const initialLocationReconciled = useRef(false);
  const pendingLocationRecovery = useRef<WorkspaceState | null>(null);

  // Next.js can replace the browser URL while applying a server-action
  // revalidation even when the selected hierarchy item does not change. Run
  // after every shell render so mutations such as page saves reassert the
  // canonical, reloadable selection URL as well as explicit selections do.
  useEffect(() => {
    // A revalidation may remount the shell with an empty selection while the
    // browser still holds a deep link. Recover only from the authorized tree,
    // never from the URL alone or from another user's identifiers.
    if (!initialLocationReconciled.current) {
      initialLocationReconciled.current = true;
      const params = new URLSearchParams(window.location.search);
      const requestedState = resolveWorkspaceState(
        { grimoires: tree.grimoires },
        {
          grimoireId: params.get("grimoire"),
          notebookId: params.get("notebook"),
          chapterId: params.get("chapter"),
          pageId: params.get("page"),
        },
      );
      if (
        !state.grimoireId &&
        !state.notebookId &&
        !state.chapterId &&
        !state.pageId &&
        requestedState.grimoireId
      ) {
        pendingLocationRecovery.current = requestedState;
        queueMicrotask(() => setState(requestedState));
        return;
      }
    }
    if (pendingLocationRecovery.current) {
      const restored = pendingLocationRecovery.current;
      if (
        state.grimoireId !== restored.grimoireId ||
        state.notebookId !== restored.notebookId ||
        state.chapterId !== restored.chapterId ||
        state.pageId !== restored.pageId
      ) return;
      pendingLocationRecovery.current = null;
    }
    const canonicalHref = getWorkspaceCanonicalHref(state);
    const currentHref =
      window.location.pathname + window.location.search + window.location.hash;

    if (currentHref !== canonicalHref) {
      window.history.replaceState(window.history.state, "", canonicalHref);
    }
  });
  const [pages, setPages] = useState<Record<string, Page>>({});
  const [pageProgress, setPageProgress] = useState<Record<string, PageProgressStatus>>(initialPageProgress);
  const [renamedGrimoires, setRenamedGrimoires] = useState<Record<string, string>>({});
  const [renamedNotebooks, setRenamedNotebooks] = useState<Record<string, string>>({});
  const [renamedChapters, setRenamedChapters] = useState<Record<string, string>>({});
  const [createdGrimoires, setCreatedGrimoires] = useState<
    Array<Grimoire & {
      notebooks: Array<
        Notebook & { chapters: Array<Chapter & { pages: Page[] }> }
      >;
    }>
  >([]);
  const [createdNotebooks, setCreatedNotebooks] = useState<
    Record<string, Array<Notebook & { chapters: Array<Chapter & { pages: Page[] }> }>>
  >({});
  const [createdChapters, setCreatedChapters] = useState<
    Record<string, Array<Chapter & { pages: Page[] }>>
  >({});
  const [createdPages, setCreatedPages] = useState<Record<string, Page[]>>({});
  const [reorderedPages, setReorderedPages] = useState<Record<string, number>>({});
  const [deletedPageIds, setDeletedPageIds] = useState<string[]>([]);
  const [deletionFeedback, setDeletionFeedback] = useState("");
  const restoreFocusAfterDelete = useRef(false);
  const [navigationNotice, setNavigationNotice] = useState("");
  const ownerId = subjectId;
  const latestOwnerRef = useRef(ownerId);
  useEffect(() => { setCurrentDraftContext(ownerId, sessionId); }, [ownerId, sessionId]);
  useEffect(() => {
    if (!sameWorkspaceSelection(latestSelectionRef.current, state)) {
      selectionEpochRef.current += 1;
    }
    latestSelectionRef.current = state;
    latestOwnerRef.current = ownerId;
  }, [ownerId, state]);
  const activeDraft = useSyncExternalStore(
    subscribeDrafts,
    () => readDraft(ownerId, sessionId, state.pageId),
    emptyDraftSnapshot,
  );
  const scopeVisible = useSyncExternalStore(
    subscribeDrafts,
    () => isCurrentDraftContext(ownerId, sessionId),
    () => false,
  );
  const logoutSubmitting = useSyncExternalStore(
    subscribeDrafts,
    () => isLogoutSubmitting(ownerId, sessionId),
    () => false,
  );
  const onDraftStateChange = useCallback((snapshot: WorkspaceDraftState) => {
    publishTransientDraft(ownerId, sessionId, snapshot);
  }, [ownerId, sessionId]);

  /**
   * A pending save can authorize only an internal selection change, and only
   * after the learner has attested to exporting this exact draft revision.
   */
  const mayLeave = useCallback((allowPendingInternalSelection = false) => {
    const pending = readDraft(ownerId, sessionId, state.pageId);
    if (!needsDraftProtection(pending)) return true;
    // A fulfilled but mismatched response is no more reliable than a pending write.
    const unresolvedSave = Boolean(pending?.saving || pending?.saveStatus === "unconfirmed");
    if (unresolvedSave && pending) {
      if (allowPendingInternalSelection &&
          pending.recoveryCopyRevision === pending.revision) {
        setNavigationNotice("");
        return window.confirm(pending.saving
          ? "O salvamento original ainda não foi confirmado. Você declarou que baixou uma cópia desta revisão. Deseja continuar para outro item existente do Workspace, mantendo o salvamento original pendente?"
          : "O resultado da gravação não foi confirmado. Você declarou que baixou uma cópia desta revisão. Deseja selecionar outro item existente, preservando o rascunho sem repetir a gravação?",
        );
      }
      setNavigationNotice(
        pending.recoveryCopyRevision === pending.revision
          ? "A cópia desta revisão foi confirmada. Essa autorização vale somente para selecionar outro item existente do Workspace; criação, exclusão e saída da aba continuam bloqueadas."
          : pending.saving
            ? "O salvamento original ainda está pendente. Baixe uma cópia TXT ou JSON desta revisão e confirme a cópia antes de solicitar a navegação interna."
            : "O resultado da gravação não foi confirmado. Baixe uma cópia TXT ou JSON desta revisão e confirme a cópia antes de navegar internamente.",
      );
      return false;
    }
    setNavigationNotice("");
    if (pending?.saveStatus === "saved") {
      return window.confirm(
        "Existe uma cópia local de um salvamento anterior. Exporte-a antes de sair, se necessário. Sair e descartar essa cópia?",
      );
    }
    return window.confirm("Há alterações não salvas nesta página. Sair e descartar o rascunho?");
  }, [ownerId, sessionId, state.pageId]);

  const captureCreationOrigin = (): CreationOrigin => ({
    selection: { ...state },
    selectionEpoch: selectionEpochRef.current,
    ownerId,
    draft: readDraft(ownerId, sessionId, state.pageId),
  });

  /** Keep an existing selection and draft if anything changes while creation is pending. */
  const selectAfterCreation = (
    origin: CreationOrigin,
    choose: (current: WorkspaceState) => WorkspaceState,
  ) => {
    if (selectionEpochRef.current !== origin.selectionEpoch ||
        !sameWorkspaceSelection(latestSelectionRef.current, origin.selection) ||
        latestOwnerRef.current !== origin.ownerId ||
        readDraft(origin.ownerId, sessionId, origin.selection.pageId) !== origin.draft) {
      setNavigationNotice(
        "Item criado. Sua seleção e alterações recentes foram preservadas. Salve a página antes de abrir o novo item.",
      );
      return;
    }
    const next = choose(latestSelectionRef.current);
    discardTransientDraft(origin.ownerId, sessionId, origin.selection.pageId);
    if (!sameWorkspaceSelection(latestSelectionRef.current, next)) {
      selectionEpochRef.current += 1;
    }
    latestSelectionRef.current = next;
    setState(next);
    setNavigationNotice("");
  };

  /** Guard controlled links, forms and unload. Browser history traversal remains unguarded. */
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasProtectedDrafts(ownerId, sessionId)) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const followLink = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const element = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(element instanceof HTMLAnchorElement) ||
          element.hasAttribute("download") || element.target === "_blank") return;
      const destination = new URL(element.href, window.location.href);
      if (destination.origin === window.location.origin &&
          destination.pathname === window.location.pathname &&
          destination.search === window.location.search) return;
      if (!hasProtectedDrafts(ownerId, sessionId)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (hasOtherProtectedDrafts(ownerId, sessionId, state.pageId)) {
        setNavigationNotice("Existe outro rascunho protegido nesta sessão. Volte à página e conclua o salvamento antes de sair.");
        return;
      }
      if (!mayLeave()) return;
      discardTransientDraft(ownerId, sessionId, state.pageId);
      window.location.assign(destination.href);
    };
    const submitForm = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || form.closest(".workspace-shell")) return;
      // ProtectedSignOutForm handles the global logout; never discard here.
      if (form.matches('[data-aa-protected-sign-out="true"]')) return;
      if (!hasProtectedDrafts(ownerId, sessionId)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (hasOtherProtectedDrafts(ownerId, sessionId, state.pageId)) {
        setNavigationNotice("Existe outro rascunho protegido nesta sessão. Conclua o salvamento antes de sair.");
        return;
      }
      if (!mayLeave()) return;
      discardTransientDraft(ownerId, sessionId, state.pageId);
      form.requestSubmit(event.submitter instanceof HTMLElement ? event.submitter : undefined);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", followLink, true);
    document.addEventListener("submit", submitForm, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", followLink, true);
      document.removeEventListener("submit", submitForm, true);
    };
  }, [mayLeave, ownerId, sessionId, state.pageId]);

  // The keyed PageEditor unmounts after successful deletion. Return focus
  // to the surviving editor region, never to a now-detached delete button.
  useEffect(() => {
    if (!restoreFocusAfterDelete.current) return;
    restoreFocusAfterDelete.current = false;
    if (!state.pageId) document.getElementById("current")?.focus();
  }, [state.pageId, deletedPageIds]);

  const workspaceTree = useMemo<WorkspaceTree>(() => ({
    grimoires: mergePersistedAndCreated(tree.grimoires, createdGrimoires).map((grimoire) => ({
      ...grimoire,
      title: renamedGrimoires[grimoire.id] ?? grimoire.title,
      notebooks: mergePersistedAndCreated(
        grimoire.notebooks ?? [],
        createdNotebooks[grimoire.id] ?? [],
      )
        .sort((left, right) => left.position - right.position)
        .map((notebook) => ({
        ...notebook,
        title: renamedNotebooks[notebook.id] ?? notebook.title,
        chapters: mergePersistedAndCreated(
          notebook.chapters ?? [],
          createdChapters[notebook.id] ?? [],
        )
          .sort((left, right) => left.position - right.position)
          .map((chapter) => ({
          ...chapter,
          title: renamedChapters[chapter.id] ?? chapter.title,
          pages: mergePersistedAndCreated(
            chapter.pages ?? [],
            createdPages[chapter.id] ?? [],
          )
            .map((page) => pages[page.id] ?? page)
            .filter((page) => !deletedPageIds.includes(page.id))
            .sort(
              (left, right) =>
                (reorderedPages[left.id] ?? left.position) -
                  (reorderedPages[right.id] ?? right.position) ||
                left.id.localeCompare(right.id),
            ),
        })),
    })),
  })),
  }), [
    createdChapters,
    createdGrimoires,
    renamedChapters,
    renamedGrimoires,
    renamedNotebooks,
    createdNotebooks,
    createdPages,
    deletedPageIds,
    pages,
    reorderedPages,
    tree,
  ]);

  /**
   * Moves the Workspace to another existing selection after the leave guard allows it.
   * Declared after `workspaceTree` because it validates the target against that tree.
   * A pending save keeps its snapshot and original Promise; any other draft is discarded.
   */
  const leaveSelection = (next: WorkspaceState) => {
    if (sameWorkspaceSelection(latestSelectionRef.current, next)) return;
    if (!isExistingWorkspaceSelection(workspaceTree, next)) {
      setNavigationNotice("A recuperação permite somente selecionar itens existentes do Workspace.");
      return;
    }

    const pending = readDraft(ownerId, sessionId, state.pageId);
    const preserveUnresolvedDraft = Boolean(pending?.saving || pending?.saveStatus === "unconfirmed");
    if (!mayLeave(preserveUnresolvedDraft)) return;

    // Keep the pending or unconfirmed snapshot available by owner/page.
    // Creation, deletion, external navigation and document unload do not use this path.
    if (!preserveUnresolvedDraft) {
      discardTransientDraft(ownerId, sessionId, state.pageId);
    }
    if (!sameWorkspaceSelection(latestSelectionRef.current, next)) {
      selectionEpochRef.current += 1;
    }
    latestSelectionRef.current = next;
    setState(next);
    setNavigationNotice(
      preserveUnresolvedDraft
        ? pending?.saving
          ? "Você continuou no Workspace. O salvamento original permanece pendente e o rascunho continua preservado nesta aba."
          : "Você continuou no Workspace. O salvamento não foi confirmado e o rascunho continua preservado nesta aba."
        : "",
    );
  };

  const selectedPage = useMemo(() => {
    const persistedPage = findSelectedPage(workspaceTree, state);
    if (!persistedPage) return null;

    return pages[persistedPage.id] ?? persistedPage;
  }, [pages, state, workspaceTree]);

  const title = useMemo(
    () => (selectedPage ? selectedPage.title : findWorkspaceTitle(workspaceTree, state)),
    [selectedPage, state, workspaceTree],
  );

  const pageMovement = useMemo(() => {
    if (!selectedPage || !state.chapterId) {
      return { canMoveUp: false, canMoveDown: false };
    }

    const chapter = workspaceTree.grimoires
      .flatMap((grimoire) => grimoire.notebooks ?? [])
      .flatMap((notebook) => notebook.chapters ?? [])
      .find((item) => item.id === state.chapterId);

    const pagesInChapter = [...(chapter?.pages ?? [])].sort(
      (left, right) =>
        (reorderedPages[left.id] ?? left.position) -
          (reorderedPages[right.id] ?? right.position) ||
        left.id.localeCompare(right.id),
    );
    const index = pagesInChapter.findIndex(
      (page) => page.id === selectedPage.id,
    );

    return {
      canMoveUp: index > 0,
      canMoveDown: index >= 0 && index < pagesInChapter.length - 1,
    };
  }, [reorderedPages, selectedPage, state.chapterId, workspaceTree]);

  /** Rename a grimoire and reflect the persisted title locally. */
  const renameGrimoire = async (input: { id: string; title: string }) => {
    const updated = await onRenameGrimoire(input);
    setRenamedGrimoires((current) => ({
      ...current,
      [updated.id]: updated.title,
    }));
    return updated;
  };

  /** Rename a notebook and reflect the persisted title locally. */
  const renameNotebook = async (input: { id: string; title: string }) => {
    const updated = await onRenameNotebook(input);
    setRenamedNotebooks((current) => ({
      ...current,
      [updated.id]: updated.title,
    }));
    return updated;
  };

  /** Rename a chapter and reflect the persisted title locally. */
  const renameChapter = async (input: { id: string; title: string }) => {
    const updated = await onRenameChapter(input);
    setRenamedChapters((current) => ({
      ...current,
      [updated.id]: updated.title,
    }));
    return updated;
  };

  /** Create a grimoire, add it to the local tree, and select it. */
  const createGrimoire = async (input: { title: string }) => {
    if (!mayLeave()) throw new Error("Navegação cancelada para preservar o rascunho.");
    const origin = captureCreationOrigin();
    const created = await onCreateGrimoire(input);
    const grimoire = {
      ...created,
      notebooks: [] as Array<
        Notebook & { chapters: Array<Chapter & { pages: Page[] }> }
      >,
    };
    setCreatedGrimoires((current) => [...current, grimoire]);
    selectAfterCreation(origin, (current) => openGrimoire(current, created.id));
    return created;
  };

  /** Create a notebook, add it to the local tree, and select it. */
  const createNotebook = async (input: { grimoireId: string; title: string }) => {
    if (!mayLeave()) throw new Error("Navegação cancelada para preservar o rascunho.");
    const origin = captureCreationOrigin();
    const created = await onCreateNotebook(input);
    const notebook = {
      ...created,
      chapters: [] as Array<Chapter & { pages: Page[] }>,
    };
    setCreatedNotebooks((current) => ({
      ...current,
      [created.grimoireId]: [
        ...(current[created.grimoireId] ?? []),
        notebook,
      ],
    }));
    selectAfterCreation(origin, (current) =>
      openNotebook({ ...current, grimoireId: created.grimoireId }, created.id),
    );
    return created;
  };

  /** Create a chapter, add it to the local tree, and select it. */
  const createChapter = async (input: { notebookId: string; title: string }) => {
    if (!mayLeave()) throw new Error("Navegação cancelada para preservar o rascunho.");
    const origin = captureCreationOrigin();
    const created = await onCreateChapter(input);
    const chapter = { ...created, pages: [] as Page[] };
    setCreatedChapters((current) => ({
      ...current,
      [created.notebookId]: [...(current[created.notebookId] ?? []), chapter],
    }));
    selectAfterCreation(origin, (current) =>
      openChapter({
        ...current,
        notebookId: created.notebookId,
        chapterId: created.id,
        pageId: null,
      }, created.id),
    );
    return created;
  };

  /** Create a page, add it to the local tree, and select it for editing. */
  const createPage = async (input: { chapterId: string; title: string }) => {
    if (!mayLeave()) throw new Error("Navegação cancelada para preservar o rascunho.");
    const origin = captureCreationOrigin();
    const created = await onCreatePage(input);
    setCreatedPages((current) => ({
      ...current,
      [created.chapterId]: [...(current[created.chapterId] ?? []), created],
    }));
    setPages((current) => ({ ...current, [created.id]: created }));
    selectAfterCreation(origin, (current) =>
      openPage({ ...current, chapterId: created.chapterId }, created.id),
    );
    return created;
  };

  /** Create a page in one step, adding any new "Geral" notebook/chapter locally. */
  const createQuickPage = onCreateQuickPage
    ? async (input: { grimoireId: string; notebookId: string | null; title: string }) => {
      if (!mayLeave()) throw new Error("Navegação cancelada para preservar o rascunho.");
      const origin = captureCreationOrigin();
      const result = await onCreateQuickPage(input);
      const { notebook, chapter, page } = result;
      if (result.notebookCreated) {
        setCreatedNotebooks((current) => ({
          ...current,
          [notebook.grimoireId]: [
            ...(current[notebook.grimoireId] ?? []),
            { ...notebook, chapters: [] },
          ],
        }));
      }
      if (result.chapterCreated) {
        setCreatedChapters((current) => ({
          ...current,
          [chapter.notebookId]: [...(current[chapter.notebookId] ?? []), { ...chapter, pages: [] }],
        }));
      }
      setCreatedPages((current) => ({
        ...current,
        [page.chapterId]: [...(current[page.chapterId] ?? []), page],
      }));
      setPages((current) => ({ ...current, [page.id]: page }));
      selectAfterCreation(origin, () => ({
        grimoireId: notebook.grimoireId,
        notebookId: notebook.id,
        chapterId: chapter.id,
        pageId: page.id,
      }));
      return page;
    }
    : undefined;

  /** Move the selected page one position and update both affected local positions. */
  const movePage = async (direction: "up" | "down") => {
    if (!selectedPage) return;

    const result = await onMovePage({
      id: selectedPage.id,
      direction,
    });

    setReorderedPages((current) => ({
      ...current,
      [result.movedPage.id]: result.movedPage.position,
      ...(result.swappedPage
        ? { [result.swappedPage.id]: result.swappedPage.position }
        : {}),
    }));

  };

  /** Adapt page movement to the Workspace editor callback contract. */
  const handleMovePage = movePage;

  /** Delete a page, clear its local state, and keep the chapter selected. */
  const deletePage = async (id: string) => {
    if (!mayLeave()) throw new Error("Exclusão cancelada para preservar o rascunho.");
    await onDeletePage(id);
    discardTransientDraft(ownerId, sessionId, id);
    restoreFocusAfterDelete.current = state.pageId === id;
    setDeletionFeedback("Página excluída. Retorno ao capítulo.");
    setDeletedPageIds((current) =>
      current.includes(id) ? current : [...current, id],
    );
    setPages((current) =>
      Object.fromEntries(
        Object.entries(current).filter(([pageId]) => pageId !== id),
      ),
    );
    setCreatedPages((current) =>
      Object.fromEntries(
        Object.entries(current).map(([chapterId, chapterPages]) => [
          chapterId,
          chapterPages.filter((page) => page.id !== id),
        ]),
      ),
    );
    setState((current) =>
      current.pageId === id
        ? { ...current, pageId: null }
        : current,
    );
  };

  /** Persist the selected page progress and reflect it locally. */
  const setSelectedPageProgress = async (status: PageProgressStatus) => {
    if (!selectedPage) return;

    await onSetPageProgress({ pageId: selectedPage.id, status });
    setPageProgress((current) => ({ ...current, [selectedPage.id]: status }));
  };

  /** Persist a page and immediately reflect the returned version in the shell. */
  const savePage = async (input: {
    id: string;
    title: string;
    content: Page["content"];
    expectedRevision: number;
  }) => {
    const saved = await onSavePage(input);
    // A response for another page (including a CAS conflict) is not authoritative.
    if (!isMatchingPageSaveResponse(saved, input.id)) return saved;
    // A refused conditional save leaves the shell's stored version untouched.
    if (isPageSaveConflict(saved) || isPageSaveUnconfirmed(saved)) return saved;
    setPages((current) => ({ ...current, [saved.id]: saved }));
    return saved;
  };

  // Never render another session's editor state while the session is unverified.
  if (!scopeVisible || logoutSubmitting) {
    return (
      <section role="status" aria-live="polite" className="aa-card aa-card-default">
        {logoutSubmitting
          ? "Encerrando sessão. Seus materiais permanecem protegidos."
          : "Não foi possível confirmar a identidade desta sessão. O editor está protegido."}
      </section>
    );
  }

  return (
    <Workspace
      tree={workspaceTree}
      state={state}
      title={title}
      selectedPage={selectedPage}
      deletionFeedback={deletionFeedback}
      navigationNotice={navigationNotice}
      draftSnapshot={activeDraft}
      onDraftStateChange={onDraftStateChange}
      canMovePageUp={pageMovement.canMoveUp}
      canMovePageDown={pageMovement.canMoveDown}
      onOpenGrimoire={(id) => leaveSelection(openGrimoire(state, id))}
      onCreateGrimoire={createGrimoire}
      onRenameGrimoire={renameGrimoire}
      onRenameNotebook={renameNotebook}
      onRenameChapter={renameChapter}
      onOpenNotebook={(id) => leaveSelection(openNotebook(state, id))}
      onOpenChapter={(id) => {
        setDeletionFeedback("");
        leaveSelection(openChapter(state, id));
      }}
      onOpenPage={(id) => {
        setDeletionFeedback("");
        leaveSelection(openPage(state, id));
      }}
      onCreateNotebook={createNotebook}
      onCreateChapter={createChapter}
      onCreatePage={createPage}
      onCreateQuickPage={createQuickPage}
      onMovePage={handleMovePage}
      onDeletePage={deletePage}
      onSavePage={savePage}
      pageProgressStatus={selectedPage ? pageProgress[selectedPage.id] ?? "not-started" : "not-started"}
      onSetPageProgress={setSelectedPageProgress}
    />
  );
}
