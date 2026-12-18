import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

/**
 * Diagnostic, not an assertion: when more than one Sanctuary progress section
 * is in the DOM, record where each copy sits (visibility, the nearest `hidden`
 * ancestor and a short ancestor path) so the cause of the hidden duplicate can
 * be traced. Only DOM structure is recorded, never page text or user data.
 */
const recordHiddenSanctuaryProgressCopies = async (
  page: import("@playwright/test").Page,
) => {
  const copies = page.locator('[aria-labelledby="sanctuary-progress"]');
  if ((await copies.count()) <= 1) return;

  // Runs in the browser, so every helper it uses is declared inside it.
  const placements = await copies.evaluateAll((sections) => {
    const describe = (element: Element) =>
      element.id ? `${element.tagName.toLowerCase()}#${element.id}` : element.tagName.toLowerCase();
    const ancestorsOf = (element: Element) => {
      const path: string[] = [];
      for (let node = element.parentElement; node && path.length < 6; node = node.parentElement) {
        path.push(describe(node));
      }
      return path.join(" < ");
    };
    const hiddenAncestorOf = (element: Element) => {
      const hidden = element.closest("[hidden]");
      return hidden ? describe(hidden) : null;
    };
    return sections.map((section) => ({
      visible: section.checkVisibility(),
      hiddenAncestor: hiddenAncestorOf(section),
      ancestors: ancestorsOf(section),
    }));
  });
  const annotation = {
    type: "sanctuary-progress-duplicate",
    description: JSON.stringify(placements),
  };
  test.info().annotations.push(annotation);
  console.log(`[AA-SANCTUARY-PROGRESS] ${annotation.type}: ${annotation.description}`);
};

const e2eEmail = process.env.E2E_EMAIL;
const e2ePassword = process.env.E2E_PASSWORD;

// C54: screenshots of synthetic, loopback-only UI on an ephemeral PR runner.
// Explicitly refuse real users and production Supabase configurations.
async function captureSyntheticVisualEvidence(
  page: import("@playwright/test").Page,
  filename: string,
) {
  if (process.env.AA_C54_SYNTHETIC_VISUAL !== "1") return;
  const localUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const api = localUrl ? new URL(localUrl) : null;
  if (
    process.env.GITHUB_ACTIONS !== "true" ||
    process.env.GITHUB_EVENT_NAME !== "pull_request" ||
    process.env.AA_LOCAL_SUPABASE_E2E !== "1" ||
    !api ||
    api.protocol !== "https:" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(api.hostname)
  ) {
    throw new Error("Refusing C54 screenshots outside local synthetic CI");
  }
  mkdirSync("artifacts/aa360-c54-visual", { recursive: true });
  await page.screenshot({
    path: "artifacts/aa360-c54-visual/" + filename,
    fullPage: true,
    animations: "disabled",
  });
}

