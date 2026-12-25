import { expect, test, type Page } from "@playwright/test";

const ANA = "ana@exemplo.invalid";
const BIA = "bia@exemplo.invalid";
const senha = process.env.E2E_SENHA ?? "";

let numero = 0;

/** Nome único, porque computador e celular usam as mesmas contas. */
function nome(texto: string) {
  numero += 1;
  const { project, workerIndex } = test.info();
  return `${texto} ${project.name} ${workerIndex}-${numero}`;
}

async function entrar(page: Page, email = ANA) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/academia$/);
}

async function criarGrimorio(page: Page, titulo: string) {
  await page.goto("/grimorios/novo");
  await page.getByLabel("Título do grimório").fill(titulo);
  await page.getByRole("button", { name: "Criar grimório" }).click();
  await expect(page.getByText("Grimório criado com sucesso.")).toBeVisible();
}

/** Percorre as telas, do grimório novo até a página aberta no editor. */
async function criarPagina(page: Page) {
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

function editor(page: Page) {
  return page.getByLabel("Editor visual da página");
}

async function escrever(page: Page, texto: string) {
  await editor(page).click();
  await page.keyboard.type(texto);
  await expect(page.getByText("Alterações não salvas")).toBeVisible();
}

async function salvar(page: Page) {
  await page.getByRole("button", { name: "Salvar página" }).click();
  await expect(page.getByText("Página salva com sucesso.")).toBeVisible();
}

test("senha errada não entra; sair encerra a sessão", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(ANA);
  await page.getByLabel("Senha", { exact: true }).fill("senha-errada-123");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/login\?estado=erro$/);

  await entrar(page);
  await expect(page.getByText(ANA)).toBeVisible();
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/grimorios");
  await expect(page).toHaveURL(/\/login$/);
});

test("o texto salvo continua na página, no Início e na busca", async ({
  page,
}) => {
  const erros: string[] = [];
  page.on("pageerror", (erro) => erros.push(erro.message));

  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);
  const texto = nome("Anotação sobre a lua");

  await escrever(page, texto);
  await salvar(page);
  await page.goto(endereco);
  await expect(editor(page)).toContainText(texto);

  await page.goto("/academia");
  await expect(
    page.getByRole("link", { name: `Continuar página: ${titulos.pagina}` })
  ).toHaveAttribute("href", endereco);

  await page.goto("/grimorios");
  await page.getByLabel("Título ou conteúdo").fill(texto);
  await page.getByRole("button", { name: "Buscar páginas" }).click();
  await expect(
    page.locator("#buscar-paginas").getByText(titulos.pagina).first()
  ).toBeVisible();

  expect(erros).toEqual([]);
});

test("duas abas: a segunda não apaga o que a primeira salvou", async ({
  page,
  context,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const outra = await context.newPage();
  await outra.goto(endereco);

  await escrever(page, "Texto da primeira aba");
  await salvar(page);

  await escrever(outra, "Texto da segunda aba");
  await outra.getByRole("button", { name: "Salvar página" }).click();
  await expect(
    outra.getByText("Esta página foi modificada em outra sessão.")
  ).toBeVisible();
  await expect(editor(outra)).toContainText("Texto da segunda aba");

  await page.goto(endereco);
  await expect(editor(page)).toContainText("Texto da primeira aba");
  await expect(editor(page)).not.toContainText("Texto da segunda aba");
});

test("uma conta não vê nem altera o que é da outra", async ({
  page,
  browser,
  request,
}) => {
  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);
  await escrever(page, "Texto particular");
  await salvar(page);

  const partes = endereco.split("/");
  const paginaId = partes[partes.length - 1];

  const contexto = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
  });
  const bia = await contexto.newPage();
  await entrar(bia, BIA);
  await bia.goto("/grimorios");
  await expect(
    bia.getByRole("heading", { name: "Meus Grimórios" })
  ).toBeVisible();
  await expect(bia.getByText(titulos.grimorio)).toHaveCount(0);

  // Grimório, caderno, capítulo e página, pelo endereço direto.
  for (const tamanho of [3, 5, 7, 9]) {
    const resposta = await bia.goto(partes.slice(0, tamanho).join("/"));
    expect(resposta?.status()).toBe(404);
  }
  await contexto.close();

  // Direto no banco: a proteção não depende só das telas.
  const url = process.env.E2E_SUPABASE_URL;
  const apikey = process.env.E2E_SUPABASE_CHAVE ?? "";
  const linhas = async (email: string, alterar = false) => {
    const sessao = await request.post(
      `${url}/auth/v1/token?grant_type=password`,
      { headers: { apikey }, data: { email, password: senha } }
    );
    const { access_token } = await sessao.json();
    const opcoes = {
      headers: {
        apikey,
        authorization: `Bearer ${access_token}`,
        prefer: "return=representation",
      },
    };
    const alvo = `${url}/rest/v1/pages?id=eq.${paginaId}&select=title`;
    const resposta = alterar
      ? await request.patch(alvo, { ...opcoes, data: { title: "Invadida" } })
      : await request.get(alvo, opcoes);
    expect(resposta.status()).toBe(200);
    return resposta.json();
  };

  expect(await linhas(BIA)).toEqual([]);
  expect(await linhas(BIA, true)).toEqual([]);
  expect(await linhas(ANA)).toEqual([{ title: titulos.pagina }]);
});

