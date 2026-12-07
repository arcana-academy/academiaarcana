import { beforeEach, describe, expect, it, vi } from "vitest";

const { getUser } = vi.hoisted(() => ({ getUser: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { getUser } })),
}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "synthetic-user" } }, error: null });
});


const { getIntegrationStatusSnapshot } = vi.hoisted(() => ({
  getIntegrationStatusSnapshot: vi.fn(),
}));

vi.mock("@/infrastructure/integrations/status", () => ({
  getIntegrationStatusSnapshot,
}));

import { GET } from "./route";

describe("integration status route", () => {
  it.each([
    { data: { user: null }, error: null },
    { data: { user: { id: "synthetic-user" } }, error: new Error("auth failed") },
  ])("denies unverified requests without provider calls", async (result) => {
    getUser.mockResolvedValueOnce(result);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    try {
      const response = await GET();
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "authentication_required" });
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      expect(fetchMock).not.toHaveBeenCalled();
      expect(getIntegrationStatusSnapshot).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("returns the integration catalog status without caching", async () => {
    getIntegrationStatusSnapshot.mockResolvedValue({
      generatedAt: "2026-09-27T00:00:00.000Z",
      catalogSize: 114,
      connectedCount: 1,
      cataloguedCount: 113,
      errorCount: 0,
      serverRuntimeIntegrations: [],
      runtimeIntegrations: [{
        providerId: "openai-agents", status: "connected",
        verification: { model: "synthetic-private-model", verifiedAt: "synthetic-private-time" },
      }],
      entries: [
        {
          name: "GitHub",
          source: "chatgpt-catalog",
          status: "connected",
          executionMode: "runtime",
          verification: {
            providerId: "github",
            repository: "arcana-academy/academiaarcana",
            verifiedAt: "2026-09-27T00:00:00.000Z",
          },
        },
      ],
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.connectedCount).toBe(1);
    expect(body.entries[0].status).toBe("connected");
    expect(body.entries[0].verification).toBeNull();
    expect(body.runtimeIntegrations[0].verification).toBeNull();
    expect(JSON.stringify(body)).not.toContain("synthetic-private");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("returns a recoverable non-sensitive outage instead of throwing if catalog generation fails", async () => {
    const canary = "SYNTHETIC_RUNTIME_CREDENTIAL_DETAILS_MUST_NOT_LEAK";
    getIntegrationStatusSnapshot.mockRejectedValueOnce(new Error(canary));

    const response = await GET();
    const payload = await response.json();

    expect(response.status).toBe(503);
    expect(payload).toEqual({ status: "unavailable" });
    expect(JSON.stringify(payload)).not.toContain(canary);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(getIntegrationStatusSnapshot).toHaveBeenCalledOnce();
  });
});
