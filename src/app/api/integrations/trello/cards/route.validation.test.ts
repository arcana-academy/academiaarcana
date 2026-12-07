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
  it("rejects invalid patch types", async () => {
    const response = await PATCH(new Request("https://example.invalid/", { method: "PATCH", body: JSON.stringify({ cardId: 1 }) }));
    expect(response.status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("rejects a patch with no changes before calling Trello", async () => {
    const response = await PATCH(new Request("https://example.invalid/", {
      method: "PATCH", body: JSON.stringify({ cardId: "card-1" }),
    }));
    expect(response.status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it.each([{ due: null }, { closed: false }])("accepts explicit clearing or false values", async (changes) => {
    mocks.update.mockResolvedValue({ output: { id: "card-1" } });
    const response = await PATCH(new Request("https://example.invalid/", {
      method: "PATCH", body: JSON.stringify({ cardId: "card-1", ...changes }),
    }));
    expect(response.status).toBe(200);
  });

});
