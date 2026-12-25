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
  await recuperacao.getByRole("button", { name: "Mostrar confirmação" }).click();
  await expect(recuperacao.getByLabel("Confirmar nova senha")).toHaveAttribute(
    "type",
    "text"
  );
  await expect(
    recuperacao.getByLabel("Nova senha", { exact: true })
  ).toHaveAttribute("type", "password");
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

test("limite de envios no cadastro não revela quem já tem conta", async ({
  page,
}) => {
  const aviso = page.getByRole("status");
  const email = `nova-${randomUUID()}@exemplo.invalid`;

  await cadastrar(page, email);
  // Pedido repetido em menos de um minuto: o Supabase recusa o envio.
  await cadastrar(page, email);
  await expect(aviso).toContainText("espere cerca de uma hora");
  const noLimite = await aviso.innerText();

  // Conta que já existe: o Supabase aceita e não envia nada.
  await cadastrar(page, ANA);
  expect(await aviso.innerText()).toBe(noLimite);
  await expect(page).toHaveURL(/estado=verifique-email$/);
});

test("recuperação funciona com o modelo de e-mail padrão do Supabase", async ({
  page,
  browser,
}) => {
  const email = `nova-${randomUUID()}@exemplo.invalid`;
  await cadastrar(page, email);
  const { baseURL } = test.info().project.use;
  // O endereço local do Supabase usa certificado próprio.
  const outro = await (
    await browser.newContext({ baseURL, ignoreHTTPSErrors: true })
  ).newPage();
  await outro.goto(await linkRecebido(page, email, "Confirme sua conta"));
  await expect(outro).toHaveURL(/\/academia$/);
  await outro.context().clearCookies();

  await pedirRecuperacao(page, email);
  const nosso = new URL(
    await linkRecebido(page, email, "Recuperação de senha")
  );
  // É o endereço que {{ .ConfirmationURL }} gera no modelo padrão.
  const padrao = new URL(
    `${process.env.E2E_SUPABASE_URL}/auth/v1/verify`
  );
  padrao.searchParams.set("token", nosso.searchParams.get("token_hash")!);
  padrao.searchParams.set("type", "recovery");
  padrao.searchParams.set("redirect_to", `${baseURL}/auth/recovery`);

  await outro.goto(padrao.toString());
  await expect(outro).toHaveURL(/\/redefinir-senha$/);
  await expect(outro.getByText(`Conta: ${email}`)).toBeVisible();
  const novaSenha = `${senha}-nova`;
  await outro.getByLabel("Nova senha", { exact: true }).fill(novaSenha);
  await outro.getByLabel("Confirmar nova senha").fill(novaSenha);
  await outro.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(outro).toHaveURL(/estado=senha-alterada$/);
  await outro.getByLabel("E-mail").fill(email);
  await outro.getByLabel("Senha", { exact: true }).fill(novaSenha);
  await outro.getByRole("button", { name: "Entrar" }).click();
  await expect(outro).toHaveURL(/\/academia$/);

  // Aberto de novo, o link já foi usado.
  await outro.context().clearCookies();
  await outro.goto(padrao.toString());
  await expect(outro).toHaveURL(/estado=link-invalido/);
  await outro.context().close();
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
  for (const final of [
    "",
    "#access_token=a.b.c&refresh_token=adulterado&type=recovery",
    "#access_token=a.b.c&refresh_token=adulterado&type=signup",
    "#error=access_denied&error_code=otp_expired",
  ]) {
    await page.goto("about:blank");
    await page.goto(`/auth/recovery${final}`);
    await expect(page).toHaveURL(/estado=link-invalido$/);
    await expect(page.getByRole("alert").first()).toBeVisible();
  }
});
