import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { ANA, senha } from "./apoio";

const caixa = process.env.E2E_CAIXA_EMAIL ?? "";

/** Link do e-mail mais recente com este assunto, na caixa local. */
async function linkRecebido(page: Page, email: string, assunto: string) {
  let link = "";
  await expect(async () => {
    const busca = encodeURIComponent(`to:"${email}" subject:"${assunto}"`);
    const lista = await page.request.get(`${caixa}/api/v1/search?query=${busca}`);
    const { messages } = await lista.json();
    expect(messages.length).toBeGreaterThan(0);

    const mensagem = await page.request.get(
      `${caixa}/api/v1/message/${messages[0].ID}`
    );
    const { HTML } = await mensagem.json();
    link = /href="([^"]+)"/.exec(HTML)?.[1].replaceAll("&amp;", "&") ?? "";
    expect(link).not.toBe("");
  }).toPass();
  return link;
}

async function pedirRecuperacao(page: Page, email: string) {
  await page.goto("/recuperar-senha");
  await page.getByLabel("E-mail").fill(email);
  await page.locator("form button[type=submit]").click();
  await expect(page.getByRole("status")).toContainText("Se não chegar, espere");
}

async function cadastrar(page: Page, email: string) {
  await page.goto("/cadastro");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("status")).toContainText("já tiver uma conta");
}

test("cadastro e recuperação funcionam com o link aberto em outro navegador", async ({
  page,
  browser,
}) => {
  const email = `nova-${randomUUID()}@exemplo.invalid`;
  const novaSenha = `${senha}-nova`;
  const outroNavegador = async () =>
    (
      await browser.newContext({ baseURL: test.info().project.use.baseURL })
    ).newPage();

  await cadastrar(page, email);
  const confirmacao = await outroNavegador();
  await confirmacao.goto(
    await linkRecebido(page, email, "Confirme sua conta")
  );
  await expect(confirmacao).toHaveURL(/\/academia$/);
  await confirmacao.context().close();

  await pedirRecuperacao(page, email);
  const link = await linkRecebido(page, email, "Recuperação de senha");
  const recuperacao = await outroNavegador();
  await recuperacao.goto(link);
  await expect(recuperacao).toHaveURL(/\/redefinir-senha$/);
  await recuperacao.getByLabel("Nova senha", { exact: true }).fill(novaSenha);
  await recuperacao.getByLabel("Confirmar nova senha").fill(novaSenha);
  await recuperacao.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(recuperacao).toHaveURL(/estado=senha-alterada$/);

  await recuperacao.getByLabel("E-mail").fill(email);
  await recuperacao.getByLabel("Senha", { exact: true }).fill(novaSenha);
  await recuperacao.getByRole("button", { name: "Entrar" }).click();
  await expect(recuperacao).toHaveURL(/\/academia$/);
  await recuperacao.context().close();

  // O mesmo link não vale duas vezes.
  await page.goto(link);
  await expect(page).toHaveURL(/estado=link-invalido$/);
});

test("as mensagens não revelam se o e-mail já tem conta", async ({ page }) => {
  const desconhecido = `ninguem-${randomUUID()}@exemplo.invalid`;

  await cadastrar(page, ANA);
  await cadastrar(page, `nova-${randomUUID()}@exemplo.invalid`);
  await pedirRecuperacao(page, desconhecido);
  // O segundo pedido seguido é recusado pelo Supabase; a tela não conta.
  await pedirRecuperacao(page, ANA);
  await pedirRecuperacao(page, ANA);
});

test("token de recuperação adulterado ou de outro tipo é recusado", async ({
  page,
}) => {
  for (const consulta of [
    "token_hash=adulterado&type=recovery",
    "token_hash=adulterado&type=email",
    "token_hash=adulterado",
    "code=adulterado",
  ]) {
    await page.goto(`/auth/recovery?${consulta}`);
    await expect(page).toHaveURL(/estado=link-invalido$/);
  }
});
