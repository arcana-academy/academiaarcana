import { expect, test, type Page } from "@playwright/test";
import { verificarAcessibilidade } from "../acessibilidade";
import { criarPagina, editor, entrar, escrever, salvar } from "./apoio";

/** O que os cabeçalhos de segurança bloquearam enquanto a tela era usada. */
function bloqueios(page: Page) {
  const avisos: string[] = [];
  page.on("console", (mensagem) => {
    if (mensagem.text().includes("Content Security Policy")) {
      avisos.push(mensagem.text());
    }
  });
  return avisos;
}

test("as telas da conta passam na verificação de acessibilidade", async ({
  page,
}) => {
  const bloqueados = bloqueios(page);
  await entrar(page);
  const { endereco } = await criarPagina(page);
  await escrever(page, "Texto da página");
  await salvar(page);

  const partes = endereco.split("/");
  const [grimorio, caderno, capitulo] = [3, 5, 7].map((tamanho) =>
    partes.slice(0, tamanho).join("/")
  );
  const telas = [
    "/academia",
    "/perfil",
    "/redefinir-senha",
    "/grimorios",
    "/grimorios/novo",
    "/grimorios/arquivados",
    grimorio,
    `${grimorio}/arquivados`,
    `${grimorio}/ordenar`,
    `${grimorio}/cadernos/novo`,
    caderno,
    `${caderno}/arquivados`,
    `${caderno}/ordenar`,
    capitulo,
    `${capitulo}/arquivadas`,
    `${capitulo}/ler`,
    `${capitulo}/mover`,
    `${capitulo}/ordenar`,
    endereco,
    `${endereco}/mover`,
    `${endereco}/versoes`,
  ];

  for (const tela of telas) {
    await page.goto(tela);
    await expect(page).toHaveURL((url) => url.pathname === tela);
    await expect(page.locator("h1")).toHaveCount(1);
    // O endereço tem códigos sorteados; o nome da tela, não.
    await verificarAcessibilidade(page, tela.replace(/[0-9a-f-]{36}/g, "*"));
  }

  expect(bloqueados).toEqual([]);
});

test("as janelas do editor passam na verificação de acessibilidade", async ({
  page,
}) => {
  const bloqueados = bloqueios(page);
  await entrar(page);
  await criarPagina(page);
  await expect(editor(page)).toBeVisible();

  await page.getByRole("button", { name: "Localizar e substituir" }).click();
  await expect(page.getByLabel("Localizar", { exact: true })).toBeVisible();
  await verificarAcessibilidade(page, "localizar e substituir");

  await page.getByRole("button", { name: "Inserir fórmula" }).click();
  const janela = page.getByRole("dialog");
  await janela.getByLabel("Fórmula em LaTeX").fill("x^2");
  await expect(janela.locator(".katex")).toBeVisible();
  await verificarAcessibilidade(page, "janela de fórmulas");
  await janela.getByRole("button", { name: "Cancelar" }).click();

  await escrever(page, "Fonte: ");
  await page.getByRole("button", { name: "Inserir link" }).click();
  await verificarAcessibilidade(page, "janela de link novo");
  await janela.getByLabel("Endereço").fill("exemplo.com");
  await janela.getByRole("button", { name: "Inserir" }).click();
  await page.getByRole("button", { name: "Editar link" }).click();
  await verificarAcessibilidade(page, "janela de link existente");
  expect(bloqueados).toEqual([]);
});
