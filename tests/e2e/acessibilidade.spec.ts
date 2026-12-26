import { expect, test } from "@playwright/test";
import { verificarAcessibilidade } from "../acessibilidade";

for (const rota of ["/", "/login", "/cadastro", "/recuperar-senha", "/privacidade"]) {
  test(`${rota} passa na verificação de acessibilidade`, async ({ page }) => {
    await page.goto(rota);
    await expect(page.locator("h1")).toHaveCount(1);
    await verificarAcessibilidade(page, rota);
  });
}
