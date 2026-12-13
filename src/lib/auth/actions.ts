"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

type SignOutScope = "local" | "global";

/**
 * attemptId is a per-attempt correlation value chosen by the client. It is never a
 * credential, an authorization or a server-side idempotency key (no new storage, V02-R17).
 */
export type SignOutResult =
  | { status: "confirmed"; subjectId: string; sessionId: string; scope: SignOutScope; attemptId: string }
  | { status: "rejected"; sameSessionConfirmed: boolean; attemptId: string }
  | { status: "identity_mismatch" | "not_authenticated"; attemptId: string };

const MAX_ATTEMPT_ID_LENGTH = 128;
const isValidAttemptId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= MAX_ATTEMPT_ID_LENGTH;

const UNAUTHENTICATED_AUTH_ERROR_NAMES = new Set([
  "AuthSessionMissingError",
  "AuthInvalidJwtError",
]);

const UNAUTHENTICATED_AUTH_ERROR_CODES = new Set([
  "session_not_found",
  "session_expired",
  "bad_jwt",
  "invalid_jwt",
  "no_authorization",
  "user_not_found",
  "refresh_token_not_found",
]);

/**
 * True only when Supabase Auth definitively reports that no valid session
 * exists (missing cookie, expired/invalid JWT, or already-revoked session).
 * Transient outages, 5xx responses, and generic errors return `false` so they
 * remain classified as `rejected` (unconfirmed) rather than claiming no session.
 */
function isUnauthenticatedAuthError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as {
    name?: unknown;
    code?: unknown;
    status?: unknown;
    __isAuthError?: unknown;
  };
  if (
    typeof candidate.name === "string" &&
    UNAUTHENTICATED_AUTH_ERROR_NAMES.has(candidate.name)
  ) {
    return true;
  }
  if (
    typeof candidate.code === "string" &&
    UNAUTHENTICATED_AUTH_ERROR_CODES.has(candidate.code)
  ) {
    return true;
  }
  // A generic 401 may mean invalid project configuration, not a missing session.
  return false;
}

/** Subject/session supplied by the client are correlation values, never authority. */
export async function signOut(
  expectedSubjectId: string,
  expectedSessionId: string,
  attemptId: string,
  scope: SignOutScope = "local",
): Promise<SignOutResult> {
  // Malformed input never reaches Supabase and never silently becomes a global logout.
  if (!isValidAttemptId(attemptId)) {
    return { status: "rejected", sameSessionConfirmed: false, attemptId: "" };
  }
  if (scope !== "local" && scope !== "global") {
    return { status: "rejected", sameSessionConfirmed: false, attemptId };
  }
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    if (!userData?.user && isUnauthenticatedAuthError(userError)) {
      return { status: "not_authenticated", attemptId };
    }
    return { status: "rejected", sameSessionConfirmed: false, attemptId };
  }
  if (!userData.user) return { status: "not_authenticated", attemptId };
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claimsData?.claims) {
    return { status: "rejected", sameSessionConfirmed: false, attemptId };
  }
  const liveSubject = userData.user.id;
  const liveSession = claimsData.claims.session_id;
  if (typeof liveSession !== "string" || liveSubject !== expectedSubjectId ||
      liveSession !== expectedSessionId || claimsData.claims.sub !== liveSubject) {
    return { status: "identity_mismatch", attemptId };
  }
  try {
    const { error } = await supabase.auth.signOut({ scope });
    if (!error) {
      return { status: "confirmed", subjectId: liveSubject, sessionId: liveSession, scope, attemptId };
    }
    // A rejected request is not proof that the current session remains valid.
    const { data: after, error: afterError } = await supabase.auth.getUser();
    const { data: postClaims, error: postError } = await supabase.auth.getClaims();
    const sameSessionConfirmed = !afterError && !postError && after?.user?.id === liveSubject &&
      postClaims?.claims?.sub === liveSubject && postClaims?.claims?.session_id === liveSession;
    return { status: "rejected", sameSessionConfirmed, attemptId };
  } catch {
    // Transport failure can happen after revocation: never retry automatically.
    throw new Error("LOGOUT_RESULT_UNKNOWN");
  }
}

/** Supabase SSR auth cookies (including chunked `.0`, `.1` parts and the PKCE verifier). */
const SUPABASE_AUTH_COOKIE = /^sb-[A-Za-z0-9_-]+-auth-token(?:-code-verifier)?(?:\.\d+)?$/u;

export type LocalBrowserSessionResult = { status: "ended" | "cookies_removed" };

/**
 * Used when this tab cannot identify its session ("Entrar novamente"). It ends only the
 * session stored in THIS browser — never other devices — so a shared computer is not
 * left signed in. It takes no client input. If Supabase cannot confirm the revocation,
 * the browser's auth cookies are still removed so the person does not stay signed in
 * here; the refresh token may then remain valid on the server until it expires.
 */
export async function endLocalBrowserSession(): Promise<LocalBrowserSessionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (!error) return { status: "ended" };
  } catch {
    // Fall through: removing this browser's cookies is still possible and safe.
  }
  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (SUPABASE_AUTH_COOKIE.test(name)) cookieStore.delete(name);
  }
  return { status: "cookies_removed" };
}
