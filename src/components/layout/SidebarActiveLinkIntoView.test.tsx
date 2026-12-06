import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SidebarActiveLinkIntoView } from "./SidebarActiveLinkIntoView";

describe("SidebarActiveLinkIntoView", () => {
  it("scrolls only the current sidebar link into view, without moving focus", () => {
    const scrollIntoView = vi.fn();
    const { container } = render(
      <div className="aa-sidebar">
        <a className="aa-sidebar-link" href="/santuario">Santuário</a>
        <a className="aa-sidebar-link aa-sidebar-link-active" href="/configuracoes">Configurações</a>
        <SidebarActiveLinkIntoView />
      </div>,
    );
    const active = container.querySelector<HTMLElement>(".aa-sidebar-link-active");
    const other = container.querySelector<HTMLElement>(".aa-sidebar-link:not(.aa-sidebar-link-active)");
    if (!active || !other) throw new Error("Sidebar links were not rendered.");
    const otherScroll = vi.fn();
    active.scrollIntoView = scrollIntoView;
    other.scrollIntoView = otherScroll;

    // Effects ran on mount before the mocks were attached; run once more.
    render(<SidebarActiveLinkIntoView />, { container: document.createElement("div") });

    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest", inline: "nearest" });
    expect(otherScroll).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });
});
