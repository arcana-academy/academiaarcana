import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  getUser: vi.fn(),
  getClaims: vi.fn(),
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
import { signOut } from "./actions";

const subjectId = "owner1";
const sessionId = "session1";

describe("signOut result and scope contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createClient.mockResolvedValue({ auth: {
      signOut: mocks.signOut, getUser: mocks.getUser, getClaims: mocks.getClaims,
    } });
    mocks.getUser.mockResolvedValue({ data: { user: { id: subjectId } }, error: null });
    mocks.getClaims.mockResolvedValue({ data: { claims: { sub: subjectId, session_id: sessionId } }, error: null });
    mocks.signOut.mockResolvedValue({ error: null });
  });

  it("ends only the current session by default", async () => {
    await expect(signOut(subjectId, sessionId)).resolves.toEqual({
      status: "confirmed", subjectId, sessionId, scope: "local",
    });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("ends all sessions only when global scope is explicitly requested", async () => {
    await expect(signOut(subjectId, sessionId, "global")).resolves.toEqual({
      status: "confirmed", subjectId, sessionId, scope: "global",
    });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "global" });
  });

  it("does not revoke a different identity or session", async () => {
    await expect(signOut("another-user", sessionId)).resolves.toEqual({ status: "identity_mismatch" });
    await expect(signOut(subjectId, "another-session", "global")).resolves.toEqual({ status: "identity_mismatch" });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("rejects an invalid scope without calling Supabase", async () => {
    await expect(signOut(subjectId, sessionId, "others" as "global")).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: false,
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("reports provider rejection without claiming success", async () => {
    mocks.signOut.mockResolvedValueOnce({ error: new Error("provider rejected") });
    await expect(signOut(subjectId, sessionId)).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: true,
    });
  });

  it("treats a thrown transport response as uncertain", async () => {
    mocks.signOut.mockRejectedValueOnce(new Error("connection lost"));
    await expect(signOut(subjectId, sessionId)).rejects.toThrow("LOGOUT_RESULT_UNKNOWN");
  });

  it("refuses logout if the authenticated session disappeared", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    await expect(signOut(subjectId, sessionId)).resolves.toEqual({ status: "not_authenticated" });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
