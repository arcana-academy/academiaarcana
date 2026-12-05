import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getClaims: vi.fn(), createClient: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("./ProtectedSignOutForm", () => ({
  ProtectedSignOutForm: (props: { subjectId: string | null; sessionId: string | null }) => props,
}));
import { VerifiedSignOutBoundary } from "./VerifiedSignOutBoundary";

describe("VerifiedSignOutBoundary", () => {
  it("passes a server-verified subject and session to the client", async () => {
    mocks.createClient.mockResolvedValue({ auth: { getClaims: mocks.getClaims } });
    mocks.getClaims.mockResolvedValueOnce({
      error: null, data: { claims: { sub: "a", session_id: "session-a" } },
    });
    const element = await VerifiedSignOutBoundary();
    expect(element.props.subjectId).toBe("a");
    expect(element.props.sessionId).toBe("session-a");
  });

  it("passes no identity when the claims cannot be verified", async () => {
    mocks.createClient.mockResolvedValue({ auth: { getClaims: mocks.getClaims } });
    mocks.getClaims.mockResolvedValueOnce({ error: new Error("unavailable"), data: null });
    const element = await VerifiedSignOutBoundary();
    expect(element.props.subjectId).toBeNull();
    expect(element.props.sessionId).toBeNull();
  });
});