test("arquivar tira o grimório da lista e restaurar devolve", async ({
  page,
}) => {
  await entrar(page);
  const titulo = nome("Grimório");
  await criarGrimorio(page, titulo);
  const abrir = page.getByRole("link", { name: `Abrir grimório: ${titulo}` });

  await page
    .getByRole("button", { name: `Arquivar grimório: ${titulo}` })
    .click();
  await expect(page.getByText(/^Grimório arquivado\./)).toBeVisible();
  await expect(abrir).toHaveCount(0);

  await page.getByRole("link", { name: /^Grimórios arquivados/ }).click();
  await page
    .getByRole("button", { name: `Restaurar grimório: ${titulo}` })
    .click();
  await expect(page.getByText(/^Grimório restaurado/)).toBeVisible();

  await page.goto("/grimorios");
  await expect(abrir).toBeVisible();
});

test("as telas da conta cabem na largura da tela", async ({ page }) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const partes = endereco.split("/");
  const telas = [
    "/academia",
    "/grimorios",
    "/perfil",
    ...[3, 5, 7, 9].map((tamanho) => partes.slice(0, tamanho).join("/")),
  ];

  for (const tela of telas) {
    await page.goto(tela);
    await expect(page.locator("h1")).toHaveCount(1);
    const sobra = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(sobra, tela).toBeLessThanOrEqual(0);
  }
});

test("localizar e substituir mantém a formatação, desfaz e salva", async ({
  page,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  await escrever(page, "A lua nova. Outra lua no lago. ");
  await page.keyboard.press("Control+b");
  await page.keyboard.type("LUA forte");
  await salvar(page);
  const original = await editor(page).innerText();

  await editor(page).click();
  await page.keyboard.press("Control+f");
  const painel = page.getByRole("group", {
    name: "Localizar e substituir",
    exact: true,
  });
  const termo = painel.getByLabel("Localizar", { exact: true });
  const aviso = painel.getByRole("status");
  await expect(termo).toBeFocused();
  await termo.fill("lua");
  await expect(aviso).toHaveText(/de 3$/);

  // Procurar não envia o formulário nem altera a página.
  await termo.press("Enter");
  await expect(page.getByText("Alterações não salvas")).toHaveCount(0);

  await painel.getByLabel("Substituir por").fill("estrela");
  await painel.getByRole("button", { name: "Substituir", exact: true }).click();
  await expect(aviso).toHaveText(/^1 trecho substituído\. .* de 2$/);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(editor(page)).toHaveText(original.replace(/\n/g, ""));

  // A troca de todos volta com um só desfazer.
  await painel.getByRole("button", { name: "Todos" }).click();
  await expect(aviso).toContainText("3 trechos substituídos.");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(aviso).toHaveText(/de 3$/);

  await painel.getByRole("button", { name: "Todos" }).click();
  await termo.press("Escape");
  await expect(painel).toHaveCount(0);
  await salvar(page);
  await page.goto(endereco);
  await expect(editor(page)).toHaveText(
    "A estrela nova. Outra estrela no lago. estrela forte"
  );
  await expect(editor(page).locator("strong")).toHaveText("estrela forte");
});

test("organizar cadernos abre na mesma ordem da lista", async ({ page }) => {
  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);
  const grimorio = endereco.split("/").slice(0, 3).join("/");
  const segundo = nome("Caderno");

  await page.goto(grimorio);
  await page.getByRole("link", { name: "+ Novo caderno" }).click();
  await page.getByLabel("Nome do caderno").fill(segundo);
  await page.getByRole("button", { name: "Criar caderno" }).click();

  const abrir = page.getByRole("link", { name: /^Abrir caderno: / });
  await expect(abrir).toHaveCount(2);
  await expect(abrir.first()).toHaveAccessibleName(`Abrir caderno: ${segundo}`);

  await page.goto(`${grimorio}/ordenar`);
  await expect(page.locator(".arcana-ordem-titulo")).toHaveText([
    `1. ${segundo}`,
    `2. ${titulos.caderno}`,
  ]);
});
