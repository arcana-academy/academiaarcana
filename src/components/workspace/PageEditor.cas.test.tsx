// @vitest-environment jsdom

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Page, PageContent, PageSaveConflict } from "@/domains/learning";
import { PageEditor, type WorkspaceDraftState } from "./PageEditor";

type SaveInput = {
  id: string;
  title: string;
  content: PageContent;
  expectedRevision: number;
};

const basePage: Page = {
  id: "p-cas",
  chapterId: "c1",
  title: "Fotossíntese",
  content: {
    type: "document",
    blocks: [{ type: "paragraph", content: "Texto inicial." }],
  },
  position: 0,
  createdAt: "2026-12-01",
  updatedAt: "2026-12-01",
  revision: 2,
};

const noop = {
  canMoveUp: false,
  canMoveDown: false,
  onMove: vi.fn(() => Promise.resolve()),
  onDelete: vi.fn(() => Promise.resolve()),
};

/**
 * Synthetic stand-in for the conditional UPDATE: it writes only when the
 * stored revision equals expectedRevision, exactly like the SQL predicate.
 */
function createFakeStore(initial: Page) {
  let stored = initial;
  const save = vi.fn((input: SaveInput): Promise<Page | PageSaveConflict> => {
    const currentRevision = stored.revision ?? 0;
    if (input.expectedRevision !== currentRevision) {
      return Promise.resolve({ status: "conflict", pageId: input.id, currentRevision });
    }
    stored = {
      ...stored,
      title: input.title,
      content: input.content,
      revision: currentRevision + 1,
    };
    return Promise.resolve(stored);
  });
  return { save, read: () => stored };
}

