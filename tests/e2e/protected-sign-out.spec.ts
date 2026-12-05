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
  if (!supabaseUrl || !publishableKey) throw new Error("Local Supabase environment is missing.");
  const client = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const email = `aa007-${randomUUID()}@example.test`;
  // Random per-run credential for a synthetic local account; never stored in the repository.
  const loginPhrase = randomBytes(24).toString("base64url");
  const { data, error } = await client.auth.signUp({ email, password: loginPhrase });
  if (error || !data.user) throw new Error(`Synthetic signup failed: ${error?.message}`);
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
  await expect(page).toHaveURL(/\/santuario(?:[/?#]|$)/u);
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

const signOutButton = (page: Page) => page.getByRole("button", { name: /^Sair$/u });
const globalButton = (page: Page) => page.getByRole("button", { name: "Sair de todos os dispositivos" });
const confirmLocal = (page: Page) => page.getByRole("button", { name: /Já conferi — sair desta sessão/u });

async function expectSignedOut(page: Page) {
  await page.goto("/santuario");
  await expect(page).toHaveURL(/\/login(?:[/?#]|$)/u);
}

async function expectStillSignedIn(page: Page) {
  await page.goto("/santuario");
  await expect(page).toHaveURL(/\/santuario(?:[/?#]|$)/u);
  await expect(signOutButton(page)).toBeEnabled();
}

test.describe("AA-007 protected logout (local synthetic QA)", () => {
  test.skip(!localOnly, "Requires the loopback-only Supabase of the synthetic E2E runner.");
  test.describe.configure({ mode: "default" });

  test("Q03/Q06/Q22/Q35: local logout needs explicit consent, ends only this session", async ({ browser }) => {
    const account = await createAccount();
    const a = await newSignedInPage(browser, account);
    const b = await newSignedInPage(browser, account);

    await signOutButton(a.page).click();
    const review = a.page.getByRole("group", { name: "Antes de sair" });
    await expect(review).toBeVisible();
    await expect(review).toBeFocused();
    await expect(a.page.getByRole("radio", { name: /Já conferi minhas outras abas/u })).not.toBeChecked();
    await expect(a.page.getByRole("checkbox", { name: /Compreendo que outras abas/u })).not.toBeChecked();
    await expect(confirmLocal(a.page)).toBeDisabled();

    await a.page.getByRole("radio", { name: /Já conferi minhas outras abas/u }).check();
    await expect(confirmLocal(a.page)).toBeDisabled();
    await a.page.getByRole("checkbox", { name: /Compreendo que outras abas/u }).check();
    await expect(confirmLocal(a.page)).toBeEnabled();
    await confirmLocal(a.page).click();
    await expect(a.page).toHaveURL(/\/login(?:[/?#]|$)/u);

    await expectSignedOut(a.page);
    await expectStillSignedIn(b.page);
    await a.context.close();
    await b.context.close();
  });

  test("Q04: cancelling the review never signs out", async ({ browser }) => {
    const account = await createAccount();
    const a = await newSignedInPage(browser, account);
    await signOutButton(a.page).click();
    await a.page.getByRole("button", { name: "Cancelar e continuar estudando" }).click();
    await expect(a.page.getByRole("group", { name: "Antes de sair" })).toHaveCount(0);
    await expect(signOutButton(a.page)).toBeFocused();
    await expectStillSignedIn(a.page);
    await a.context.close();
  });

  test("Q05: a declared pending tab or doubt blocks the everyday logout", async ({ browser }) => {
    const account = await createAccount();
    const a = await newSignedInPage(browser, account);
    await signOutButton(a.page).click();
    await a.page.getByRole("checkbox", { name: /Compreendo que outras abas/u }).check();
    await a.page.getByRole("radio", { name: /Há um estudo pendente/u }).check();
    await expect(confirmLocal(a.page)).toBeDisabled();
    await expect(a.page.getByText(/A saída cotidiana ficará bloqueada/u)).toBeVisible();
    await a.page.getByRole("radio", { name: /Não tenho certeza/u }).check();
    await expect(confirmLocal(a.page)).toBeDisabled();
    await expectStillSignedIn(a.page);
    await a.context.close();
  });

  test("Q27: a double click sends a single logout attempt", async ({ browser }) => {
    const account = await createAccount();
    const a = await newSignedInPage(browser, account);
    let actionPosts = 0;
    a.page.on("request", (request) => {
      if (request.method() === "POST" && request.headers()["next-action"]) actionPosts += 1;
    });
    await signOutButton(a.page).click();
    await a.page.getByRole("radio", { name: /Já conferi minhas outras abas/u }).check();
    await a.page.getByRole("checkbox", { name: /Compreendo que outras abas/u }).check();
    await confirmLocal(a.page).dblclick();
    await expect(a.page).toHaveURL(/\/login(?:[/?#]|$)/u);
    expect(actionPosts).toBe(1);
    await a.context.close();
  });

  test("Q29/Q31/Q21: global emergency logout needs its own consent and revokes other sessions", async ({ browser }) => {
    const account = await createAccount();
    const a = await newSignedInPage(browser, account);
    const b = await newSignedInPage(browser, account);

    await globalButton(a.page).click();
    await expect(a.page.getByRole("group", { name: "Saída de emergência" })).toBeVisible();
    const confirmGlobal = a.page.getByRole("button", { name: "Confirmar saída de todos os dispositivos" });
    await expect(confirmGlobal).toBeDisabled();
    await a.page.getByRole("checkbox", { name: /Confirmo que desejo encerrar todas/u }).check();
    await confirmGlobal.click();
    await expect(a.page).toHaveURL(/\/login(?:[/?#]|$)/u);

    await expectSignedOut(a.page);

    // Q21/Q31: the global scope revokes B's refresh session at the Auth server, but
    // B's previous access JWT is not invalidated instantly. Record what B's page
    // guard (getClaims) does instead of assuming either outcome.
    await b.page.goto("/santuario");
    const bStillRendersWithOldJwt = /\/santuario(?:[/?#]|$)/.test(b.page.url());
    note({
      type: "Q31-observed",
      description: bStillRendersWithOldJwt
        ? "B ainda renderiza /santuario com o JWT anterior (sem invalidação instantânea)"
        : "B foi redirecionado ao login logo após a revogação global",
    });

    // Q17/Q21: whatever the page guard shows, B can never get a confirmed logout or
    // any Auth operation on the revoked session: the server action checks getUser.
    if (bStillRendersWithOldJwt) {
      await signOutButton(b.page).click();
      await b.page.getByRole("radio", { name: /Já conferi minhas outras abas/u }).check();
      await b.page.getByRole("checkbox", { name: /Compreendo que outras abas/u }).check();
      const actionBodies: Promise<string>[] = [];
      b.page.on("response", (response) => {
        if (response.request().method() === "POST" && response.request().headers()["next-action"]) {
          actionBodies.push(response.text().catch(() => ""));
        }
      });
      await confirmLocal(b.page).click();
      // The revoked session is never confirmed as a logout; the guard then sends B to login.
      await expect(b.page).toHaveURL(/\/login(?:[/?#]|$)/u);
      const bodies = (await Promise.all(actionBodies)).join("\n");
      expect(bodies).toMatch(/"status":"(?:not_authenticated|rejected|identity_mismatch)"/u);
      expect(bodies).not.toContain('"status":"confirmed"');
      note({
        type: "Q21-observed",
        description: (bodies.match(/"status":"[a-z_]+"/u) ?? ["sem status"])[0],
      });
    }
    await a.context.close();
    await b.context.close();
  });

  test("Q18: after A signs out, B in the same browser never sees A's content", async ({ browser }) => {
    const accountA = await createAccount();
    const accountB = await createAccount();
    const privateTitleOfA = `Grimório privado A ${randomUUID()}`;
    await seedPage(accountA, privateTitleOfA);

    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await context.newPage();
    await signIn(page, accountA);
    await page.goto("/grimorios");
    await expect(page.getByText(privateTitleOfA).first()).toBeVisible();

    await signOutButton(page).click();
    await page.getByRole("radio", { name: /Já conferi minhas outras abas/u }).check();
    await page.getByRole("checkbox", { name: /Compreendo que outras abas/u }).check();
    await confirmLocal(page).click();
    await expect(page).toHaveURL(/\/login(?:[/?#]|$)/u);

    await signIn(page, accountB);
    await page.goto("/grimorios");
    await expect(page.getByRole("heading", { name: "Grimórios" })).toBeVisible();
    await expect(page.getByText(privateTitleOfA)).toHaveCount(0);
    await context.close();
  });

  test("Q09: an unsaved page draft blocks the everyday logout without sending it", async ({ browser }) => {
    const account = await createAccount();
    const seeded = await seedPage(account, "Grimório Q09");
    const a = await newSignedInPage(browser, account);
    let actionPosts = 0;
    a.page.on("request", (request) => {
      if (request.method() === "POST" && request.headers()["next-action"]) actionPosts += 1;
    });
    await a.page.goto(`/workspace?view=tree&grimoire=${seeded.grimoireId}&notebook=${seeded.notebookId}` +
      `&chapter=${seeded.chapterId}&page=${seeded.pageId}#current`);
    const title = a.page.getByLabel("Título");
    await expect(title).toHaveValue("Página sintética");
    await title.fill("Rascunho não salvo Q09");

    await signOutButton(a.page).click();
    await expect(a.page.getByText(/Não é possível continuar essa saída/u)).toBeVisible();
    await expect(a.page.getByRole("group", { name: "Antes de sair" })).toHaveCount(0);
    await expect(title).toHaveValue("Rascunho não salvo Q09");
    expect(actionPosts).toBe(0);
    await a.context.close();
  });

  test("Remount: a save confirmed after the editor remounts never loses the draft", async ({ browser }) => {
    const account = await createAccount();
    const seeded = await seedPage(account, "Grimório remontagem");
    const { error: siblingError } = await account.client.from("pages")
      .insert({ chapter_id: seeded.chapterId, title: "Página vizinha", position: 1 });
    if (siblingError) throw siblingError;
    const a = await newSignedInPage(browser, account);
    const workspaceUrl = `/workspace?view=tree&grimoire=${seeded.grimoireId}&notebook=${seeded.notebookId}` +
      `&chapter=${seeded.chapterId}&page=${seeded.pageId}#current`;
    await a.page.goto(workspaceUrl);
    const title = a.page.getByLabel("Título");
    await expect(title).toHaveValue("Página sintética");
    await title.fill("Salvo depois da remontagem");

    // Hold the save server action until the editor has remounted.
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => { release = resolve; });
    let heldOnce = false;
    await a.page.route("**/workspace**", async (route) => {
      const request = route.request();
      if (!heldOnce && request.method() === "POST" && request.headers()["next-action"]) {
        heldOnce = true;
        await held;
      }
      await route.continue();
    });
    await a.page.getByRole("button", { name: "Salvar página" }).click();
    await expect(a.page.getByRole("button", { name: "Salvando…" })).toBeDisabled();

    // Remount the editor through the guarded in-Workspace navigation: export a copy,
    // attest it, select a sibling page and come back while the save is still held.
    a.page.on("dialog", (dialog) => dialog.accept());
    const download = a.page.waitForEvent("download");
    await a.page.getByRole("button", { name: "Baixar texto acessível desta página (.txt)" }).click();
    await download;
    await a.page.getByRole("button", { name: "Confirmo que já baixei uma cópia TXT ou JSON desta revisão" }).click();
    await a.page.getByRole("button", { name: "Página vizinha" }).click();
    await expect(title).toHaveValue("Página vizinha");
    await a.page.getByRole("button", { name: "Página sintética" }).click();
    await expect(title).toHaveValue("Salvo depois da remontagem");
    release();

    const saved = a.page.getByText("Página salva.");
    const review = a.page.getByText(/Nenhuma versão foi substituída/u);
    await expect(saved.or(review).first()).toBeVisible({ timeout: 20_000 });
    const outcome = (await saved.count()) > 0 ? "saved" : "review";
    note({ type: "remount-outcome", description: outcome });

    const { data: row } = await account.client.from("pages").select("title").eq("id", seeded.pageId).single();
    expect(row?.title).toBe("Salvo depois da remontagem");
    if (outcome === "saved") await expect(title).toHaveValue("Salvo depois da remontagem");
    else await expect(a.page.getByText(/Salvo depois da remontagem/u).first()).toBeVisible();
    await a.context.close();
  });
});
