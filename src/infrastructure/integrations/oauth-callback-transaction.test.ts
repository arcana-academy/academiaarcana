import { describe, expect, it } from "vitest";

import {
  resolveOAuthCallbackTransaction,
  resolvePkceOAuthCallbackTransaction,
  type OAuthCallbackCookieStore,
} from "./oauth-callback-transaction";
import { createSubjectBoundOAuthState } from "./oauth-transaction-state";

const SUBJECT = "user-a";
const SECRET = "server-secret";
const STATE_COOKIE = "aa_test_oauth_state";
const PKCE_COOKIE = "aa_test_oauth_pkce";

/** In-memory stand-in for the Next.js cookie store. */
function createCookieJar(initial: Record<string, string> = {}) {
  const jar = new Map(Object.entries(initial));

  const store: OAuthCallbackCookieStore = {
    get(name) {
      const value = jar.get(name);
      return value === undefined ? undefined : { value };
    },
    delete(name) {
      jar.delete(name);
    },
  };

  return { jar, store };
}

function callbackRequest(query: string): Request {
  return new Request(
    `https://localhost:10000/api/integrations/test/callback?${query}`,
  );
}

function issuedState(): string {
  return createSubjectBoundOAuthState(SUBJECT, SECRET);
}

const options = {
  subjectId: SUBJECT,
  stateCookieName: STATE_COOKIE,
  pkceCookieName: PKCE_COOKIE,
  getClientSecret: () => SECRET,
};

describe("OAuth callback transaction", () => {
  it("authorizes a complete PKCE transaction bound to the subject", () => {
    const state = issuedState();
    const { jar, store } = createCookieJar({
      [STATE_COOKIE]: state,
      [PKCE_COOKIE]: "pkce-verifier",
    });

    const transaction = resolvePkceOAuthCallbackTransaction(
      callbackRequest(`code=auth-code&state=${encodeURIComponent(state)}`),
      store,
      options,
    );

    expect(transaction).toEqual({
      status: "authorized",
      code: "auth-code",
      codeVerifier: "pkce-verifier",
    });
    // The transaction cookies are single-use and cleared on success too.
    expect(jar.size).toBe(0);
  });

  it("reports a provider error and still discards the transaction", () => {
    const { jar, store } = createCookieJar({ [STATE_COOKIE]: issuedState() });

    const transaction = resolvePkceOAuthCallbackTransaction(
      callbackRequest("error=access_denied"),
      store,
      options,
    );

    expect(transaction).toEqual({
      status: "provider-error",
      error: "access_denied",
    });
    expect(jar.size).toBe(0);
  });

  it("rejects an incomplete or mismatched transaction", () => {
    const state = issuedState();

    const cases: ReadonlyArray<
      [label: string, query: string, cookies: Record<string, string>]
    > = [
      ["missing code", `state=${encodeURIComponent(state)}`, { [STATE_COOKIE]: state }],
      ["missing state", "code=auth-code", { [STATE_COOKIE]: state }],
      ["missing stored state", `code=auth-code&state=${encodeURIComponent(state)}`, {}],
      [
        "state does not match the cookie",
        `code=auth-code&state=${encodeURIComponent(issuedState())}`,
        { [STATE_COOKIE]: state },
      ],
      [
        "missing PKCE verifier",
        `code=auth-code&state=${encodeURIComponent(state)}`,
        { [STATE_COOKIE]: state },
      ],
    ];

    for (const [label, query, cookies] of cases) {
      const { jar, store } = createCookieJar(cookies);

      const transaction = resolvePkceOAuthCallbackTransaction(
        callbackRequest(query),
        store,
        options,
      );

      expect(transaction, label).toEqual({ status: "invalid" });
      expect(jar.size, label).toBe(0);
    }
  });

  it("rejects a state bound to another subject or signed with another secret", () => {
    const foreignSubjectState = createSubjectBoundOAuthState("user-b", SECRET);
    const foreignSecretState = createSubjectBoundOAuthState(SUBJECT, "other");

    for (const state of [foreignSubjectState, foreignSecretState]) {
      const { store } = createCookieJar({
        [STATE_COOKIE]: state,
        [PKCE_COOKIE]: "pkce-verifier",
      });

      const transaction = resolvePkceOAuthCallbackTransaction(
        callbackRequest(`code=auth-code&state=${encodeURIComponent(state)}`),
        store,
        options,
      );

      expect(transaction).toEqual({ status: "invalid" });
    }
  });

  it("treats a throwing client secret as an unproven state", () => {
    const state = issuedState();
    const { store } = createCookieJar({
      [STATE_COOKIE]: state,
      [PKCE_COOKIE]: "pkce-verifier",
    });

    const transaction = resolvePkceOAuthCallbackTransaction(
      callbackRequest(`code=auth-code&state=${encodeURIComponent(state)}`),
      store,
      {
        ...options,
        getClientSecret: () => {
          throw new Error("client secret is not configured");
        },
      },
    );

    expect(transaction).toEqual({ status: "invalid" });
  });

  it("authorizes a provider without PKCE and ignores verifier cookies", () => {
    const state = issuedState();
    const { jar, store } = createCookieJar({
      [STATE_COOKIE]: state,
      [PKCE_COOKIE]: "leftover-verifier",
    });

    const transaction = resolveOAuthCallbackTransaction(
      callbackRequest(`code=auth-code&state=${encodeURIComponent(state)}`),
      store,
      { subjectId: SUBJECT, stateCookieName: STATE_COOKIE, getClientSecret: () => SECRET },
    );

    expect(transaction).toEqual({ status: "authorized", code: "auth-code" });
    // Without a PKCE cookie name the leftover cookie is not part of the
    // transaction and stays untouched.
    expect([...jar.keys()]).toEqual([PKCE_COOKIE]);
  });

  it("rejects a malformed state without throwing", () => {
    const { store } = createCookieJar({
      [STATE_COOKIE]: "tampered",
      [PKCE_COOKIE]: "pkce-verifier",
    });

    const transaction = resolvePkceOAuthCallbackTransaction(
      callbackRequest("code=auth-code&state=tampered"),
      store,
      options,
    );

    expect(transaction).toEqual({ status: "invalid" });
  });
});
