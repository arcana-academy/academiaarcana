import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthenticatedShell, MAIN_CONTENT_ID } from "./AuthenticatedShell";

vi.mock("./VerifiedSignOutBoundary", () => ({
  VerifiedSignOutBoundary: () => <button type="button">Sair</button>,
}));

describe("AuthenticatedShell", () => {
  it("renders the application identity, navigation and sign-out action", () => {
    const { container } = render(
      <AuthenticatedShell currentPath="/santuario">
        <main>
          <h1>Seu Santuário de aprendizagem</h1>
        </main>
      </AuthenticatedShell>,
    );

    expect(
      screen.getByRole("link", { name: "Academia Arcana — Santuário" }),
    ).toBeInTheDocument();
    const topbarContext = container.querySelector(".aa-topbar-context");
    expect(topbarContext).toHaveTextContent("Academia Arcana/Santuário");
    const institutionalSeals = container.querySelectorAll('img[src="/assets/brand/aa-institutional-seal.svg"]');
    expect(institutionalSeals).toHaveLength(2);
    expect(Array.from(institutionalSeals).every((image) => image.getAttribute("src") === "/assets/brand/aa-institutional-seal.svg")).toBe(true);
    const flontsPortrait = container.querySelector(".aa-sidebar-flonts img");
    expect(flontsPortrait).toBeInTheDocument();
    expect(flontsPortrait?.getAttribute("src")).toContain("flonts-mago-mini-96.webp");
    expect(flontsPortrait).toHaveAttribute("width", "48");
    expect(flontsPortrait).toHaveAttribute("height", "60");
    expect(screen.getByText("Flonts está com você")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Navegação principal" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Seu Santuário de aprendizagem",
      }),
    ).toBeInTheDocument();
  });

  it("keeps every compact sidebar destination accessible by name and icon", () => {
    const { container } = render(
      <AuthenticatedShell currentPath="/configuracoes">
        <main>Configurações da conta</main>
      </AuthenticatedShell>,
    );

    const sidebar = container.querySelector(".aa-sidebar");
    expect(sidebar?.querySelector(".aa-sidebar-nav")).toBeInTheDocument();
    const sidebarLinks = sidebar?.querySelectorAll(".aa-sidebar-link");
    expect(sidebarLinks).toHaveLength(15);
    expect(sidebar?.querySelectorAll(".aa-sidebar-icon svg")).toHaveLength(15);
    expect(sidebar?.querySelectorAll(".aa-sidebar-link-copy")).toHaveLength(15);

    const sidebarNavigation = within(sidebar as HTMLElement);
    const settingsLink = sidebarNavigation.getByRole("link", { name: "Configurações" });
    expect(settingsLink).toHaveAttribute("href", "/configuracoes");
    expect(settingsLink).toHaveAttribute("aria-label", "Configurações");
    expect(settingsLink).toHaveAttribute("title", "Configurações");
    expect(settingsLink).toHaveAttribute("aria-current", "page");
    expect(settingsLink.querySelector(".aa-sidebar-link-copy")).toHaveTextContent(
      "Preferências da conta",
    );
    expect(sidebarNavigation.getByRole("link", { name: "Santuário" })).not.toHaveAttribute("aria-current");
  });

  it("reflects the current area in the topbar context", () => {
    const { container } = render(
      <AuthenticatedShell currentPath="/amigos">
        <main>Conteúdo social</main>
      </AuthenticatedShell>,
    );

    const topbar = container.querySelector(".aa-topbar-context");
    expect(topbar).toHaveTextContent("Academia Arcana/Amigos");
    expect(topbar).not.toHaveTextContent("Jornada de aprendizagem");
  });

  it("offers a skip link to the main content before any navigation (WCAG 2.4.1)", () => {
    const { container } = render(
      <AuthenticatedShell currentPath="/santuario">
        <main>
          <h1>Seu Santuário de aprendizagem</h1>
        </main>
      </AuthenticatedShell>,
    );

    const skipLink = screen.getByRole("link", { name: "Pular para o conteúdo principal" });
    const firstLink = container.querySelector("a");
    expect(firstLink).toBe(skipLink);
    expect(skipLink).toHaveAttribute("href", `#${MAIN_CONTENT_ID}`);

    const target = container.querySelector(`#${MAIN_CONTENT_ID}`);
    expect(target).toHaveAttribute("tabindex", "-1");
    expect(target).toContainElement(
      screen.getByRole("heading", { name: "Seu Santuário de aprendizagem" }),
    );
    expect(target).not.toContainElement(
      screen.getByRole("navigation", { name: "Navegação principal" }),
    );
  });
});
