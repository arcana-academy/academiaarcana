// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Chapter, Grimoire, Notebook, Page } from "@/domains/learning";
import { WorkspaceShell } from "./WorkspaceShell";

const now = "2026-10-13T00:00:00.000Z";
const grimoire: Grimoire = {
  id: "g-synthetic",
  ownerId: "learner-synthetic",
  title: "Grimório inicial",
  createdAt: now,
  updatedAt: now,
};
const notebook: Notebook = {
  id: "n-synthetic",
  grimoireId: grimoire.id,
  title: "Caderno inicial",
  position: 0,
  createdAt: now,
  updatedAt: now,
};
const chapter: Chapter = {
  id: "c-synthetic",
  notebookId: notebook.id,
  title: "Capítulo inicial",
  position: 0,
  createdAt: now,
  updatedAt: now,
};
const page: Page = {
  id: "p-synthetic",
  chapterId: chapter.id,
  title: "Página inicial",
  content: { type: "document", blocks: [] },
  position: 0,
  createdAt: now,
  updatedAt: now,
};

function nextStep() {
  return document.querySelector("[data-journey-step]")?.getAttribute("data-journey-step");
}

beforeEach(() => {
  window.history.replaceState({}, "", "/workspace?view=tree#current");
});

describe("Workspace journey with synthetic persisted-action fixtures", () => {
  it("creates and renames the full hierarchy, edits/saves a page and opens real study modules", async () => {
    const onCreateGrimoire = vi.fn(async () => grimoire);
    const onCreateNotebook = vi.fn(async () => notebook);
    const onCreateChapter = vi.fn(async () => chapter);
    const onCreatePage = vi.fn(async () => page);
    const onRenameGrimoire = vi.fn(async (input: { id: string; title: string }) => ({
      ...grimoire,
      title: input.title,
    }));
    const onRenameNotebook = vi.fn(async (input: { id: string; title: string }) => ({
      ...notebook,
      title: input.title,
    }));
    const onRenameChapter = vi.fn(async (input: { id: string; title: string }) => ({
      ...chapter,
      title: input.title,
    }));
    const onSavePage = vi.fn(async (input: {
      id: string;
      title: string;
      content: Page["content"];
    }) => ({
      ...page,
      title: input.title,
      content: input.content,
    }));

    render(
      <WorkspaceShell
        subjectId="learner-synthetic"
        sessionId="journey-session-synthetic"
        tree={{ grimoires: [] }}
        initialState={{
          grimoireId: null,
          notebookId: null,
          chapterId: null,
          pageId: null,
        }}
        onCreateGrimoire={onCreateGrimoire}
        onCreateNotebook={onCreateNotebook}
        onCreateChapter={onCreateChapter}
        onCreatePage={onCreatePage}
        onRenameGrimoire={onRenameGrimoire}
        onRenameNotebook={onRenameNotebook}
        onRenameChapter={onRenameChapter}
        onMovePage={vi.fn(() => Promise.resolve({ movedPage: page, swappedPage: null }))}
        onDeletePage={vi.fn(() => Promise.resolve())}
        onSavePage={onSavePage}
      />,
    );

    expect(nextStep()).toBe("Grimório");
    fireEvent.change(screen.getByLabelText("Novo grimório"), {
      target: { value: "Grimório inicial" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar grimório" }));
    await waitFor(() => expect(nextStep()).toBe("Caderno"));
    expect(onCreateGrimoire).toHaveBeenCalledWith({ title: "Grimório inicial" });

    const grimoireForm = screen.getByRole("form", { name: "Renomear grimório" });
    fireEvent.change(within(grimoireForm).getByRole("textbox", { name: "Título" }), {
      target: { value: "Alquimia arcana" },
    });
    fireEvent.click(within(grimoireForm).getByRole("button", { name: "Salvar título" }));
    await waitFor(() => expect(onRenameGrimoire).toHaveBeenCalledWith({
      id: grimoire.id,
      title: "Alquimia arcana",
    }));

    fireEvent.change(screen.getByLabelText("Novo caderno"), {
      target: { value: "Caderno inicial" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar caderno" }));
    await waitFor(() => expect(nextStep()).toBe("Capítulo"));
    expect(onCreateNotebook).toHaveBeenCalledWith({
      grimoireId: grimoire.id,
      title: "Caderno inicial",
    });

    const notebookForm = screen.getByRole("form", { name: "Renomear caderno" });
    fireEvent.change(within(notebookForm).getByRole("textbox", { name: "Título" }), {
      target: { value: "Anotações de alquimia" },
    });
    fireEvent.click(within(notebookForm).getByRole("button", { name: "Salvar título" }));
    await waitFor(() => expect(onRenameNotebook).toHaveBeenCalledWith({
      id: notebook.id,
      title: "Anotações de alquimia",
    }));

    fireEvent.change(screen.getByLabelText("Novo capítulo"), {
      target: { value: "Capítulo inicial" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar capítulo" }));
    await waitFor(() => expect(nextStep()).toBe("Página"));
    expect(onCreateChapter).toHaveBeenCalledWith({
      notebookId: notebook.id,
      title: "Capítulo inicial",
    });

    const chapterForm = screen.getByRole("form", { name: "Renomear capítulo" });
    fireEvent.change(within(chapterForm).getByRole("textbox", { name: "Título" }), {
      target: { value: "Primeiro experimento" },
    });
    fireEvent.click(within(chapterForm).getByRole("button", { name: "Salvar título" }));
    await waitFor(() => expect(onRenameChapter).toHaveBeenCalledWith({
      id: chapter.id,
      title: "Primeiro experimento",
    }));

    fireEvent.change(screen.getByLabelText("Nova página"), {
      target: { value: "Página inicial" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar página" }));
    expect(await screen.findByLabelText("Editor da página")).toBeTruthy();
    expect(onCreatePage).toHaveBeenCalledWith({
      chapterId: chapter.id,
      title: "Página inicial",
    });
    await waitFor(() => expect(window.location.search).toContain("page=p-synthetic"));

    fireEvent.change(screen.getByLabelText("Título"), {
      target: { value: "Propriedades da matéria" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar bloco" }));
    fireEvent.change(screen.getByLabelText("Bloco 1"), {
      target: { value: "Anotações do primeiro estudo." },
    });
    expect(screen.queryByRole("link", { name: "Praticar este conteúdo" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeTruthy();
    expect(onSavePage).toHaveBeenCalledWith({
      id: "p-synthetic",
      title: "Propriedades da matéria",
      content: {
        type: "document",
        blocks: [{ type: "paragraph", content: "Anotações do primeiro estudo." }],
      },
      expectedRevision: 0,
    });

    expect(screen.getByRole("link", { name: "Praticar este conteúdo" })).toHaveAttribute(
      "href",
      "/pratica?pagina=p-synthetic",
    );
    expect(screen.getByRole("link", { name: "Planejar uma tarefa de estudo" })).toHaveAttribute(
      "href",
      "/cronograma",
    );
    expect(screen.getByRole("link", { name: "Ver minhas missões" })).toHaveAttribute(
      "href",
      "/missoes",
    );
    expect(screen.getByText(/abrir esta página não gera XP/)).toBeTruthy();
  });

  it("goes from a new grimoire straight to writing a page with one shortcut", async () => {
    const quickNotebook: Notebook = { ...notebook, id: "n-geral", title: "Geral" };
    const quickChapter: Chapter = { ...chapter, id: "c-geral", notebookId: "n-geral", title: "Geral" };
    const quickPage: Page = {
      ...page,
      id: "p-quick",
      chapterId: "c-geral",
      title: "Resumo da aula 1",
      content: { type: "document", blocks: [{ type: "paragraph", content: "" }] },
    };
    const onCreateQuickPage = vi.fn(() =>
      Promise.resolve({
        notebook: quickNotebook,
        notebookCreated: true,
        chapter: quickChapter,
        chapterCreated: true,
        page: quickPage,
      }),
    );
    const onSavePage = vi.fn((input: { id: string; title: string; content: Page["content"] }) =>
      Promise.resolve({
        ...quickPage,
        title: input.title,
        content: input.content,
        revision: 1,
      }),
    );

    render(
      <WorkspaceShell
        subjectId="learner-synthetic"
        sessionId="journey-session-quick"
        tree={{ grimoires: [{ ...grimoire, notebooks: [] }] }}
        initialState={{ grimoireId: grimoire.id, notebookId: null, chapterId: null, pageId: null }}
        onCreateGrimoire={vi.fn()}
        onCreateNotebook={vi.fn()}
        onCreateChapter={vi.fn()}
        onCreatePage={vi.fn()}
        onCreateQuickPage={onCreateQuickPage}
        onRenameGrimoire={vi.fn()}
        onRenameNotebook={vi.fn()}
        onRenameChapter={vi.fn()}
        onMovePage={vi.fn(() => Promise.resolve({ movedPage: quickPage, swappedPage: null }))}
        onDeletePage={vi.fn(() => Promise.resolve())}
        onSavePage={onSavePage}
      />,
    );

    fireEvent.change(screen.getByLabelText("Ou crie uma página direto"), {
      target: { value: "Resumo da aula 1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar página direto" }));

    await waitFor(() =>
      expect(onCreateQuickPage).toHaveBeenCalledWith({
        grimoireId: grimoire.id,
        notebookId: null,
        title: "Resumo da aula 1",
      }),
    );
    // The new page opens with a text box ready for writing.
    const text = await screen.findByLabelText("Bloco 1");
    fireEvent.change(text, { target: { value: "Ideias principais da aula." } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText("Página salva.")).toBeTruthy();
    expect(onSavePage).toHaveBeenCalledWith(expect.objectContaining({
      id: "p-quick",
      content: { type: "document", blocks: [{ type: "paragraph", content: "Ideias principais da aula." }] },
    }));
  });
});
