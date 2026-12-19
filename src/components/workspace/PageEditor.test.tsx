// @vitest-environment jsdom

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Page } from "@/domains/learning";
import { PageEditor } from "./PageEditor";

const page: Page = {
  id: "p1",
  chapterId: "c1",
  title: "Dor lombar",
  content: {
    type: "document",
    blocks: [{ type: "paragraph", content: "Conteúdo inicial." }],
  },
  position: 0,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
};

const movementProps = {
  canMoveUp: false,
  canMoveDown: false,
  onMove: vi.fn(() => Promise.resolve()),
};

type SaveInput = {
  id: string;
  title: string;
  content: Page["content"];
};

describe("PageEditor", () => {
  test("NAV-02 confirms a manual export for the exact pending revision", () => {
    const onSave = vi.fn(() => new Promise<Page>(() => undefined));
    const onDraftStateChange = vi.fn();
    render(<PageEditor {...movementProps} page={page}
      onDelete={vi.fn(async () => undefined)} onSave={onSave}
      onDraftStateChange={onDraftStateChange} />);
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Revisão exportada" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(screen.getByRole("button", { name: "Confirmo que já baixei uma cópia TXT ou JSON desta revisão" }))
      .toBeEnabled();
    fireEvent.click(screen.getByRole("button", {
      name: "Confirmo que já baixei uma cópia TXT ou JSON desta revisão",
    }));
    expect(onDraftStateChange).toHaveBeenLastCalledWith(expect.objectContaining({
      pageId: page.id,
      revision: 1,
      recoveryCopyRevision: 1,
      saving: true,
      saveStatus: "saving",
    }));
    expect(screen.getByText(/Uma segunda confirmação será solicitada/)).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  test("NAV-04 invalidates the export acknowledgement after any later edit", () => {
    const onSave = vi.fn(() => new Promise<Page>(() => undefined));
    const onDraftStateChange = vi.fn();
    render(<PageEditor {...movementProps} page={page}
      onDelete={vi.fn(async () => undefined)} onSave={onSave}
      onDraftStateChange={onDraftStateChange} />);
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Primeira revisão" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    fireEvent.click(screen.getByRole("button", {
      name: "Confirmo que já baixei uma cópia TXT ou JSON desta revisão",
    }));
    expect(onDraftStateChange).toHaveBeenLastCalledWith(expect.objectContaining({
      revision: 1, recoveryCopyRevision: 1, saving: true,
    }));

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Edição posterior" },
    });
    expect(onDraftStateChange).toHaveBeenLastCalledWith(expect.objectContaining({
      revision: 2, recoveryCopyRevision: null, saving: true,
    }));
    expect(screen.getByRole("button", {
      name: "Confirmo que já baixei uma cópia TXT ou JSON desta revisão",
    })).toBeEnabled();
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  test("acknowledges a matching confirmed snapshot only after the editor sees it", () => {
    const confirmed = {
      pageId: page.id, title: page.title, content: page.content,
      revision: 12, recoveryCopyRevision: null, dirty: false, saving: false, saveStatus: "saved" as const,
    };
    const onDraftStateChange = vi.fn();
    const onSave = vi.fn(async () => page);
    render(<PageEditor {...movementProps} page={page} initialDraft={confirmed}
      onDraftStateChange={onDraftStateChange}
      onDelete={vi.fn(async () => undefined)} onSave={onSave} />);
    expect(screen.getByText("Página salva.")).toBeInTheDocument();
    expect(onDraftStateChange).toHaveBeenCalledWith({
      ...confirmed, saveStatus: "idle",
    });
    expect(onSave).not.toHaveBeenCalled();
  });

  test("offers manual export while a save never responds, without retrying", () => {
    const pendingSave = vi.fn(() => new Promise<Page>(() => undefined));
    render(<PageEditor {...movementProps} page={page}
      onDelete={vi.fn(async () => undefined)} onSave={pendingSave} />);
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Rascunho que precisa de cópia" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
    expect(screen.getByText(/nenhum novo salvamento será iniciado/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Baixar texto acessível/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Baixar dados estruturados/ })).toBeEnabled();
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Outra edição enquanto aguarda" },
    });
    expect(screen.getByLabelText("Título")).toHaveValue("Outra edição enquanto aguarda");
    expect(pendingSave).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Página salva.")).not.toBeInTheDocument();
  });

  test("keeps divergent confirmed content separate from the loaded page", () => {
    const savedCopy = {
      pageId: page.id,
      title: "Cópia anterior que diverge",
      content: { type: "document" as const, blocks: [{ type: "paragraph" as const, content: "Conteúdo antigo." }] },
      revision: 8, recoveryCopyRevision: null, dirty: false, saving: false, saveStatus: "saved" as const,
    };
    const onDraftStateChange = vi.fn();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<PageEditor {...movementProps} page={page} initialDraft={savedCopy}
      onDraftStateChange={onDraftStateChange}
      onDelete={vi.fn(async () => undefined)} onSave={vi.fn(async () => page)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Nenhuma versão foi substituída");
    expect(screen.getByText("Versão carregada: Dor lombar")).toBeInTheDocument();
    expect(screen.getByText("Cópia local anterior: Cópia anterior que diverge")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Baixar texto acessível/ })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: /Baixar dados estruturados/ })).toHaveLength(2);
    expect(screen.queryByLabelText("Título")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {
      name: "Descartar cópia local anterior e usar versão carregada",
    }));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(onDraftStateChange).not.toHaveBeenCalled();
    expect(screen.getByText("Cópia local anterior: Cópia anterior que diverge")).toBeInTheDocument();
  });

  test("discards an old copy only after explicit acceptance, without server writes", () => {
    const oldCopy = {
      pageId: page.id,
      title: "Anterior",
      content: page.content,
      revision: 9, recoveryCopyRevision: null, dirty: false, saving: false, saveStatus: "saved" as const,
    };
    const onDraftStateChange = vi.fn();
    const onSave = vi.fn(async () => page);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<PageEditor {...movementProps} page={page} initialDraft={oldCopy}
      onDraftStateChange={onDraftStateChange}
      onDelete={vi.fn(async () => undefined)} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", {
      name: "Descartar cópia local anterior e usar versão carregada",
    }));
    expect(onDraftStateChange).toHaveBeenLastCalledWith(expect.objectContaining({
      pageId: page.id, title: page.title, revision: 10,
      recoveryCopyRevision: null,
      dirty: false, saving: false, saveStatus: "idle",
    }));
    expect(screen.getByLabelText("Título")).toHaveValue(page.title);
    expect(onSave).not.toHaveBeenCalled();
  });

  test("does not mark an in-flight save complete when its draft snapshot disappears", () => {
    const pendingDraft = {
      pageId: page.id,
      title: "Rascunho aguardando confirmação",
      content: page.content,
      revision: 3,
      recoveryCopyRevision: null,
      dirty: true,
      saving: true,
      saveStatus: "saving" as const,
    };
    const props = {
      ...movementProps,
      page,
      onDelete: vi.fn(async () => undefined),
      onSave: vi.fn(async () => page),
    };
    const { rerender } = render(<PageEditor {...props} initialDraft={pendingDraft} />);
    expect(screen.getByText("Salvamento sem confirmação. Seu rascunho continua nesta aba."))
      .toBeInTheDocument();
    rerender(<PageEditor {...props} initialDraft={null} />);
    expect(screen.queryByText("Página salva.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aguardando confirmação…" })).toBeDisabled();
    expect(screen.getByLabelText("Título")).toHaveValue(pendingDraft.title);
  });

  test("recognizes only an explicit confirmed response for the same draft revision", () => {
    const pendingDraft = {
      pageId: page.id, title: "Anotação preservada", content: page.content,
      revision: 4, recoveryCopyRevision: null, dirty: true, saving: true, saveStatus: "saving" as const,
    };
    const props = {
      ...movementProps,
      page,
      onDelete: vi.fn(async () => undefined),
      onSave: vi.fn(async () => page),
    };
    const { rerender } = render(<PageEditor {...props} initialDraft={pendingDraft} />);
    expect(screen.queryByText("Página salva.")).not.toBeInTheDocument();
    // A confirmed save is only shown as saved when the loaded page matches it;
    // a divergent confirmed snapshot is held for review instead (ae7df20).
    rerender(<PageEditor {...props} page={{ ...page, title: pendingDraft.title }} initialDraft={{
      ...pendingDraft, dirty: false, saving: false, saveStatus: "saved",
    }} />);
    expect(screen.getByText("Página salva.")).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue(pendingDraft.title);
  });

  test("keeps an unconfirmed draft when the prior server action fails", () => {
    const pendingDraft = {
      pageId: page.id, title: "Rascunho retido", content: page.content,
      revision: 5, recoveryCopyRevision: null, dirty: true, saving: true, saveStatus: "saving" as const,
    };
    const props = {
      ...movementProps,
      page,
      onDelete: vi.fn(async () => undefined),
      onSave: vi.fn(async () => page),
    };
    const { rerender } = render(<PageEditor {...props} initialDraft={pendingDraft} />);
    rerender(<PageEditor {...props} initialDraft={{
      ...pendingDraft, dirty: true, saving: false, saveStatus: "error",
    }} />);
    expect(screen.getByText("Não foi possível salvar a página.")).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue(pendingDraft.title);
    expect(screen.queryByText("Página salva.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar página" })).toBeEnabled();
  });

  test("publishes a draft revision and clears it only after confirmed persistence", async () => {
    const onDraftStateChange = vi.fn();
    const onSave = vi.fn(async (input: SaveInput) => ({ ...page, ...input }));
    render(<PageEditor {...movementProps} page={page}
      onDelete={vi.fn(async () => undefined)} onSave={onSave}
      onDraftStateChange={onDraftStateChange} />);
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Rascunho protegido" },
    });
    expect(onDraftStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageId: "p1", title: "Rascunho protegido", dirty: true }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await screen.findByText("Página salva.");
    expect(onDraftStateChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageId: "p1", dirty: false, saving: false }));
  });

  test("refuses a duplicate save while the first action is still pending", async () => {
    let resolveSave = (_page: Page) => {};
    const onSave = vi.fn(() => new Promise<Page>((resolve) => {
      resolveSave = resolve;
    }));
    render(<PageEditor {...movementProps} page={page}
      onDelete={vi.fn(async () => undefined)} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Salvando…" }));
    expect(onSave).toHaveBeenCalledTimes(1);
    await act(async () => resolveSave(page));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  afterEach(() => vi.restoreAllMocks());

  test("renders the selected page and saves title and content", async () => {
    const onSave = vi.fn((input: SaveInput) =>
      Promise.resolve({
        ...page,
        title: input.title,
        content: input.content,
        updatedAt: "2026-01-02",
      }),
    );

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Dor lombar - revisão" },
    });
    fireEvent.change(screen.getByLabelText("Bloco 1"), {
      target: { value: "Conteúdo revisado." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith({
      id: "p1",
      title: "Dor lombar - revisão",
      content: {
        type: "document",
        blocks: [{ type: "paragraph", content: "Conteúdo revisado." }],
      },
      expectedRevision: 0,
    });
    expect(await screen.findByText("Página salva.")).toBeTruthy();
  });

  test("persists an accessible description with a block on confirmed save", async () => {
    const onSave = vi.fn((input: SaveInput) =>
      Promise.resolve({ ...page, title: input.title, content: input.content }),
    );
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={onSave}
      />,
    );
    fireEvent.change(screen.getByLabelText("Tipo do bloco 1"), {
      target: { value: "image" },
    });
    fireEvent.change(screen.getByLabelText("Descrição alternativa"), {
      target: { value: "Ciclo da água representado em três etapas." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].content.blocks[0]).toEqual({
      type: "image",
      content: "Conteúdo inicial.",
      accessibility: {
        description: "Ciclo da água representado em três etapas.",
        decorative: false,
      },
    });
    expect(await screen.findByText("Página salva.")).toBeTruthy();
  });

  test("clears obsolete alt text when an image is marked decorative", async () => {
    const onSave = vi.fn((input: SaveInput) =>
      Promise.resolve({ ...page, title: input.title, content: input.content }),
    );
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={onSave}
      />,
    );
    fireEvent.change(screen.getByLabelText("Tipo do bloco 1"), {
      target: { value: "image" },
    });
    fireEvent.change(screen.getByLabelText("Descrição alternativa"), {
      target: { value: "Descrição anterior." },
    });
    fireEvent.click(screen.getByLabelText("Imagem decorativa (sem informação essencial)"));
    expect(screen.queryByLabelText("Descrição alternativa")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].content.blocks[0].accessibility).toEqual({
      description: "",
      decorative: true,
    });
  });

  test("invalidates confirmed save after changing the title or inserting a block", async () => {
    const onSave = vi.fn((input: SaveInput) =>
      Promise.resolve({ ...page, title: input.title, content: input.content }),
    );
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={onSave}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Atualizado após salvar" },
    });
    expect(screen.queryByText("Página salva.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));
    expect(screen.queryByText("Página salva.")).toBeNull();
  });

  test("does not retain decorative-image metadata when changing block type", async () => {
    const onSave = vi.fn((input: SaveInput) =>
      Promise.resolve({ ...page, title: input.title, content: input.content }),
    );
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={onSave}
      />,
    );
    fireEvent.change(screen.getByLabelText("Tipo do bloco 1"), {
      target: { value: "image" },
    });
    fireEvent.click(screen.getByLabelText("Imagem decorativa (sem informação essencial)"));
    fireEvent.change(screen.getByLabelText("Tipo do bloco 1"), {
      target: { value: "paragraph" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].content.blocks[0].accessibility).toBeUndefined();
  });

  test("renders the styled and accessible block container", () => {
    const { container } = render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={vi.fn()}
      />,
    );
    const styled = container.querySelector(".workspace-page-block");
    expect(styled).not.toBeNull();
    expect(styled?.querySelector("textarea")).toBeTruthy();
    expect(styled?.querySelector("details")).toBeTruthy();
  });

  test("applies an experiment starter only to an empty page, pending manual save", async () => {
    const emptyPage: Page = { ...page, id: "blank-new", content: { type: "document", blocks: [] } };
    const onSave = vi.fn(async (input: SaveInput) => ({ ...emptyPage, ...input }));
    render(<PageEditor {...movementProps} page={emptyPage}
      onDelete={vi.fn(async () => undefined)} onSave={onSave} />);
    const selector = screen.getByRole("combobox", { name: "Modelo inicial" });
    expect(screen.getAllByRole("option")).toHaveLength(4);
    fireEvent.change(selector, { target: { value: "experiment" } });
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Aplicar modelo" }));
    expect(screen.getByLabelText("Bloco 1")).toHaveProperty("value", "Objetivo do experimento:");
    expect(screen.getByLabelText("Bloco 6")).toHaveProperty("value", "Conclusão:");
    expect(screen.getByRole("button", { name: "Aplicar modelo" })).toBeDisabled();
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].content.blocks).toHaveLength(6);
  });

  test("does not replace existing study notes", () => {
    const onSave = vi.fn();
    render(<PageEditor {...movementProps} page={page}
      onDelete={vi.fn(async () => undefined)} onSave={onSave} />);
    expect(screen.getByRole("button", { name: "Aplicar modelo" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Modelo inicial" })).toBeDisabled();
    expect(screen.getByLabelText("Bloco 1")).toHaveProperty("value", "Conteúdo inicial.");
    expect(onSave).not.toHaveBeenCalled();
  });

  test("allows adding a paragraph block", () => {
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));

    expect(screen.getByLabelText("Bloco 2")).toBeTruthy();
  });

  test("announces pending save without claiming completion", async () => {
    const pendingSave = vi.fn(() => new Promise<Page>(() => undefined));
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={pendingSave}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(screen.getByText("Salvando página…").closest("[role=status]")).not.toBeNull();
    expect(screen.getByText("Salvando página…")).toBeInTheDocument();
    expect(screen.queryByText("Página salva.")).toBeNull();
    expect(pendingSave).toHaveBeenCalledOnce();
  });

  test("clears stale saved feedback when a confirmed page is edited again", async () => {
    const onSave = vi.fn((input: SaveInput) => Promise.resolve({
      ...page, title: input.title, content: input.content,
    }));
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={onSave}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Novo título" } });
    expect(screen.queryByText("Página salva.")).toBeNull();
    expect(screen.getByLabelText("Título")).toHaveValue("Novo título");
  });

  test("retains newer local text when an older save completes", async () => {
    let resolveSave!: (saved: Page) => void;
    const onSave = vi.fn(() => new Promise<Page>((resolve) => {
      resolveSave = resolve;
    }));
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={onSave}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(screen.getByText("Salvando página…")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Ideia nova ainda não salva" },
    });
    await act(async () => {
      resolveSave({ ...page, title: "Dor lombar" });
    });
    expect(screen.getByLabelText("Título")).toHaveValue("Ideia nova ainda não salva");
    expect(screen.queryByText("Página salva.")).toBeNull();
    expect(screen.getByRole("button", { name: "Salvar página" })).toBeEnabled();
  });

  test("shows a recovery message when saving is unconfirmed", async () => {
    const onSave = vi.fn(() =>
      Promise.reject(new Error("save failed")),
    );

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={onSave}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));

    expect(
      await screen.findByText("Salvamento sem confirmação. Seu rascunho continua nesta aba."),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Aguardando confirmação/ })).toBeDisabled();
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  test("opens a confirmation before deleting the selected page", () => {
    const onDelete = vi.fn(() => Promise.resolve());

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={onDelete}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Excluir página" }),
    );

    expect(
      screen.getByRole("alertdialog", {
        name: "Confirmar exclusão da página",
      }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        'Excluir a página "Dor lombar"? Essa ação não pode ser desfeita.',
      ),
    ).toBeTruthy();
    expect(onDelete).not.toHaveBeenCalled();
  });

  test("focuses the safe action in the alert dialog and restores focus on Escape", () => {
    const onDelete = vi.fn(async () => undefined);
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={onDelete}
        onSave={vi.fn()}
      />,
    );
    const launch = screen.getByRole("button", { name: "Excluir página" });
    launch.focus();
    fireEvent.click(launch);
    const confirmation = screen.getByRole("alertdialog", {
      name: "Confirmar exclusão da página",
    });
    expect(confirmation).toHaveAccessibleDescription(
      'Excluir a página "Dor lombar"? Essa ação não pode ser desfeita.',
    );
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    fireEvent.keyDown(confirmation, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Excluir página" })).toHaveFocus();
    expect(onDelete).not.toHaveBeenCalled();
  });

  test("closes the dialog on Escape even after focus moves outside", () => {
    const onDelete = vi.fn(async () => undefined);
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={onDelete}
        onSave={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir página" }));
    screen.getByLabelText("Título").focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Excluir página" })).toHaveFocus();
    expect(onDelete).not.toHaveBeenCalled();
  });

  test("keeps Tab focus inside the destructive confirmation", () => {
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Excluir página" }));
    const cancel = screen.getByRole("button", { name: "Cancelar" });
    const confirm = screen.getByRole("button", { name: "Confirmar exclusão" });
    expect(cancel).toHaveFocus();
    expect(screen.getByRole("alertdialog")).toHaveAttribute("aria-modal", "true");

    confirm.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(cancel).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(confirm).toHaveFocus();
    fireEvent.click(cancel);
  });

  test("confirms and deletes the selected page", async () => {
    const onDelete = vi.fn(() => Promise.resolve());

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={onDelete}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Excluir página" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar exclusão" }),
    );

    await waitFor(() => expect(onDelete).toHaveBeenCalledWith("p1"));
  });

  test("cancels deletion when confirmation is declined", async () => {
    const onDelete = vi.fn(() => Promise.resolve());

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={onDelete}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Excluir página" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    await waitFor(() =>
      expect(
        screen.queryByRole("alertdialog", {
          name: "Confirmar exclusão da página",
        }),
      ).toBeNull(),
    );
    expect(onDelete).not.toHaveBeenCalled();
  });

  test("moves the selected page upward", async () => {
    const onMove = vi.fn(() => Promise.resolve());

    render(
      <PageEditor
        canMoveUp
        canMoveDown={false}
        onMove={onMove}
        page={{ ...page, position: 1 }}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Mover página para cima" }),
    );

    await waitFor(() => expect(onMove).toHaveBeenCalledWith("up"));
  });

  test("shows a recovery message when moving a page fails", async () => {
    const onMove = vi.fn(() =>
      Promise.reject(new Error("move failed")),
    );

    render(
      <PageEditor
        canMoveUp
        canMoveDown
        onMove={onMove}
        page={{ ...page, position: 1 }}
        onDelete={vi.fn(() => Promise.resolve())}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Mover página para cima" }),
    );

    expect(
      await screen.findByText(
        "Não foi possível mover a página para cima.",
      ),
    ).toBeTruthy();
  });

  test("shows a recovery message when deletion fails", async () => {
    const onDelete = vi.fn(() =>
      Promise.reject(new Error("delete failed")),
    );

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={onDelete}
        onSave={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Excluir página" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar exclusão" }),
    );

    expect(
      await screen.findByText("Não foi possível excluir a página."),
    ).toBeTruthy();
  });

  test("blocks practice and mission navigation while changes are unsaved, then restores it after save", async () => {
    const onSave = vi.fn(async (input: SaveInput): Promise<Page> => ({
      ...page,
      title: input.title,
      content: input.content,
    }));

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={onSave}
      />,
    );

    expect(screen.getByRole("link", { name: "Praticar este conteúdo" })).toHaveAttribute(
      "href",
      "/pratica?pagina=p1",
    );
    expect(screen.getByRole("link", { name: "Planejar uma tarefa de estudo" })).toHaveAttribute(
      "href",
      "/cronograma",
    );
    expect(screen.getByRole("link", { name: "Ver minhas missões" })).toHaveAttribute("href", "/missoes");
    expect(screen.getByText(/não de abrir a página/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Revisão prática" },
    });
    expect(screen.queryByRole("link", { name: "Praticar este conteúdo" })).toBeNull();
    expect(screen.getByText(/Salve as alterações desta página/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Praticar este conteúdo" })).toBeTruthy();
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ title: "Revisão prática" }));

    fireEvent.change(screen.getByLabelText("Bloco 1"), {
      target: { value: "Segunda edição ainda não salva" },
    });

    expect(screen.queryByText("Página salva.")).toBeNull();
    expect(screen.queryByRole("link", { name: "Ver minhas missões" })).toBeNull();
    expect(screen.getByText(/Salve as alterações desta página/)).toBeTruthy();
  });

  test("keeps the learning exits unavailable when a save is unconfirmed", async () => {
    const onSave = vi.fn(async () => {
      throw new Error("isolated failure");
    });
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={onSave}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));
    expect(screen.queryByRole("link", { name: "Praticar este conteúdo" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Salvamento sem confirmação. Seu rascunho continua nesta aba.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Aguardando confirmação/ })).toBeDisabled();
    expect(screen.queryByRole("link", { name: "Praticar este conteúdo" })).toBeNull();
    expect(screen.getByText(/Salve as alterações desta página/)).toBeTruthy();
  });

  test("encodes persisted page ids used by the practice destination", () => {
    render(
      <PageEditor
        {...movementProps}
        page={{ ...page, id: "id/?#%" }}
        onDelete={vi.fn(async () => undefined)}
        onSave={vi.fn(async () => page)}
      />,
    );
    expect(screen.getByRole("link", { name: "Praticar este conteúdo" })).toHaveAttribute(
      "href",
      "/pratica?pagina=id%2F%3F%23%25",
    );
  });

  test("opens guided reading only from saved text and returns to the editor", async () => {
    const onSave = vi.fn(async (input: SaveInput): Promise<Page> => ({
      ...page,
      title: input.title,
      content: input.content,
    }));
    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={onSave}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Iniciar leitura guiada" }));
    expect(screen.getByRole("heading", { name: "Modo de leitura guiada" })).toBeInTheDocument();
    expect(screen.getByText("Conteúdo inicial.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Salvar página" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao editor" }));

    fireEvent.change(screen.getByLabelText("Bloco 1"), {
      target: { value: "Texto novo agora salvo." },
    });
    expect(screen.getByRole("button", { name: "Iniciar leitura guiada" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Iniciar leitura guiada" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Iniciar leitura guiada" }));
    expect(screen.getByText("Texto novo agora salvo.")).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  test("disables guided reading for an empty or whitespace-only page", () => {
    render(
      <PageEditor
        {...movementProps}
        page={{ ...page, content: { type: "document", blocks: [
          { type: "paragraph", content: "   " },
        ] } }}
        onDelete={vi.fn(async () => undefined)}
        onSave={vi.fn(async () => page)}
      />,
    );
    expect(screen.getByRole("button", { name: "Iniciar leitura guiada" })).toBeDisabled();
    expect(screen.getByText(/Adicione conteúdo a esta página e salve/)).toBeInTheDocument();
  });

});

describe("saved block checklist integration", () => {
  test("only opens for saved text and returns without persisting markings", async () => {
    const onSave = vi.fn(async (input: SaveInput): Promise<Page> => ({ ...page, content: input.content, title: input.title }));
    render(<PageEditor {...movementProps} page={page} onDelete={vi.fn(async () => undefined)} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Organizar estudo por trechos" }));
    expect(screen.getByRole("heading", { name: "Lista de estudo por trechos" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Trecho 1" }));
    expect(screen.getByText("1 de 1 trechos marcados nesta tela.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao editor" }));
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Organizar estudo por trechos" }));
    expect(screen.getByText("0 de 1 trechos marcados nesta tela.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao editor" }));
    fireEvent.change(screen.getByLabelText("Bloco 1"), { target: { value: "Texto não salvo." } });
    expect(screen.getByRole("button", { name: "Organizar estudo por trechos" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Organizar estudo por trechos" })).toBeEnabled();
  });
});

describe("temporary glossary integration", () => {
  test("requires saved nonempty content and discards entries upon return", async () => {
    const onSave = vi.fn(async (input: SaveInput): Promise<Page> => ({ ...page, title: input.title, content: input.content }));
    render(<PageEditor {...movementProps} page={page} onDelete={vi.fn(async () => undefined)} onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Criar glossário temporário" }));
    expect(screen.getByRole("heading", { name: "Glossário pessoal temporário" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Termo"), { target: { value: "Átomo" } });
    fireEvent.change(screen.getByLabelText("Definição com suas palavras"), { target: { value: "Unidade química" } });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar conceito" }));
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao editor" }));
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Criar glossário temporário" }));
    expect(screen.getByText("0 conceito(s) nesta tela.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltar ao editor" }));
    fireEvent.change(screen.getByLabelText("Bloco 1"), { target: { value: "Não salvo" } });
    expect(screen.getByRole("button", { name: "Criar glossário temporário" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Criar glossário temporário" })).toBeEnabled();
  });
});


describe("progress actions while the editor has unsaved content", () => {
  test("prevents completion before saving and restores the action after a successful save", async () => {
    const onSetProgress = vi.fn(async () => undefined);
    const onSave = vi.fn(async (input: SaveInput): Promise<Page> => ({
      ...page,
      title: input.title,
      content: input.content,
    }));

    render(
      <PageEditor
        {...movementProps}
        page={page}
        onDelete={vi.fn(async () => undefined)}
        onSave={onSave}
        onSetProgress={onSetProgress}
      />,
    );

    expect(screen.getByRole("button", { name: "Concluir página" })).toBeEnabled();

    fireEvent.change(screen.getByLabelText("Bloco 1"), {
      target: { value: "Alteração ainda não salva" },
    });

    expect(screen.getByRole("button", { name: "Concluir página" })).toBeDisabled();
    expect(screen.getByText("Salve a página antes de atualizar o progresso de estudo.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Concluir página" }));
    expect(onSetProgress).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Concluir página" })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Concluir página" }));
    await waitFor(() => expect(onSetProgress).toHaveBeenCalledExactlyOnceWith("completed"));
  });

  test("keeps progress unavailable after an unconfirmed save, including for an already completed page", async () => {
    const onSetProgress = vi.fn(async () => undefined);
    render(
      <PageEditor
        {...movementProps}
        page={page}
        progressStatus="completed"
        onDelete={vi.fn(async () => undefined)}
        onSave={vi.fn(async () => { throw new Error("synthetic save failure"); })}
        onSetProgress={onSetProgress}
      />,
    );

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Rascunho não salvo" },
    });
    expect(screen.getByRole("button", { name: "Marcar como em andamento" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Salvamento sem confirmação. Seu rascunho continua nesta aba.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Aguardando confirmação/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Marcar como em andamento" })).toBeDisabled();
    expect(onSetProgress).not.toHaveBeenCalled();
  });
});