describe("PageEditor concurrency control (AA-008)", () => {
  afterEach(() => vi.restoreAllMocks());

  test("sends the loaded revision and then the revision returned by its own save", async () => {
    const store = createFakeStore(basePage);
    render(<PageEditor {...noop} page={basePage} onSave={store.save} />);

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Primeira" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeInTheDocument();
    expect(store.save).toHaveBeenLastCalledWith(expect.objectContaining({ expectedRevision: 2 }));

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Segunda" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(store.save).toHaveBeenCalledTimes(2));
    expect(store.save).toHaveBeenLastCalledWith(expect.objectContaining({ expectedRevision: 3 }));
    expect(store.read()).toMatchObject({ title: "Segunda", revision: 4 });
  });

  test("an older tab cannot overwrite a newer save and keeps its own draft", async () => {
    const store = createFakeStore(basePage);
    render(
      <>
        <section aria-label="Aba A">
          <PageEditor {...noop} page={basePage} onSave={store.save} />
        </section>
        <section aria-label="Aba B">
          <PageEditor {...noop} page={basePage} onSave={store.save} />
        </section>
      </>,
    );
    const regionA = screen.getByRole("region", { name: "Aba A" });
    const regionB = screen.getByRole("region", { name: "Aba B" });
    const tabA = within(regionA);
    const tabB = within(regionB);
    // Both editors reuse the same element ids, so address each tab's block directly.
    const blockOf = (region: HTMLElement) => region.querySelector("textarea") as HTMLTextAreaElement;

    fireEvent.change(blockOf(regionA), { target: { value: "Versão nova da aba A." } });
    fireEvent.click(tabA.getByRole("button", { name: "Salvar página" }));
    expect(await tabA.findByText("Página salva.")).toBeInTheDocument();

    fireEvent.change(blockOf(regionB), { target: { value: "Versão antiga da aba B." } });
    fireEvent.click(tabB.getByRole("button", { name: "Salvar página" }));

    expect(await tabB.findByText(/foi alterada ou removida em outra aba/)).toBeInTheDocument();
    expect(tabB.getByText(/Nada foi substituído/)).toBeInTheDocument();
    // The lossless .json export keeps decorative images the .txt omits.
    expect(tabB.getByText(/Nada foi substituído/)).toHaveTextContent(/dados estruturados desta página \(\.json\)/);
    expect(tabB.queryByText("Página salva.")).toBeNull();
    expect(blockOf(regionB)).toHaveValue("Versão antiga da aba B.");

    // The stored page still holds tab A's newer save.
    expect(store.read().content.blocks[0]).toMatchObject({ content: "Versão nova da aba A." });
    expect(store.read().revision).toBe(3);

    // Retrying from the stale tab is refused again; nothing is overwritten.
    fireEvent.click(tabB.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(store.save).toHaveBeenCalledTimes(3));
    expect(store.save).toHaveBeenLastCalledWith(expect.objectContaining({ expectedRevision: 2 }));
    expect(store.read().content.blocks[0]).toMatchObject({ content: "Versão nova da aba A." });
  });

  test("a conflict keeps progress unavailable because the draft is still unsaved", async () => {
    const onSave = vi.fn((input: SaveInput): Promise<PageSaveConflict> => Promise.resolve({
      status: "conflict",
      pageId: input.id,
      currentRevision: 9,
    }));
    const onSetProgress = vi.fn(() => Promise.resolve());
    render(
      <PageEditor {...noop} page={basePage} onSave={onSave} onSetProgress={onSetProgress} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText(/Nada foi substituído/)).toBeInTheDocument();

    const progressButton = screen.getByRole("button", { name: "Concluir página" });
    expect(progressButton).toBeDisabled();
    fireEvent.click(progressButton);
    expect(onSetProgress).not.toHaveBeenCalled();
  });

  test("its own write becomes the base even when the learner kept typing", async () => {
    let resolveSave!: (saved: Page) => void;
    const onSave = vi.fn((_input: SaveInput) => new Promise<Page>((resolve) => {
      resolveSave = resolve;
    }));
    render(<PageEditor {...noop} page={basePage} onSave={onSave} />);

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Ainda digitando" } });
    await act(() => {
      resolveSave({ ...basePage, revision: 3 });
      return Promise.resolve();
    });

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
    expect(onSave).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: "Ainda digitando", expectedRevision: 3 }),
    );
  });

  test("editing after a conflict keeps the notice until the learner reloads", async () => {
    const onSave = vi.fn((input: SaveInput): Promise<PageSaveConflict> => Promise.resolve({
      status: "conflict",
      pageId: input.id,
      currentRevision: 9,
    }));
    render(<PageEditor {...noop} page={basePage} onSave={onSave} />);

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText(/Nada foi substituído/)).toBeInTheDocument();
    expect(screen.getByText(/Baixar dados estruturados desta página \(\.json\)/, { selector: "p" }))
      .toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Continuo escrevendo" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));

    expect(screen.getByText(/Nada foi substituído/)).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Continuo escrevendo");
  });

  test("a retry after a conflict keeps the notice when its response is lost", async () => {
    let rejectRetry!: (error: Error) => void;
    const onSave = vi.fn()
      .mockResolvedValueOnce({ status: "conflict", pageId: basePage.id, currentRevision: 9 })
      .mockImplementationOnce(() => new Promise<Page>((_resolve, reject) => {
        rejectRetry = reject;
      }));
    const snapshots: WorkspaceDraftState[] = [];
    render(
      <PageEditor
        {...noop}
        page={basePage}
        onSave={onSave}
        onDraftStateChange={(snapshot) => snapshots.push(snapshot)}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText(/Nada foi substituído/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(screen.getByText("Salvando página…")).toBeInTheDocument();
    expect(screen.getByText(/Nada foi substituído/)).toBeInTheDocument();

    await act(() => {
      rejectRetry(new Error("rede indisponível"));
      return Promise.resolve();
    });
    expect(screen.getByText(/Salvamento sem confirmação/)).toBeInTheDocument();
    expect(screen.getByText(/Nada foi substituído/)).toBeInTheDocument();
    // Transport failure after an attempt is uncertain, never safe to replay.
    expect(snapshots.at(-1)).toMatchObject({ saveStatus: "unconfirmed", dirty: true });
  });

  test("a repeated conflict is announced again in the live region", async () => {
    const onSave = vi.fn((input: SaveInput): Promise<PageSaveConflict> => Promise.resolve({
      status: "conflict",
      pageId: input.id,
      currentRevision: 9,
    }));
    render(<PageEditor {...noop} page={basePage} onSave={onSave} />);

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await screen.findByText(/Nada foi substituído/);
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));

    const live = await screen.findByText(/Nada foi substituído/);
    expect(live).toHaveAttribute("role", "status");
    expect(screen.getAllByText(/Nada foi substituído/)).toHaveLength(1);
  });

  test("a successful save after a conflict clears the notice", async () => {
    const onSave = vi.fn()
      .mockResolvedValueOnce({ status: "conflict", pageId: basePage.id, currentRevision: 9 })
      .mockResolvedValueOnce({ ...basePage, revision: 10 });
    render(<PageEditor {...noop} page={basePage} onSave={onSave} />);

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await screen.findByText(/Nada foi substituído/);
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));

    expect(await screen.findByText("Página salva.")).toBeInTheDocument();
    expect(screen.queryByText(/Nada foi substituído/)).not.toBeInTheDocument();
  });

  test("adding a block during a save never enables a second concurrent save", async () => {
    let resolveSave!: (saved: Page) => void;
    const onSave = vi.fn((_input: SaveInput) => new Promise<Page>((resolve) => {
      resolveSave = resolve;
    }));
    render(<PageEditor {...noop} page={basePage} onSave={onSave} />);

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));

    // The save stays in flight: a second request would reuse the old revision
    // and be refused as a false conflict.
    expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
    expect(onSave).toHaveBeenCalledTimes(1);

    await act(() => {
      resolveSave({ ...basePage, revision: 3 });
      return Promise.resolve();
    });
    expect(screen.getByRole("button", { name: "Salvar página" })).toBeEnabled();
  });
});
