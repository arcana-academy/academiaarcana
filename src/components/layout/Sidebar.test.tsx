import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { navigationItems } from "@/config/navigation";
import { Sidebar } from "./Sidebar";

describe("Sidebar", () => {
  it("renders canonical decorative icons while preserving current-page semantics", () => {
    render(<Sidebar currentPath="/amigos" />);

    const currentLink = screen.getByRole("link", { name: "Amigos" });
    expect(currentLink).toHaveAttribute("aria-current", "page");
    expect(currentLink).toHaveAttribute("href", "/amigos");

    const icon = currentLink.querySelector(".aa-sidebar-icon svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveAttribute("width", "20");
    expect(icon).toHaveAttribute("height", "20");

    expect(screen.getByRole("link", { name: "Cronograma" })).toHaveAttribute(
      "href",
      "/cronograma",
    );
  });

  it("keeps all 16 destinations, with study areas visible and the rest in labelled sections", () => {
    const { container } = render(<Sidebar currentPath="/santuario" />);

    expect(container.querySelectorAll(".aa-sidebar-link")).toHaveLength(navigationItems.length);
    expect(navigationItems).toHaveLength(16);

    const groups = Array.from(container.querySelectorAll("details.aa-sidebar-group"));
    expect(groups.map((group) => group.querySelector("summary")?.textContent)).toEqual([
      "Progresso3 áreas",
      "Conta5 áreas",
    ]);
    // Neither folded section holds the current page, so both start closed.
    expect(groups.every((group) => !(group as HTMLDetailsElement).open)).toBe(true);

    // Each destination sits in its own section, not just the right number per section.
    const labelsIn = (section: Element | null | undefined) =>
      Array.from(section?.querySelectorAll(".aa-sidebar-link") ?? []).map((link) =>
        link.getAttribute("aria-label"),
      );
    expect(labelsIn(container.querySelector("nav > div"))).toEqual([
      "Santuário",
      "Academia",
      "Grimórios",
      "Workspace",
      "Cronograma",
      "Prática",
      "Missões",
      "Foco",
    ]);
    expect(labelsIn(groups[0])).toEqual(["Streak", "Estatísticas", "Conquistas"]);
    expect(labelsIn(groups[1])).toEqual(["Amigos", "Turmas", "Perfil", "Personalizar", "Configurações"]);
  });

  it("opens the section that holds the current page", () => {
    const { container } = render(<Sidebar currentPath="/configuracoes" />);
    const [progress, account] = Array.from(
      container.querySelectorAll<HTMLDetailsElement>("details.aa-sidebar-group"),
    );

    expect(progress.open).toBe(false);
    expect(account.open).toBe(true);
    expect(screen.getByRole("link", { name: "Configurações" })).toHaveAttribute("aria-current", "page");
  });
});
