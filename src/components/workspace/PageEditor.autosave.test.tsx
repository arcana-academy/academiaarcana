// @vitest-environment jsdom

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Page, PageContent, PageSaveConflict } from "@/domains/learning";
import { PageEditor } from "./PageEditor";

type SaveInput = { id: string; title: string; content: PageContent; expectedRevision: number };

const page: Page = {
  id: "p-autosave",
  chapterId: "c1",
  title: "Resumo sintético",
  content: { type: "document", blocks: [{ type: "paragraph", content: "" }] },
  position: 0,
  createdAt: "2026-12-07",
  updatedAt: "2026-12-07",
  revision: 1,
};

const noop = {
  canMoveUp: false,
  canMoveDown: false,
  onMove: vi.fn(() => Promise.resolve()),
  onDelete: vi.fn(() => Promise.resolve()),
};

/** Synthetic save that accepts every write and bumps the revision. */
function acceptingSave() {
  return vi.fn((input: SaveInput) =>
    Promise.resolve<Page>({
      ...page,
      title: input.title,
      content: input.content,
      revision: input.expectedRevision + 1,
    }),
  );
}

function typeInFirstBlock(text: string) {
  fireEvent.change(screen.getByPlaceholderText(/Escreva aqui seu resumo/), { target: { value: text } });
}

async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe("PageEditor autosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  test("saves by itself after the learner pauses, through the same revision check", async () => {
    const onSave = acceptingSave();
    render(<PageEditor page={page} {...noop} onSave={onSave} autosaveDelayMs={1000} />);

    typeInFirstBlock("Fotossíntese transforma luz em energia.");
    await advance(900);
    expect(onSave).not.toHaveBeenCalled();

    // Typing again restarts the pause.
    typeInFirstBlock("Fotossíntese transforma luz em energia química.");
    await advance(900);
    expect(onSave).not.toHaveBeenCalled();

    await advance(200);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0]).toMatchObject({
      id: page.id,
      expectedRevision: 1,
      content: { blocks: [{ type: "paragraph", content: "Fotossíntese transforma luz em energia química." }] },
    });
    expect(screen.getByText("Página salva.")).toBeInTheDocument();

    // Nothing new to save: no second call.
    await advance(5000);
    expect(onSave).toHaveBeenCalledTimes(1);

    // A later edit saves again, expecting the revision returned by the first save.
    typeInFirstBlock("Texto revisado.");
    await advance(1000);
    expect(onSave).toHaveBeenCalledTimes(2);
    expect(onSave.mock.calls[1][0].expectedRevision).toBe(2);
  });

  test("never retries a conflict on its own and keeps the draft", async () => {
    const conflict: PageSaveConflict = { status: "conflict", pageId: page.id, currentRevision: 5 };
    const onSave = vi.fn(() => Promise.resolve(conflict));
    render(<PageEditor page={page} {...noop} onSave={onSave} autosaveDelayMs={1000} />);

    typeInFirstBlock("Rascunho que não pode sumir.");
    await advance(1000);
    expect(onSave).toHaveBeenCalledTimes(1);

    await advance(10000);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByPlaceholderText(/Escreva aqui seu resumo/)).toHaveValue("Rascunho que não pode sumir.");
  });

  test("never retries an unanswered save automatically, even after another edit", async () => {
    const onSave = vi.fn(() => Promise.reject(new Error("offline")));
    render(<PageEditor page={page} {...noop} onSave={onSave} autosaveDelayMs={1000} />);

    typeInFirstBlock("Primeira tentativa.");
    await advance(1000);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Salvamento sem confirmação/)).toBeInTheDocument();

    await advance(10000);
    expect(onSave).toHaveBeenCalledTimes(1);

    typeInFirstBlock("Segunda tentativa.");
    await advance(1000);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /Aguardando confirmação/ })).toBeDisabled();
  });

  test("skips an empty title", async () => {
    const onSave = acceptingSave();
    render(<PageEditor page={page} {...noop} onSave={onSave} autosaveDelayMs={1000} />);

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "  " } });
    typeInFirstBlock("Texto sem título.");
    await advance(5000);
    expect(onSave).not.toHaveBeenCalled();
  });

  test("can be turned off on this device and the manual button still saves", async () => {
    const onSave = acceptingSave();
    render(<PageEditor page={page} {...noop} onSave={onSave} autosaveDelayMs={1000} />);

    const toggle = screen.getByRole("checkbox", { name: "Salvar automaticamente" });
    expect(toggle).toBeChecked();
    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(window.localStorage.getItem("aa:workspace:page-autosave")).toBe("off");

    typeInFirstBlock("Só salvo quando eu mandar.");
    await advance(5000);
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    await advance(0);
    expect(onSave).toHaveBeenCalledTimes(1);

    fireEvent.click(toggle);
    expect(window.localStorage.getItem("aa:workspace:page-autosave")).toBeNull();
  });
});
