import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn() }));
vi.mock("../_lib", () => ({
  getTrelloCredentialsContext: () => Promise.resolve({ credentials: { accessToken: "synthetic" }, status: "connected" }),
}));
vi.mock("@/infrastructure/integrations/trello", () => ({
  createTrelloCard: mocks.create, updateTrelloCard: mocks.update, searchTrello: vi.fn(),
}));
import { POST, PATCH } from "./route";

describe("Trello card request validation", () => {
  it.each([null, { listId: 1, name: "x" }, { listId: "x", name: [] }])("rejects invalid create payloads", async (body) => {
    const response = await POST(new Request("https://example.invalid/", { method: "POST", body: JSON.stringify(body) }));
    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it.each([{ cardId: 1 }, { cardId: "card-1" }])("rejects invalid or empty patch payloads", async (body) => {
    const response = await PATCH(new Request("https://example.invalid/", { method: "PATCH", body: JSON.stringify(body) }));
    expect(response.status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
