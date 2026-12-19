// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Page } from "@/domains/learning";
import { PageEditor } from "./PageEditor";

const page: Page = {
  id: "page-a", chapterId: "chapter-a", title: "Meu estudo",
  content: { type: "document", blocks: [{ type: "paragraph", content: "Antes" }] },
  position: 0, createdAt: "2026-12-18", updatedAt: "2026-12-18", revision: 3,
};

describe("PageEditor save response correlation", () => {
  it("keeps edits and avoids false success on an unrelated fulfilled response", async () => {
    const onSave = vi.fn(async () => ({
      ...page, id: "page-b", title: "Texto alheio", revision: 4,
    }));
    const onDraftStateChange = vi.fn();
    render(<PageEditor page={page} canMoveUp={false} canMoveDown={false}
      onMove={vi.fn(async () => undefined)} onDelete={vi.fn(async () => undefined)}
      onSave={onSave} onDraftStateChange={onDraftStateChange} />);

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Minha revisão" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));

    expect(await screen.findByText(/Salvamento sem confirmação/)).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Minha revisão");
    expect(screen.queryByText("Página salva.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Aguardando confirmação/ })).toBeDisabled();
    await waitFor(() => expect(onDraftStateChange).toHaveBeenCalledWith(
      expect.objectContaining({ saveStatus: "unconfirmed", dirty: true, title: "Minha revisão" }),
    ));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("does not attribute a foreign CAS conflict to the current page", async () => {
    const onSave = vi.fn(async () => ({
      status: "conflict" as const, pageId: "page-b", currentRevision: 9,
    }));
    const onDraftStateChange = vi.fn();
    render(<PageEditor page={page} canMoveUp={false} canMoveDown={false}
      onMove={vi.fn(async () => undefined)} onDelete={vi.fn(async () => undefined)}
      onSave={onSave} onDraftStateChange={onDraftStateChange} />);

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Revisão preservada" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));

    expect(await screen.findByText(/Salvamento sem confirmação/)).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveValue("Revisão preservada");
    expect(screen.queryByText(/Nada foi substituído/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Aguardando confirmação/ })).toBeDisabled();
    await waitFor(() => expect(onDraftStateChange).toHaveBeenCalledWith(
      expect.objectContaining({ saveStatus: "unconfirmed", dirty: true, title: "Revisão preservada" }),
    ));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("keeps an uncertain save paused even after another edit", async () => {
    const onSave = vi.fn(async () => ({
      ...page, id: "page-b", title: "Outra página", revision: 4,
    }));
    render(<PageEditor page={page} canMoveUp={false} canMoveDown={false}
      onMove={vi.fn(async () => undefined)} onDelete={vi.fn(async () => undefined)}
      onSave={onSave} autosaveDelayMs={20} />);

    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Primeira revisão" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar página" }));
    expect(await screen.findByText(/Salvamento sem confirmação/)).toBeInTheDocument();

    vi.useFakeTimers();
    try {
      fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Nova revisão não confirmada" } });
      await act(async () => { await vi.advanceTimersByTimeAsync(200); });
      expect(onSave).toHaveBeenCalledTimes(1);
      expect(screen.getByLabelText("Título")).toHaveValue("Nova revisão não confirmada");
      expect(screen.getByRole("button", { name: /Aguardando confirmação/ })).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });
});
