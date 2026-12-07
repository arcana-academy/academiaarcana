import { afterEach, expect, it, vi } from "vitest";
import { getPublicIntegrationStatusSnapshot } from "./status";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("builds a public catalog without checking configured providers or exposing accounts", () => {
  vi.stubEnv("OPENAI_API_KEY", "synthetic-key-not-for-use");
  vi.stubEnv("DROPBOX_RUNTIME_TOKEN", "synthetic-token-not-for-use");
  vi.stubEnv("AIRTABLE_BASE_ID", "synthetic-base-private");
  const fetchMock = vi.fn(() => { throw new Error("provider calls forbidden"); });
  vi.stubGlobal("fetch", fetchMock);
  const snapshot = getPublicIntegrationStatusSnapshot();
  expect(fetchMock).not.toHaveBeenCalled();
  expect(snapshot.connectedCount).toBe(0);
  expect(snapshot.errorCount).toBe(0);
  expect(snapshot.runtimeIntegrations).toEqual([]);
  expect(snapshot.entries.every((entry) => entry.verification === null)).toBe(true);
  expect(JSON.stringify(snapshot)).not.toContain("synthetic-");
  expect(snapshot.entries.find((entry) => entry.name === "Tarot")?.status).toBe("catalogued");
  expect(snapshot.cataloguedCount + snapshot.implementedCount).toBe(snapshot.catalogSize);
});