test.describe("authenticated Grimoires to Workspace handoff", () => {
  test.skip(
    !e2eEmail || !e2ePassword,
    "Configure E2E_EMAIL and E2E_PASSWORD for the authenticated production-data flow.",
  );

  test("opens a real grimoire through the canonical Workspace URL and preserves it on reload", async ({
    page,
  }) => {
    if (!e2eEmail || !e2ePassword) {
      test.skip();
      return;
    }

    await page.goto("/login");
    await page.getByLabel("Email").fill(e2eEmail);
    await page.getByLabel("Senha").fill(e2ePassword);
    await page.getByRole("button", { name: "Entrar" }).click();
    // Wait for the completed auth redirect before opening another protected route.
    // Immediate navigation here can abort the in-flight sign-in request.
    await expect(page).toHaveURL(/\/santuario(?:[/?#]|$)/);

    await page.goto("/grimorios");
    await expect(page.getByRole("heading", { name: "Grimórios" })).toBeVisible();

    const openGrimoire = page.getByRole("link", { name: /^Abrir grimório: .+/ }).first();

    if (!(await openGrimoire.count())) {
      await expect(
        page.getByRole("heading", { name: "Nenhum grimório ainda" }),
      ).toBeVisible();
      return;
    }

    const expectedHref = await openGrimoire.getAttribute("href");
    expect(expectedHref).toMatch(
      /^\/workspace\?view=tree&grimoire=[^#]+#current$/,
    );

    await openGrimoire.click();

    await expect(page).toHaveURL(
      /\/workspace\?view=tree&grimoire=[^#]+#current$/,
    );
    await expect(
      page.locator('.workspace-tree-item--grimoire[aria-current="true"]'),
    ).toBeVisible();

    const canonicalUrl = page.url();
    await page.reload();

    await expect(page).toHaveURL(canonicalUrl);
    await expect(
      page.locator('.workspace-tree-item--grimoire[aria-current="true"]'),
    ).toBeVisible();
  });

  test("creates a complete learning hierarchy, saves a page, and resumes completion after reload", async ({ page }) => {
    if (!e2eEmail || !e2ePassword) {
      test.skip();
      return;
    }

    // Each synthetic journey gets its own identity. The existing specs share
    // a separate seeded account and must not see this test's new pages.
    const apiUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!apiUrl || !anonKey) throw new Error("Missing local synthetic Auth settings");
    const api = new URL(apiUrl);
    if (
      process.env.GITHUB_ACTIONS !== "true" ||
      process.env.GITHUB_EVENT_NAME !== "pull_request" ||
      process.env.AA_LOCAL_SUPABASE_E2E !== "1" ||
      api.protocol !== "https:" ||
      !["127.0.0.1", "localhost", "[::1]"].includes(api.hostname)
    ) throw new Error("Refusing non-local authenticated E2E identity creation");

    const identityClient = createClient(apiUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const isolatedEmail = "c47-" + randomUUID() + "@example.test";
    const isolatedPassword = "LocalC47-" + randomBytes(20).toString("hex") + "!";
    const { data: signedUp, error: signupError } = await identityClient.auth.signUp({
      email: isolatedEmail,
      password: isolatedPassword,
    });
    expect(signupError).toBeNull();
    expect(signedUp.user?.id).toBeTruthy();
    expect(signedUp.session?.access_token).toBeTruthy();

    await page.goto("/login");
    await page.getByLabel("Email").fill(isolatedEmail);
    await page.getByLabel("Senha").fill(isolatedPassword);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/santuario(?:[/?#]|$)/);
    await expect(
      page.getByRole("heading", { name: "Seu Santuário de aprendizagem" }),
    ).toBeVisible();
    await captureSyntheticVisualEvidence(page, "01-santuario-inicial-desktop.png");

    await page.goto("/grimorios");
    await expect(page.getByRole("heading", { name: "Grimórios" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nenhum grimório ainda" })).toBeVisible();
    await captureSyntheticVisualEvidence(page, "02-grimorios-vazio-desktop.png");
    await page.getByRole("link", { name: "Criar primeiro grimório" }).click();
    await expect(page.getByRole("form", { name: "Criar grimório" })).toBeVisible();

    // Create a separate, entirely synthetic hierarchy using production UI
    // and server actions rather than inserting it directly into the database.
    const prefix = `C47-${Date.now().toString(36)}`;
    const grimoireTitle = `Grimório ${prefix}`;
    const notebookTitle = `Caderno ${prefix}`;
    const chapterTitle = `Capítulo ${prefix}`;
    const pageTitle = `Página ${prefix}`;
    const pageBody = `Conteúdo de estudo sintético ${prefix}`;

    const createGrimoire = page.getByRole("form", { name: "Criar grimório" });
    const workspaceActionDetails: string[] = [];
    const workspaceActionTasks: Promise<void>[] = [];
    const recordWorkspaceAction = (response: import("@playwright/test").Response) => {
      const request = response.request();
      const responseUrl = new URL(response.url());
      if (
        request.method() === "POST" &&
        responseUrl.origin === "http://127.0.0.1:3000" &&
        responseUrl.pathname === "/workspace"
      ) {
        workspaceActionTasks.push((async () => {
          const requestHeaders = await request.allHeaders();
          const body = response.status() === 403 ? await response.text() : "";
          const reason = body.includes("cross_origin_request_blocked")
            ? "; reason=cross_origin_request_blocked"
            : "";
          workspaceActionDetails.push(
            `HTTP ${response.status()} origin=${requestHeaders.origin ?? "none"} target=${responseUrl.origin}${reason}`,
          );
        })());
      }
    };
    page.on("response", recordWorkspaceAction);
    await createGrimoire.getByRole("textbox", { name: "Novo grimório" }).fill(grimoireTitle);
    await createGrimoire.getByRole("button", { name: "Criar grimório" }).click();
    const createNotebookForm = page.getByRole("form", { name: "Criar caderno" });
    try {
      await expect(createNotebookForm).toBeVisible();
      await expect(page).toHaveURL(
        /\/workspace\?view=tree&grimoire=[^#]+#current$/,
      );
    } catch (error) {
      await Promise.all(workspaceActionTasks);
      const alerts = await page.getByRole("alert").allTextContents();
      throw new Error(
        `Grimoire creation did not reach its canonical selected state; URL=${page.url()}; action responses=${workspaceActionDetails.join(" | ") || "none"}; visible alerts=${alerts.join(" | ") || "none"}`,
        { cause: error },
      );
    } finally {
      page.off("response", recordWorkspaceAction);
    }

    const createNotebook = page.getByRole("form", { name: "Criar caderno" });
    await createNotebook.getByRole("textbox", { name: "Novo caderno" }).fill(notebookTitle);
    await createNotebook.getByRole("button", { name: "Criar caderno" }).click();
    await expect(page.getByRole("form", { name: "Criar capítulo" })).toBeVisible();
    await expect(page).toHaveURL(
      /\/workspace\?view=tree&notebook=[^#]+#current$/,
    );

    const createChapter = page.getByRole("form", { name: "Criar capítulo" });
    await createChapter.getByRole("textbox", { name: "Novo capítulo" }).fill(chapterTitle);
    await createChapter.getByRole("button", { name: "Criar capítulo" }).click();
    await expect(page.getByRole("form", { name: "Criar página" })).toBeVisible();
    await expect(page).toHaveURL(
      /\/workspace\?view=tree&chapter=[^#]+#current$/,
    );

    const createPage = page.getByRole("form", { name: "Criar página" });
    await createPage.getByRole("textbox", { name: "Nova página" }).fill(pageTitle);
    await createPage.getByRole("button", { name: "Criar página" }).click();

    const editor = page.getByRole("article", { name: "Editor da página" });
    await expect(editor).toBeVisible();
    await expect(page).toHaveURL(
      /\/workspace\?view=tree&page=[^#]+#current$/,
    );
    await expect(editor.getByRole("textbox", { name: "Título", exact: true })).toHaveValue(pageTitle);
    await editor.getByRole("button", { name: "Adicionar bloco" }).click();
    await editor.getByRole("textbox", { name: "Bloco 1" }).fill(pageBody);
    await editor.getByRole("button", { name: "Salvar página" }).click();
    await expect(editor.getByText("Página salva.")).toBeVisible();
    await captureSyntheticVisualEvidence(page, "03-workspace-pagina-salva-desktop.png");

    // Revalidation from the save action may briefly refresh the current RSC
    // tree. Wait for the client shell to restore its canonical selection before
    // capturing the reload URL instead of racing that synchronization effect.
    await expect(page).toHaveURL(
      /\/workspace\?view=tree&page=[^#]+#current$/,
    );
    const selectedUrl = page.url();
    await page.reload();
    await expect(page).toHaveURL(selectedUrl);
    const persistedEditor = page.getByRole("article", { name: "Editor da página" });
    await expect(persistedEditor.getByRole("textbox", { name: "Título", exact: true })).toHaveValue(pageTitle);
    await expect(persistedEditor.getByRole("textbox", { name: "Bloco 1" })).toHaveValue(pageBody);

    await persistedEditor.getByRole("button", { name: "Concluir página" }).click();
    await expect(persistedEditor.getByText("Página concluída.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Marcar como em andamento" })).toBeVisible();

    // The application projection, not an invented frontend count, must report
    // completed progress for the synthetic user's only learning page.
    await page.goto("/santuario");
    await expect(page.getByRole("heading", { name: "Seu progresso" })).toBeVisible();
    // Assert what users and assistive technology perceive: the one accessible
    // "Progresso" region. A hidden copy of the section once appeared in CI
    // (PR #971, run 50175109979) and made a raw attribute selector match twice;
    // a hidden node is not exposed as a region, so it cannot satisfy this.
    const progress = page.getByRole("region", { name: "Progresso" });
    await expect(progress).toContainText("1 de 1 páginas concluídas");
    await recordHiddenSanctuaryProgressCopies(page);
    await captureSyntheticVisualEvidence(page, "04-santuario-progresso-desktop.png");
    if (process.env.AA_C54_SYNTHETIC_VISUAL === "1") {
      await page.setViewportSize({ width: 375, height: 812 });
      await expect(progress).toContainText("1 de 1 páginas concluídas");
      await captureSyntheticVisualEvidence(page, "05-santuario-progresso-mobile.png");
    }
  });

});
