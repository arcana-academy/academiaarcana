"use server";

import { createClient } from "@/lib/supabase/server";

type SignOutScope = "local" | "global";

export type SignOutResult =
  | { status: "confirmed"; subjectId: string; sessionId: string; scope: SignOutScope }
  | { status: "rejected"; sameSessionConfirmed: boolean }
  | { status: "identity_mismatch" | "not_authenticated" };

/** Subject/session supplied by the client are correlation values, never authority. */
export async function signOut(
  expectedSubjectId: string,
  expectedSessionId: string,
  scope: SignOutScope = "local",
): Promise<SignOutResult> {
  // A malformed request must not silently invoke a global logout.
  if (scope !== "local" && scope !== "global") {
    return { status: "rejected", sameSessionConfirmed: false };
  }
  const supabase = await createClient();
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) return { status: "rejected", sameSessionConfirmed: false };
  if (!userData.user) return { status: "not_authenticated" };
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError || !claimsData?.claims) return { status: "rejected", sameSessionConfirmed: false };
  const liveSubject = userData.user.id;
  const liveSession = claimsData.claims.session_id;
  if (typeof liveSession !== "string" || liveSubject !== expectedSubjectId ||
      liveSession !== expectedSessionId || claimsData.claims.sub !== liveSubject) {
    return { status: "identity_mismatch" };
  }
  try {
    const { error } = await supabase.auth.signOut({ scope });
    if (!error) return { status: "confirmed", subjectId: liveSubject, sessionId: liveSession, scope };
    // A rejected request is not proof that the current session remains valid.
    const { data: after, error: afterError } = await supabase.auth.getUser();
    const { data: postClaims, error: postError } = await supabase.auth.getClaims();
    const sameSessionConfirmed = !afterError && !postError && after.user?.id === liveSubject &&
      postClaims?.claims?.sub === liveSubject && postClaims?.claims?.session_id === liveSession;
    return { status: "rejected", sameSessionConfirmed };
  } catch {
    // Transport failure can happen after revocation: never retry automatically.
    throw new Error("LOGOUT_RESULT_UNKNOWN");
  }
}
