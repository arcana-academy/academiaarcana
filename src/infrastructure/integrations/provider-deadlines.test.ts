import { describe, expect, it, vi } from "vitest";
import { getAsanaProjects } from "./asana";
import { getTrelloBoards } from "./trello";

describe("external provider deadlines", () => {
  it.each([
    ["Asana", () => getAsanaProjects("synthetic-token")],
    ["Trello", () => getTrelloBoards("synthetic-token")],
  ])("aborts a stalled %s request", async (_provider, invoke) => {
    const controller = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation((_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("aborted")), { once: true });
      }),
    );
    try {
      const operation = invoke();
      expect(timeout).toHaveBeenCalledWith(30_000);
      expect(fetchSpy.mock.calls[0]?.[1]?.signal).toBe(controller.signal);
      controller.abort();
      await expect(operation).rejects.toThrow();
    } finally {
      vi.restoreAllMocks();
    }
  });
});
