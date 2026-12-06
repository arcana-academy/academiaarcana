"use client";

import { useEffect } from "react";

/**
 * When the current page sits low in the sidebar (for example "Configurações"
 * inside the "Conta" section), scroll the sidebar so its link is visible.
 * It runs again on every navigation (the sidebar stays mounted across pages),
 * never moves keyboard focus and only scrolls when the link is out of view.
 */
export function SidebarActiveLinkIntoView({ currentPath }: { currentPath: string }) {
  useEffect(() => {
    const active = document.querySelector<HTMLElement>(".aa-sidebar .aa-sidebar-link-active");
    // Older engines (and jsdom) may lack scrollIntoView; then nothing happens.
    if (typeof active?.scrollIntoView === "function") {
      active.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [currentPath]);

  return null;
}
