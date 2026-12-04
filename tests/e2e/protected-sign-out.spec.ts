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
  const loginPhrase = randomBytes(24).toString("base64url");
  const { data, error } = await client.auth.signUp({ email, password: loginPhrase });
  if (error || !data.user) throw new Error("Synthetic signup failed: " + error?.message);
  return { email, loginPhrase, id: data.user.id, client };
}

async function seedPage(account: Account, grimoireTitle: string) {
  const { data: grimoire, error: gError } = await account.client.from("grimoires")
    .insert({ owner_id: account.id, title: grimoireTitle }).select("id").single();
  if (gError) throw gError;
  const { data: notebook, error: nError } = await account.client.from("notebooks")
    .insert({ grimoire_id: grimoire.id, title: "Caderno sintético" }).select("id").single();
  if (nError) throw nError;
  const { data: chapter, error: cError } = await account.client.from("chapters")
    .insert({ notebook_id: notebook.id, title: "Capítulo sintético" }).select("id").single();
  if (cError) throw cError;
  const { data: page, error: pError } = await account.client.from("pages")
    .insert({ chapter_id: chapter.id, title: "Página sintética" }).select("id").single();
  if (pError) throw pError;
  return { grimoireId: grimoire.id, notebookId: notebook.id, chapterId: chapter.id, pageId: page.id };
}

async function signIn(page: Page, account: Account) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(account.email);
  await page.getByLabel("Senha").fill(account.loginPhrase);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/santuario(?:[/?#]|$)/);
}

async function newSignedInPage(browser: Browser, account: Account) {
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await context.newPage();
  await signIn(page, account);
  return { context, page };
}

function note(annotation: { type: string; description: string }) {
  test.info().annotations.push(annotation);
  console.log(`[AA-007] ${annotation.type}: ${annotation.description}`);
}

const signOutButton = (page: Page) => page.getByRole("button", { name: /^Sair$/ });
const globalButton = (page: Page) => page.getByRole("button", { name: "Sair de todos os dispositivos" });
const confirmLocal = (page: Page) => page.getByRole("button", { name: /Já conferi — sair desta sessão/ });

async function expectSignedOut(page: Page) {
  await page.goto("/santuario");
  await expect(page).toHaveURL(/\/login(?:[/?#]|$)/);
}

async function expectStillSignedIn(page: Page) {
  await page.goto("/santuario");
  await expect(page).toHaveURL(/\/santuario(?:[/?#]|$)/);
  await expect(signOutButton(page)).toBeEnabled();
}

