import { expect, test } from "@playwright/test";

for (const rota of ["/", "/login", "/academia", "/nao-existe"]) {
  test(`${rota} responde com os cabeçalhos de segurança`, async ({
    request,
  }) => {
    const resposta = await request.get(rota, { maxRedirects: 0 });
    const cabecalhos = resposta.headers();

    const politica = cabecalhos["content-security-policy"];
    expect(politica).toContain("default-src 'self'");
    expect(politica).toContain("frame-ancestors 'none'");
    expect(politica).not.toContain("unsafe-eval");
    expect(cabecalhos["x-frame-options"]).toBe("DENY");
    expect(cabecalhos["x-content-type-options"]).toBe("nosniff");
    expect(cabecalhos["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(cabecalhos["permissions-policy"]).toContain("camera=()");
    expect(cabecalhos["strict-transport-security"]).toBe("max-age=31536000");
    expect(cabecalhos["x-powered-by"]).toBeUndefined();
  });
}

test("outra página não consegue exibir o login dentro dela", async ({
  page,
}) => {
  // Nem uma página do mesmo endereço pode; as de fora, menos ainda.
  await page.route("**/moldura", (rota) =>
    rota.fulfill({
      contentType: "text/html",
      body: '<iframe src="/login"></iframe>',
    })
  );

  const recusa = page.waitForEvent("console", (mensagem) =>
    mensagem.text().includes("frame-ancestors")
  );
  await page.goto("/moldura");
  await recusa;
  await expect(
    page.frameLocator("iframe").getByLabel("E-mail")
  ).toHaveCount(0);
});

test("script de outro endereço não roda na página", async ({ page }) => {
  let pedido = false;
  await page.route("https://outro.invalid/**", (rota) => {
    pedido = true;
    return rota.fulfill({ contentType: "text/javascript", body: "" });
  });
  await page.goto("/login");

  const carregou = await page.evaluate(
    () =>
      new Promise<boolean>((resolver) => {
        const script = document.createElement("script");
        script.src = "https://outro.invalid/x.js";
        script.onload = () => resolver(true);
        script.onerror = () => resolver(false);
        document.head.append(script);
      })
  );

  expect(carregou).toBe(false);
  expect(pedido).toBe(false);
});
