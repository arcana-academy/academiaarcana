import { expect, test } from "@playwright/test";

test.describe("integration hub", () => {
  test("shows the public catalog without live GitHub verification", async ({
    page,
  }) => {
    const response = await page.goto("/integracoes");

    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Hub de integrações da Academia Arcana" })).toBeVisible();
    await expect(page.getByText("120 integrações registradas")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Conexões verificadas" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ferramentas aplicadas ao ciclo de criação" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Laboratório de simulação e robótica" })).toBeVisible();
    await expect(page.getByText("NVIDIA · Physical AI", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "GitHub", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Todoist", exact: true }).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Gerenciar conexão do Todoist" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Notion", exact: true }).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Gerenciar conexão do Notion" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Asana", exact: true }).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Gerenciar conexão do Asana" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Gerenciar no Cronograma" }),
    ).toBeVisible();

    await expect(
      page.getByRole("link", { name: "Gerenciar conexão do Trello" }),
    ).toBeVisible();

    const dictionaryCard = page
      .getByRole("listitem")
      .filter({ hasText: "A-Z Dictionary" });

    await expect(dictionaryCard).toBeVisible();
    await expect(dictionaryCard.getByText("A-Z Dictionary", { exact: true })).toBeVisible();
    const githubCard = page
      .getByRole("heading", { name: "GitHub", exact: true })
      .locator("xpath=ancestor::li[1]");

    await expect(githubCard).toBeVisible();
    await expect(githubCard.getByText("Catalogado", { exact: true })).toBeVisible();
    await expect(
      githubCard.getByText(
        "O adapter de runtime existe; a conexão de conta é verificada no contexto autenticado.",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(githubCard.getByText("Verificado", { exact: true })).toHaveCount(0);
    await expect(githubCard.getByText("Erro na verificação", { exact: true })).toHaveCount(0);

    await expect(
      page.getByRole("heading", { name: "Pesquisa web do Mestre Arcano" }),
    ).toBeVisible();
    const webResearchSection = page.getByRole("region", {
      name: "Pesquisa web do Mestre Arcano",
    });
    await expect(webResearchSection).toBeVisible();
    await expect(
      webResearchSection.getByRole("heading", {
        name: "Parallel — Web Research do Mestre Arcano",
      }),
    ).toBeVisible();
    await expect(
      webResearchSection.getByRole("heading", {
        name: "Exa — Web Research do Mestre Arcano",
      }),
    ).toBeVisible();
  });

  test("denies anonymous access to integration diagnostics", async ({ request }) => {
    const response = await request.get("/api/integrations/status");
    expect(response.status()).toBe(401);
    expect(await response.json()).toEqual({ error: "authentication_required" });
  });
});
