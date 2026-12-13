import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  getUser: vi.fn(),
  getClaims: vi.fn(),
  createClient: vi.fn(),
  cookieGetAll: vi.fn(),
  cookieDelete: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({ getAll: mocks.cookieGetAll, delete: mocks.cookieDelete }),
}));
import { endLocalBrowserSession, signOut } from "./actions";

// Synthetic values only.
const subjectId = "owner1";
const sessionId = "session1";
const attemptId = "attempt-synthetic-1";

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
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "confirmed", subjectId, sessionId, scope: "local", attemptId,
    });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("ends all sessions only when global scope is explicitly requested", async () => {
    await expect(signOut(subjectId, sessionId, attemptId, "global")).resolves.toEqual({
      status: "confirmed", subjectId, sessionId, scope: "global", attemptId,
    });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "global" });
  });

  it("does not revoke a different identity or session, and echoes the attempt", async () => {
    await expect(signOut("another-user", sessionId, attemptId)).resolves.toEqual({
      status: "identity_mismatch", attemptId,
    });
    await expect(signOut(subjectId, "another-session", attemptId, "global")).resolves.toEqual({
      status: "identity_mismatch", attemptId,
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("rejects an invalid scope without calling Supabase", async () => {
    await expect(signOut(subjectId, sessionId, attemptId, "others" as "global")).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: false, attemptId,
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it.each([
    ["missing", undefined],
    ["empty", ""],
    ["too long", "x".repeat(129)],
    ["not a string", 42],
  ])("rejects a %s attemptId without calling Supabase", async (_label, value) => {
    await expect(signOut(subjectId, sessionId, value as unknown as string)).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: false, attemptId: "",
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("accepts an attemptId at the 128-character limit", async () => {
    const atLimit = "y".repeat(128);
    await expect(signOut(subjectId, sessionId, atLimit)).resolves.toMatchObject({
      status: "confirmed", attemptId: atLimit,
    });
  });

  it("reports provider rejection without claiming success", async () => {
    mocks.signOut.mockResolvedValueOnce({ error: new Error("provider rejected") });
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: true, attemptId,
    });
  });

  it("does not confirm the same session when the recheck fails after a provider rejection", async () => {
    mocks.signOut.mockResolvedValueOnce({ error: new Error("provider rejected") });
    mocks.getUser
      .mockResolvedValueOnce({ data: { user: { id: subjectId } }, error: null })
      .mockResolvedValueOnce({ data: { user: null }, error: new Error("unavailable") });
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: false, attemptId,
    });
  });

  it("treats a getUser or getClaims failure as unconfirmed, without revoking", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: new Error("unavailable") });
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: false, attemptId,
    });
    mocks.getClaims.mockResolvedValueOnce({ data: null, error: new Error("unavailable") });
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: false, attemptId,
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("treats a thrown transport response as uncertain", async () => {
    mocks.signOut.mockRejectedValueOnce(new Error("connection lost"));
    await expect(signOut(subjectId, sessionId, attemptId)).rejects.toThrow("LOGOUT_RESULT_UNKNOWN");
  });

  it("refuses logout if the authenticated session disappeared", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "not_authenticated", attemptId,
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it.each([
    [
      "AuthSessionMissingError",
      Object.assign(new Error("Auth session missing!"), {
        name: "AuthSessionMissingError",
        status: 400,
      }),
    ],
    [
      "revoked session_not_found (403)",
      Object.assign(new Error("Session from session_id claim in JWT does not exist"), {
        name: "AuthApiError",
        status: 403,
        code: "session_not_found",
      }),
    ],
    [
      "expired bad_jwt (401)",
      Object.assign(new Error("invalid JWT: token is expired"), {
        name: "AuthApiError",
        status: 401,
        code: "bad_jwt",
      }),
    ],
  ])("classifies %s from getUser as not_authenticated without revoking", async (_label, authError) => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: authError });
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "not_authenticated", attemptId,
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it.each([
    [
      "uncoded AuthApiError 401",
      Object.assign(new Error("Invalid API key"), {
        name: "AuthApiError",
        status: 401,
      }),
    ],
    [
      "marked auth error with unknown 401 code",
      Object.assign(new Error("Invalid API key"), {
        __isAuthError: true, status: 401, code: "invalid_api_key",
      }),
    ],
    [
      "AuthApiError 500",
      Object.assign(new Error("server error"), { name: "AuthApiError", status: 500 }),
    ],
    [
      "AuthApiError 403 without unauthenticated code",
      Object.assign(new Error("forbidden"), {
        name: "AuthApiError",
        status: 403,
        code: "user_banned",
      }),
    ],
    [
      "AuthRetryableFetchError",
      Object.assign(new Error("fetch failed"), { name: "AuthRetryableFetchError", status: 0 }),
    ],
  ])("keeps %s from getUser as rejected (unconfirmed)", async (_label, authError) => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: authError });
    await expect(signOut(subjectId, sessionId, attemptId)).resolves.toEqual({
      status: "rejected", sameSessionConfirmed: false, attemptId,
    });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});

describe("endLocalBrowserSession (unidentified session, this browser only)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createClient.mockResolvedValue({ auth: { signOut: mocks.signOut } });
    mocks.signOut.mockResolvedValue({ error: null });
    // Synthetic cookie names only.
    mocks.cookieGetAll.mockReturnValue([
      { name: "sb-synthetic-auth-token.0" }, { name: "sb-synthetic-auth-token.1" },
      { name: "sb-synthetic-auth-token-code-verifier" }, { name: "aa-preference" },
    ]);
  });

  it("ends only the session stored in this browser, never other devices", async () => {
    await expect(endLocalBrowserSession()).resolves.toEqual({ status: "ended" });
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(mocks.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(mocks.cookieDelete).not.toHaveBeenCalled();
  });

  it("removes only this browser's auth cookies when Supabase reports an error", async () => {
    mocks.signOut.mockResolvedValue({ error: { name: "AuthRetryableFetchError", status: 503 } });
    await expect(endLocalBrowserSession()).resolves.toEqual({ status: "cookies_removed" });
    expect(mocks.cookieDelete.mock.calls.map(call => call[0])).toEqual([
      "sb-synthetic-auth-token.0", "sb-synthetic-auth-token.1",
      "sb-synthetic-auth-token-code-verifier",
    ]);
    expect(mocks.signOut).not.toHaveBeenCalledWith({ scope: "global" });
  });

  it("removes this browser's auth cookies when the request throws", async () => {
    mocks.signOut.mockRejectedValue(new Error("network"));
    await expect(endLocalBrowserSession()).resolves.toEqual({ status: "cookies_removed" });
    expect(mocks.cookieDelete).toHaveBeenCalledTimes(3);
    expect(mocks.cookieDelete).not.toHaveBeenCalledWith("aa-preference");
  });
});
