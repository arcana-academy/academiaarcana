import { expect, test } from "@playwright/test";

const publicas = ["/", "/login", "/cadastro", "/recuperar-senha"];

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
