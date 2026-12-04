import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * AA-007 — browser QA for the protected logout (Contrato P0 V02, Q-cases noted per test).
 * Runs only against the loopback Supabase used by the local synthetic E2E runner;
 * every identity and record is synthetic and created here.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const localOnly = (() => {
  if (process.env.AA_LOCAL_SUPABASE_E2E !== "1" || !supabaseUrl || !publishableKey) return false;
  const { hostname } = new URL(supabaseUrl);
  return ["127.0.0.1", "localhost", "[::1]"].includes(hostname);
})();

type Account = { email: string; loginPhrase: string; id: string; client: SupabaseClient };

async function createAccount(): Promise<Account> {
  const client = createClient(supabaseUrl!, publishableKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const email = "aa007-" + randomUUID() + "@example.test";
  // Random per-run credential for a synthetic local account; never stored in the repository.
}
