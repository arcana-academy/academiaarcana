import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";

export const ANA = "ana@exemplo.invalid";
export const BIA = "bia@exemplo.invalid";
export const senha = process.env.E2E_SENHA ?? "";

let numero = 0;

/** Nome único, porque computador e celular usam as mesmas contas. */
export function nome(texto: string) {
  numero += 1;
  const { project, workerIndex } = test.info();
  return `${texto} ${project.name} ${workerIndex}-${numero}`;
}

export async function entrar(page: Page, email = ANA) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/academia$/);
}

export async function criarGrimorio(page: Page, titulo: string) {
  await page.goto("/grimorios/novo");
  await page.getByLabel("Título do grimório").fill(titulo);
  await page.getByRole("button", { name: "Criar grimório" }).click();
  await expect(page.getByText("Grimório criado com sucesso.")).toBeVisible();
}

/** Percorre as telas, do grimório novo até a página aberta no editor. */
export async function criarPagina(page: Page) {
  const titulos = {
    grimorio: nome("Grimório"),
    caderno: nome("Caderno"),
    capitulo: nome("Capítulo"),
    pagina: nome("Página"),
  };

  await criarGrimorio(page, titulos.grimorio);
  await page
    .getByRole("link", { name: `Abrir grimório: ${titulos.grimorio}` })
    .click();

  await page.getByRole("link", { name: "+ Novo caderno" }).click();
  await page.getByLabel("Nome do caderno").fill(titulos.caderno);
  await page.getByRole("button", { name: "Criar caderno" }).click();
  await page
    .getByRole("link", { name: `Abrir caderno: ${titulos.caderno}` })
    .click();

  await page.getByLabel("Nome do capítulo").fill(titulos.capitulo);
  await page.getByRole("button", { name: "Criar capítulo" }).click();
  await page
    .getByRole("link", { name: `Abrir capítulo: ${titulos.capitulo}` })
    .click();

  await page.getByLabel("Título da página").fill(titulos.pagina);
  await page.getByRole("button", { name: "+ Nova página" }).click();
  await expect(
    page.getByRole("heading", { name: "Editor de página" })
  ).toBeVisible();

  return { titulos, endereco: new URL(page.url()).pathname };
}

export function editor(page: Page) {
  return page.getByLabel("Editor visual da página");
}

export async function escrever(page: Page, texto: string) {
  await editor(page).click();
  await page.keyboard.type(texto);
  await expect(page.getByText("Alterações não salvas")).toBeVisible();
}

export async function salvar(page: Page) {
  await page.getByRole("button", { name: "Salvar página" }).click();
  await expect(page.getByText("Página salva com sucesso.")).toBeVisible();
}

/** Pedidos diretos ao Supabase isolado, com a sessão da conta informada. */
export async function sessaoDireta(request: APIRequestContext, email: string) {
  const apikey = process.env.E2E_SUPABASE_CHAVE ?? "";
  const resposta = await request.post(
    `${process.env.E2E_SUPABASE_URL}/auth/v1/token?grant_type=password`,
    { headers: { apikey }, data: { email, password: senha } }
  );
  const { access_token, user } = await resposta.json();

  return {
    contaId: user.id as string,
    cabecalhos: { apikey, authorization: `Bearer ${access_token}` },
  };
}
