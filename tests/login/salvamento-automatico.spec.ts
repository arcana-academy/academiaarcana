import { expect, test, type Page } from "@playwright/test";

import { criarPagina, editor, entrar, escrever } from "./apoio";

const ENVIO = "**/grimorios/salvar-pagina";
const salvo = (page: Page) => page.getByText(/^Salvo às \d{2}:\d{2}$/);

test("salva sozinho depois da pausa, sem tirar o cursor do texto", async ({
  page,
}) => {
  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);
  await escrever(page, "Raiz de ");
  await expect(salvo(page)).toBeVisible();

  // Sem clicar de novo: o cursor continua no lugar.
  await page.keyboard.type("mandrágora");
  await expect(page.getByText("Alterações não salvas")).toBeVisible();
  await expect(salvo(page)).toBeVisible();
  await expect(page.getByText("Página salva com sucesso.")).toHaveCount(0);

  // O espaço no fim do título não some enquanto a pessoa pensa.
  const titulo = page.getByLabel("Título da página");
  await titulo.fill(`${titulos.pagina} nova `);
  await expect(page.getByText("Alterações não salvas")).toBeVisible();
  await expect(salvo(page)).toBeVisible();
  await expect(titulo).toHaveValue(`${titulos.pagina} nova `);

  await page.goto(endereco);
  await expect(editor(page)).toHaveText("Raiz de mandrágora");
  await expect(titulo).toHaveValue(`${titulos.pagina} nova`);
});

test("sem internet, avisa e salva quando ela volta", async ({ page }) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  await page.route(ENVIO, (rota) => rota.abort());
  await escrever(page, "Escrito sem internet");
  const aviso = page.getByText("O servidor não confirmou o salvamento.");
  await expect(aviso).toBeVisible();
  await expect(editor(page)).toHaveText("Escrito sem internet");

  await page.unroute(ENVIO);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(salvo(page)).toBeVisible();
  await expect(aviso).toHaveCount(0);
  await page.goto(endereco);
  await expect(editor(page)).toHaveText("Escrito sem internet");
});

test("sair por um link do portal salva antes", async ({ page }) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const voltar = page.getByRole("link", { name: "Voltar ao capítulo" });
  await escrever(page, "Última frase");
  await voltar.click();
  await expect(page).toHaveURL(/\/capitulos\/[^/]+$/);
  await page.goto(endereco);
  await expect(editor(page)).toHaveText("Última frase");

  // Sem conseguir salvar, pergunta; quem desiste continua com o texto.
  await page.route(ENVIO, (rota) => rota.abort());
  await page.keyboard.press("Tab");
  await editor(page).click();
  await page.keyboard.press("End");
  await page.keyboard.type(" e mais uma");
  let perguntas = 0;
  page.once("dialog", (aviso) => {
    perguntas += 1;
    return aviso.dismiss();
  });
  await voltar.click();
  await expect.poll(() => perguntas).toBe(1);
  await expect(editor(page)).toHaveText("Última frase e mais uma");
  expect(new URL(page.url()).pathname).toBe(endereco);
});

test("o botão Voltar do navegador salva e não mostra texto antigo", async ({
  page,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  await escrever(page, "Escrito antes");
  await expect(salvo(page)).toBeVisible();

  // Saiu por um link e voltou: aparece o que foi salvo.
  await page.getByRole("link", { name: "Voltar ao capítulo" }).click();
  await expect(page).toHaveURL(/\/capitulos\/[^/]+$/);
  await page.goBack();
  await expect(editor(page)).toHaveText("Escrito antes");

  // Voltou sem esperar o salvamento: as últimas palavras são gravadas.
  await editor(page).click();
  await page.keyboard.press("End");
  await page.keyboard.type(" e depois");
  const envio = page.waitForResponse(ENVIO);
  await page.goBack();
  await envio;
  await expect(page).not.toHaveURL(new RegExp(`${endereco}$`));
  await page.goForward();
  await expect(editor(page)).toHaveText("Escrito antes e depois");
});

test("trocar de aba ou de aplicativo salva na hora", async ({ page }) => {
  await entrar(page);
  await criarPagina(page);
  await escrever(page, "Antes de sair");
  const envio = page.waitForRequest(ENVIO, { timeout: 1_500 });
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await envio;
  await expect(salvo(page)).toBeVisible();
});

test("não grava por cima de outra aba nem salva página sem título", async ({
  page,
  context,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const outra = await context.newPage();
  await outra.goto(endereco);

  await escrever(page, "Primeira aba");
  await expect(salvo(page)).toBeVisible();

  await escrever(outra, "Segunda aba");
  await expect(
    outra.getByText("Esta página foi modificada em outra sessão.")
  ).toBeVisible();
  let envios = 0;
  outra.on("request", (pedido) => {
    if (pedido.url().endsWith("/salvar-pagina")) envios += 1;
  });
  await outra.keyboard.type(" continua");
  await outra.waitForTimeout(4_500);
  expect(envios).toBe(0);
  await expect(editor(outra)).toHaveText("Segunda aba continua");

  page.on("request", (pedido) => {
    if (pedido.url().endsWith("/salvar-pagina")) envios += 1;
  });
  await page.getByLabel("Título da página").fill("");
  await page.waitForTimeout(4_500);
  expect(envios).toBe(0);
  await expect(page.getByLabel("Título da página")).toBeFocused();
});

test("cópia recuperada só é gravada quando a pessoa manda", async ({
  page,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  await page.route(ENVIO, (rota) => rota.abort());
  await escrever(page, "Texto da cópia");
  const baixado = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar cópia de segurança" }).click();
  const copia = await (await baixado).path();
  page.once("dialog", (aviso) => aviso.accept());
  await page.goto(endereco);
  await page.unroute(ENVIO);

  let envios = 0;
  page.on("request", (pedido) => {
    if (pedido.url().endsWith("/salvar-pagina")) envios += 1;
  });
  const escolha = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Recuperar cópia de segurança" })
    .click();
  page.once("dialog", (aviso) => aviso.accept());
  await (await escolha).setFiles({
    name: "copia.json",
    mimeType: "application/json",
    buffer: await (await import("node:fs/promises")).readFile(copia),
  });
  await expect(editor(page)).toHaveText("Texto da cópia");
  await page.waitForTimeout(4_500);
  expect(envios).toBe(0);

  await page.getByRole("button", { name: "Salvar página" }).click();
  await expect(page.getByText("Página salva com sucesso.")).toBeVisible();
  await editor(page).click();
  await page.keyboard.type("!");
  await expect(page.getByText("Alterações não salvas")).toBeVisible();
  await expect(salvo(page)).toBeVisible();
});
