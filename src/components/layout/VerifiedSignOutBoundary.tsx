import { createClient } from "@/lib/supabase/server";
import { ProtectedSignOutForm } from "./ProtectedSignOutForm";

/** Per-render correlation only; the action verifies the current user again on click. */
export async function VerifiedSignOutBoundary() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const subjectId = !error && typeof data?.claims?.sub === "string" ? data.claims.sub : null;
  const sessionId = !error && typeof data?.claims?.session_id === "string"
    ? data.claims.session_id : null;
  return <ProtectedSignOutForm subjectId={subjectId} sessionId={sessionId} />;
}
