import { verifySubjectBoundOAuthState } from "./oauth-transaction-state";

/**
 * The slice of the Next.js cookie store an OAuth callback transaction uses.
 * Kept structural so the module stays free of framework imports and is
 * directly testable with an in-memory jar.
 */
export interface OAuthCallbackCookieStore {
  get(name: string): { value: string } | undefined;
  delete(name: string): void;
}

/** The provider reported a failure through the `error` query parameter. */
export type OAuthCallbackProviderError = {
  status: "provider-error";
  error: string;
};

/** The transaction is incomplete, mismatched, or not bound to the subject. */
export type OAuthCallbackInvalid = { status: "invalid" };

/** A validated PKCE transaction: the code may be exchanged. */
export type OAuthCallbackPkceAuthorized = {
  status: "authorized";
  code: string;
  codeVerifier: string;
};

/** A validated transaction of a provider without PKCE. */
export type OAuthCallbackAuthorized = {
  status: "authorized";
  code: string;
};

/** What a callback route needs to recognise a transaction. */
export interface OAuthCallbackTransactionOptions {
  /** `sub` claim of the signed-in user the state must be bound to. */
  subjectId: string;
  /** Cookie holding the single-use state issued at the provider hand-off. */
  stateCookieName: string;
  /** Reads the server secret that signs the state; may throw when unset. */
  getClientSecret: () => string;
}

/** Options of a provider that also stores a PKCE verifier cookie. */
export interface OAuthCallbackPkceTransactionOptions
  extends OAuthCallbackTransactionOptions {
  pkceCookieName: string;
}

type InternalAuthorized = {
  status: "authorized";
  code: string;
  codeVerifier: string | undefined;
};

type InternalTransaction =
  | OAuthCallbackProviderError
  | OAuthCallbackInvalid
  | InternalAuthorized;

/** True for values that carry content: non-null strings of length ≥ 1. */
function isNonEmptyString(value: string | null | undefined): value is string {
  return typeof value === "string" && value.length > 0;
}

/**
 * True when every required transaction part arrived with content, the state
 * echoes the cookie issued at the hand-off, and its HMAC binds it to the
 * signed-in subject.
 */
function isCompleteTransaction(
  requiredParts: readonly (string | null | undefined)[],
  state: string | null,
  storedState: string | undefined,
  boundToSubject: boolean,
): boolean {
  return (
    requiredParts.every(isNonEmptyString) &&
    state === storedState &&
    boundToSubject
  );
}

/**
 * Verifies the HMAC binding of `state` to the subject. A malformed state or a
 * missing server secret only ever yields `false`, never an exception.
 */
function isStateBoundToSubject(
  state: string | null,
  subjectId: string,
  getClientSecret: () => string,
): boolean {
  if (!state) return false;

  try {
    return verifySubjectBoundOAuthState(state, subjectId, getClientSecret());
  } catch {
    return false;
  }
}

/**
 * Reads and clears the single-use transaction cookies, reporting the stored
 * state, the cookie values every authorized transaction must carry, and the
 * PKCE verifier when the provider uses one.
 */
function takeTransactionCookies(
  cookieStore: OAuthCallbackCookieStore,
  stateCookieName: string,
  pkceCookieName: string | undefined,
): {
  storedState: string | undefined;
  requiredCookieParts: (string | undefined)[];
  codeVerifier: string | undefined;
} {
  const storedState = cookieStore.get(stateCookieName)?.value;
  cookieStore.delete(stateCookieName);

  if (!pkceCookieName) {
    return { storedState, requiredCookieParts: [storedState], codeVerifier: undefined };
  }

  const codeVerifier = cookieStore.get(pkceCookieName)?.value;
  cookieStore.delete(pkceCookieName);

  return {
    storedState,
    requiredCookieParts: [storedState, codeVerifier],
    codeVerifier,
  };
}

/**
 * Reads the callback query and the transaction cookies, clears the cookies on
 * every outcome (they are single-use), and classifies the transaction.
 */
function readTransaction(
  request: Request,
  cookieStore: OAuthCallbackCookieStore,
  options: OAuthCallbackTransactionOptions & { pkceCookieName?: string },
): InternalTransaction {
  const searchParams = new URL(request.url).searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const stored = takeTransactionCookies(
    cookieStore,
    options.stateCookieName,
    options.pkceCookieName,
  );

  if (error) return { status: "provider-error", error };

  const transactionComplete = isCompleteTransaction(
    [code, state, ...stored.requiredCookieParts],
    state,
    stored.storedState,
    isStateBoundToSubject(state, options.subjectId, options.getClientSecret),
  );

  if (!transactionComplete) return { status: "invalid" };

  // `isCompleteTransaction` proved each required part, `code` included, is a
  // non-empty string.
  return { status: "authorized", code: code as string, codeVerifier: stored.codeVerifier };
}

/**
 * Classifies a PKCE OAuth callback transaction for the signed-in user: the
 * state must match the transaction cookie and be bound to the subject, and the
 * PKCE verifier must be present. The transaction cookies are cleared whatever
 * the outcome.
 */
export function resolvePkceOAuthCallbackTransaction(
  request: Request,
  cookieStore: OAuthCallbackCookieStore,
  options: OAuthCallbackPkceTransactionOptions,
):
  | OAuthCallbackProviderError
  | OAuthCallbackInvalid
  | OAuthCallbackPkceAuthorized {
  const transaction = readTransaction(request, cookieStore, options);

  if (transaction.status !== "authorized") return transaction;

  // `readTransaction` required the verifier because `pkceCookieName` is set,
  // so an authorized transaction always carries it as a non-empty string.
  return {
    status: "authorized",
    code: transaction.code,
    codeVerifier: transaction.codeVerifier as string,
  };
}

/**
 * Classifies an OAuth callback transaction of a provider without PKCE. The
 * state must match the transaction cookie and be bound to the subject; the
 * transaction cookie is cleared whatever the outcome.
 */
export function resolveOAuthCallbackTransaction(
  request: Request,
  cookieStore: OAuthCallbackCookieStore,
  options: OAuthCallbackTransactionOptions,
):
  | OAuthCallbackProviderError
  | OAuthCallbackInvalid
  | OAuthCallbackAuthorized {
  const transaction = readTransaction(request, cookieStore, options);

  if (transaction.status !== "authorized") return transaction;

  return { status: "authorized", code: transaction.code };
}
