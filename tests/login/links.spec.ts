import { expect, test } from "@playwright/test";

import { criarPagina, editor, entrar, escrever, salvar } from "./apoio";

test("inserir, corrigir, abrir e remover links", async ({ page, context }) => {
  // O destino é simulado: o teste não sai para a internet.
  await context.route("https://exemplo.com/**", (rota) =>
    rota.fulfill({ contentType: "text/html", body: "<title>Destino</title>" })
  );

  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);
  const links = editor(page).locator("a");
  const janela = page.getByRole("dialog");
  const campo = janela.getByLabel("Endereço");
  const inserir = page.getByRole("button", { name: "Inserir link" });
  const editar = page.getByRole("button", { name: "Editar link" });

  await escrever(page, "Fonte: ");

  // Vazio ou perigoso não entra; Esc fecha e devolve o foco ao texto.
  await inserir.click();
  await expect(campo).toBeFocused();
  await campo.press("Enter");
  await expect(janela.getByRole("alert")).toHaveText(
    "Escreva o endereço antes de gravar."
  );
  await campo.fill("javascript:alert(1)");
  await campo.press("Enter");
  await expect(janela.getByRole("alert")).toContainText("Endereço inválido.");
  await campo.press("Escape");
  await expect(janela).toHaveCount(0);
  await expect(editor(page)).toBeFocused();
  await expect(links).toHaveCount(0);

  // Sem seleção, o link entra com o texto escolhido e não cresce ao digitar.
  await inserir.click();
  await campo.fill("exemplo.com/artigo");
  await janela.getByLabel("Texto do link (opcional)").fill("artigo");
  await campo.press("Enter");
  await page.keyboard.type(" lido");
  await expect(links).toHaveText("artigo");
  await expect(links).toHaveAttribute("href", "https://exemplo.com/artigo");
  await expect(editor(page)).toHaveText("Fonte: artigo lido");

  await page.getByRole("button", { name: "Desfazer" }).click();
  await page.getByRole("button", { name: "Refazer" }).click();
  await expect(links).toHaveText("artigo");

  // Tocar no link ao editar não sai da página.
  await links.click();
  await expect(page).toHaveURL(new RegExp(`${endereco}$`));
  expect(context.pages()).toHaveLength(1);
  await editar.click();
  await expect(campo).toHaveValue("https://exemplo.com/artigo");
  await campo.fill("https://exemplo.com/novo");
  await janela.getByRole("button", { name: "Gravar" }).click();
  await expect(links).toHaveAttribute("href", "https://exemplo.com/novo");

  await salvar(page);
  await page.goto(endereco);
  await expect(links).toHaveText("artigo");

  // Na leitura, abre em outra aba, sem acesso à página de origem.
  await page.goto(`${endereco.split("/paginas/")[0]}/ler`);
  const lido = page
    .getByLabel(`Conteúdo da página: ${titulos.pagina}`)
    .getByRole("link", { name: "artigo" });
  const [aba] = await Promise.all([context.waitForEvent("page"), lido.click()]);
  await expect(aba).toHaveURL("https://exemplo.com/novo");
  expect(await aba.evaluate(() => window.opener)).toBeNull();
  expect(await aba.evaluate(() => document.referrer)).toBe("");
  await aba.close();

  // Remover mantém o texto; com seleção, o texto escolhido vira link.
  await page.goto(endereco);
  await links.click();
  await editar.click();
  await janela.getByRole("button", { name: "Remover" }).click();
  await expect(links).toHaveCount(0);
  await expect(editor(page)).toHaveText("Fonte: artigo lido");
  await page.keyboard.press("ControlOrMeta+a");
  await inserir.click();
  await expect(janela.getByLabel("Texto do link (opcional)")).toHaveCount(0);
  await campo.fill("exemplo.com");
  await campo.press("Enter");
  await expect(links).toHaveText("Fonte: artigo lido");
  await salvar(page);

  await page.getByRole("button", { name: "Bloco de código" }).click();
  await expect(inserir).toBeDisabled();
});
