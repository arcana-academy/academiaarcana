﻿// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { WorkspaceTree } from "./WorkspaceTree";

const tree: ComponentProps<typeof WorkspaceTree>["data"] = {
  grimoires: [
    {
      id: "g1",
      ownerId: "u1",
      title: "Anatomia",
      createdAt: "2026-01-01",
      updatedAt: "2026-01-01",
      notebooks: [
        {
          id: "n1",
          grimoireId: "g1",
          title: "Sistema Musculoesquelético",
          position: 0,
          createdAt: "2026-01-01",
          updatedAt: "2026-01-01",
          chapters: [
            {
              id: "c1",
              notebookId: "n1",
              title: "Coluna",
              position: 0,
              createdAt: "2026-01-01",
              updatedAt: "2026-01-01",
              pages: [
                {
                  id: "p1",
                  chapterId: "c1",
                  title: "Dor lombar",
                  content: { type: "document", blocks: [] },
                  position: 0,
                  createdAt: "2026-01-01",
                  updatedAt: "2026-01-01",
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

describe("WorkspaceTree", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("renders the canonical hierarchy and exposes the selected page", () => {
    render(
      <WorkspaceTree
        data={tree}
        state={{
          grimoireId: "g1",
          notebookId: "n1",
          chapterId: "c1",
          pageId: "p1",
        }}
        onOpenGrimoire={vi.fn()}
        onOpenNotebook={vi.fn()}
        onOpenChapter={vi.fn()}
        onOpenPage={vi.fn()}
      />,
    );

    expect(screen.getByText("Anatomia")).toBeTruthy();
    expect(screen.getByText("Sistema Musculoesquelético")).toBeTruthy();
    expect(screen.getByText("Coluna")).toBeTruthy();

    const page = screen.getByRole("button", { name: "Dor lombar" });
    expect(page).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Anatomia" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(
      screen.getByRole("button", { name: "Sistema Musculoesquelético" }),
    ).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Coluna" })).not.toHaveAttribute(
      "aria-current",
    );
    expect(document.querySelectorAll("[aria-current]")).toHaveLength(1);
  });

  test("collapses the study tree on mobile and exposes it through a native disclosure", async () => {
    const media = {
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal("matchMedia", vi.fn(() => media));

    const { container } = render(
      <WorkspaceTree
        data={tree}
        state={{
          grimoireId: null,
          notebookId: null,
          chapterId: null,
          pageId: null,
        }}
        onOpenGrimoire={vi.fn()}
        onOpenNotebook={vi.fn()}
        onOpenChapter={vi.fn()}
        onOpenPage={vi.fn()}
      />,
    );

    const disclosure = container.querySelector("details");
    await waitFor(() => expect(disclosure).not.toHaveAttribute("open"));

    fireEvent.click(screen.getByText("Biblioteca de estudos"));

    expect(disclosure).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "Dor lombar" })).toBeInTheDocument();
  });

  test("supports keyboard-accessible page selection", () => {
    render(
      <WorkspaceTree
        data={tree}
        state={{
          grimoireId: "g1",
          notebookId: "n1",
          chapterId: "c1",
          pageId: null,
        }}
        onOpenGrimoire={vi.fn()}
        onOpenNotebook={vi.fn()}
        onOpenChapter={vi.fn()}
        onOpenPage={vi.fn()}
      />,
    );

    const page = screen.getByRole("button", { name: "Dor lombar" });
    expect(page).toHaveAttribute("tabindex", "0");
  });

  test("shows an accessible empty state when there are no grimoires", () => {
    render(
      <WorkspaceTree
        data={{ grimoires: [] }}
        state={{
          grimoireId: null,
          notebookId: null,
          chapterId: null,
          pageId: null,
        }}
        onOpenGrimoire={vi.fn()}
        onOpenNotebook={vi.fn()}
        onOpenChapter={vi.fn()}
        onOpenPage={vi.fn()}
      />,
    );

    // The call to create the first grimório lives in the Workspace empty card
    // only: the empty tree just states the fact, with no invitation to create.
    const empty = screen.getByRole("status");
    expect(empty.textContent).toBe(
      "Nenhum grimório aindaSeus grimórios aparecerão aqui assim que forem criados.",
    );
    expect(empty.textContent).not.toMatch(/\bcri(e|ar)\b/i);
  });

  test("collapses and expands a hierarchy group", () => {
    render(
      <WorkspaceTree
        data={tree}
        state={{
          grimoireId: "g1",
          notebookId: "n1",
          chapterId: "c1",
          pageId: "p1",
        }}
        onOpenGrimoire={vi.fn()}
        onOpenNotebook={vi.fn()}
        onOpenChapter={vi.fn()}
        onOpenPage={vi.fn()}
      />,
    );

    const toggle = screen.getByRole("button", {
      name: "Recolher Anatomia",
    });

    expect(screen.getByRole("button", { name: "Dor lombar" })).toBeTruthy();

    fireEvent.click(toggle);

    expect(
      screen.queryByRole("button", { name: "Dor lombar" }),
    ).toBeNull();

    expect(
      screen.getByRole("button", { name: "Expandir Anatomia" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Expandir Anatomia" }),
    );

    expect(screen.getByRole("button", { name: "Dor lombar" })).toBeTruthy();
  });
});
