import { expect, test } from "@playwright/test";

const publicas = [
  "/",
  "/login",
  "/cadastro",
  "/recuperar-senha",
  "/privacidade",
];

const protegidas = [
  ["/academia", "/login"],
  ["/grimorios", "/login"],
  ["/perfil", "/login"],
  ["/redefinir-senha", "/recuperar-senha"],
];

for (const rota of publicas) {
  test(`${rota} abre sem erros e cabe na tela`, async ({ page, baseURL }) => {
    const erros: string[] = [];
    const externos: string[] = [];

    page.on("pageerror", (erro) => erros.push(erro.message));
    page.on("console", (mensagem) => {
      if (mensagem.type() === "error") erros.push(mensagem.text());
    });
    page.on("request", (pedido) => {
      const url = new URL(pedido.url());
      if (url.protocol.startsWith("http") && url.origin !== baseURL) {
        externos.push(url.origin);
      }
    });

    const resposta = await page.goto(rota, { waitUntil: "networkidle" });

    expect(resposta?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);

    const sobra = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );

    expect(sobra).toBeLessThanOrEqual(0);
    expect(erros).toEqual([]);
    expect(externos).toEqual([]);
  });
}

for (const [rota, destino] of protegidas) {
  test(`${rota} sem sessão leva a ${destino}`, async ({ page }) => {
    await page.goto(rota);
    await expect(page).toHaveURL((url) => url.pathname === destino);
  });
}

test("o login pode ser preenchido e enviado só com o teclado", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").focus();
  await page.keyboard.type("estudante@exemplo.invalid");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Senha", { exact: true })).toBeFocused();
  await page.keyboard.type("senha-ficticia-123");
  await page.keyboard.press("Enter");

  // O Supabase fictício não responde: a tela avisa, sem detalhes internos.
  await expect(page.locator("p[role=alert]")).toHaveText(
    "Não foi possível entrar. Verifique seus dados."
  );
  await expect(page).toHaveURL(/\/login\?estado=erro$/);
});

for (const rota of ["/login", "/cadastro"]) {
  test(`${rota} mostra e oculta a senha sem apagar nem enviar`, async ({
    page,
  }) => {
    await page.goto(rota);
    const campo = page.getByLabel("Senha", { exact: true });
    await campo.fill("senha-ficticia-123");
    await expect(campo).toHaveAttribute("type", "password");

    await campo.press("Tab");
    await expect(
      page.getByRole("button", { name: "Mostrar senha" })
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(campo).toHaveAttribute("type", "text");
    await expect(campo).toHaveValue("senha-ficticia-123");

    await page.getByRole("button", { name: "Ocultar senha" }).click();
    await expect(campo).toHaveAttribute("type", "password");
    await expect(page).toHaveURL((url) => url.pathname === rota && !url.search);
  });
}

test("a senha visível volta a ficar oculta ao enviar", async ({ page }) => {
  await page.goto("/login");
  const campo = page.getByLabel("Senha", { exact: true });
  await page.getByLabel("E-mail").fill("estudante@exemplo.invalid");
  await campo.fill("senha-ficticia-123");
  await page.getByRole("button", { name: "Mostrar senha" }).click();

  // Segura o envio para ver o campo antes da troca de tela.
  await page.route("**/login", async (rota) => {
    if (rota.request().method() !== "POST") return rota.continue();
    await expect(campo).toHaveAttribute("type", "password");
    return rota.continue();
  });
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/login\?estado=erro$/);
  await expect(campo).toHaveAttribute("type", "password");
});

for (const rota of ["/cadastro", "/privacidade"]) {
  test(`${rota} avisa que o cadastro é para maiores de 18`, async ({
    page,
  }) => {
    await page.goto(rota);
    await expect(page.getByText("maiores de 18 anos")).toBeVisible();
  });
}

for (const rota of ["/", "/login", "/cadastro"]) {
  test(`${rota} leva ao aviso de privacidade`, async ({ page }) => {
    await page.goto(rota);
    await page.locator('a[href="/privacidade"]').click();
    await expect(
      page.getByRole("heading", { name: "Privacidade", level: 1 })
    ).toBeVisible();
    // O contato vem da configuração do servidor, lida a cada visita.
    await expect(
      page.getByRole("link", { name: "privacidade@exemplo.invalid" })
    ).toHaveAttribute("href", "mailto:privacidade@exemplo.invalid");
  });
}
