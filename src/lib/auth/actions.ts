"use server";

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
  if (userError) return { status: "rejected", sameSessionConfirmed: false, attemptId };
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
