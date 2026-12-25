import { expect, test, type Page } from "@playwright/test";

import {
  ANA,
  BIA,
  criarPagina,
  editor,
  entrar,
  escrever,
  salvar,
  sessaoDireta,
} from "./apoio";

const LARGURA = 320;
const ALTURA = 200;

/** Imagem de verdade, feita pelo próprio navegador. */
async function gerarImagem(page: Page, formato: string, cor: string) {
  const dados = await page.evaluate(
    ([tipo, preenchimento, largura, altura]) => {
      const tela = document.createElement("canvas");
      tela.width = largura;
      tela.height = altura;
      const pincel = tela.getContext("2d")!;
      pincel.fillStyle = preenchimento;
      pincel.fillRect(0, 0, largura, altura);
      return tela.toDataURL(tipo);
    },
    [formato, cor, LARGURA, ALTURA] as const
  );
  const [cabecalho, base64] = dados.split(",");
  expect(cabecalho).toBe(`data:${formato};base64`);

  return {
    name: `imagem.${formato.split("/")[1]}`,
    mimeType: formato,
    buffer: Buffer.from(base64, "base64"),
  };
}

type Arquivo = Awaited<ReturnType<typeof gerarImagem>>;

function escolherArquivo(page: Page, arquivo: Arquivo) {
  return page.getByLabel("Selecionar imagem local").setInputFiles(arquivo);
}

async function inserir(page: Page, arquivo: Arquivo) {
  await escolherArquivo(page, arquivo);
  await expect(
    page.getByText("Imagem inserida. Ela será guardada ao salvar a página.")
  ).toBeVisible();
}

function imagens(page: Page) {
  return page.locator("img.arcana-image-preview");
}

/** Confere que a imagem veio do servidor e apareceu; devolve o endereço. */
async function enderecoGuardado(page: Page, indice = 0) {
  const imagem = imagens(page).nth(indice);
  await imagem.scrollIntoViewIfNeeded();
  await expect(imagem).toHaveAttribute("src", /^\/grimorios\/imagens\//);
  await expect
    .poll(() => imagem.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(LARGURA);
  return (await imagem.getAttribute("src"))!;
}

test("PNG, JPEG e WebP salvos reabrem iguais, no editor e na leitura", async ({
  page,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const arquivos = [
    await gerarImagem(page, "image/png", "#5b3a6e"),
    await gerarImagem(page, "image/jpeg", "#c9a227"),
    await gerarImagem(page, "image/webp", "#b9a3d0"),
  ];

  for (const [indice, arquivo] of arquivos.entries()) {
    // Inserir com outra imagem selecionada não a substitui.
    if (indice === 2) await imagens(page).nth(1).click();
    await inserir(page, arquivo);
    await expect(imagens(page)).toHaveCount(indice + 1);

    // Digitar logo depois de inserir não apaga a imagem.
    await editor(page).press("a");
    await page.keyboard.type(`nota ${indice}`);
    await expect(editor(page)).toContainText(`anota ${indice}`);
    await expect(imagens(page)).toHaveCount(indice + 1);
  }
  await salvar(page);

  await page.goto(endereco);
  await expect(imagens(page)).toHaveCount(3);

  const enderecos: string[] = [];
  for (const [indice, arquivo] of arquivos.entries()) {
    const src = await enderecoGuardado(page, indice);
    enderecos.push(src);

    const resposta = await page.request.get(src);
    expect(resposta.status()).toBe(200);
    expect(resposta.headers()["content-type"]).toBe(arquivo.mimeType);
    expect(resposta.headers()["cache-control"]).toContain("no-store");
    // A regra da imagem é mais rígida que a das páginas e precisa valer.
    expect(resposta.headers()["content-security-policy"]).toBe(
      "default-src 'none'; sandbox"
    );
    expect((await resposta.body()).equals(arquivo.buffer)).toBe(true);
  }
  expect(new Set(enderecos).size).toBe(3);

  await page.goto(`${endereco.split("/paginas/")[0]}/ler`);
  await expect(imagens(page)).toHaveCount(3);
  for (const indice of enderecos.keys()) {
    expect(await enderecoGuardado(page, indice)).toBe(enderecos[indice]);
  }
});

test("arquivo falso ou grande demais é recusado na tela e no servidor", async ({
  page,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const falso = {
    name: "falsa.png",
    mimeType: "image/png",
    buffer: Buffer.from("isto não é uma imagem"),
  };

  await escolherArquivo(page, falso);
  const aviso = page.locator(".arcana-image-message.is-error");
  await expect(aviso).toBeVisible();

  await escolherArquivo(page, {
    ...falso,
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  await expect(aviso).toHaveText("Selecione uma imagem válida de até 5 MiB.");
  await expect(imagens(page)).toHaveCount(0);

  // Sem passar pela tela, o servidor também recusa e não guarda nada.
  const paginaId = endereco.split("/").at(-1);
  const alvo = `/grimorios/imagens/${paginaId}/${crypto.randomUUID()}`;
  const enviar = async (data: Buffer) =>
    (
      await page.request.put(alvo, {
        headers: { "content-type": "image/png" },
        data,
      })
    ).status();

  expect(await enviar(falso.buffer)).toBe(422);
  expect(await enviar(Buffer.alloc(5 * 1024 * 1024 + 1))).toBe(413);
  expect((await page.request.get(alvo)).status()).toBe(404);
});

test("falha no envio não perde o texto nem a imagem", async ({ page }) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  await escrever(page, "Texto que acompanha a imagem");
  await inserir(page, await gerarImagem(page, "image/png", "#5b3a6e"));

  await page.route("**/grimorios/imagens/**", (rota) => rota.abort());
  await page.getByRole("button", { name: "Salvar página" }).click();
  await expect(
    page.getByText("A página não foi salva e suas alterações continuam abertas.")
  ).toBeVisible();
  await expect(editor(page)).toContainText("Texto que acompanha a imagem");
  await expect(imagens(page)).toHaveCount(1);

  await page.unroute("**/grimorios/imagens/**");
  await salvar(page);
  await page.goto(endereco);
  await expect(editor(page)).toContainText("Texto que acompanha a imagem");
  await enderecoGuardado(page);
});

test("a imagem é particular e não pode ser trocada nem apagada", async ({
  page,
  browser,
  request,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const original = await gerarImagem(page, "image/png", "#5b3a6e");
  const outra = await gerarImagem(page, "image/png", "#c9a227");
  await inserir(page, original);
  await salvar(page);
  await page.goto(endereco);
  const src = await enderecoGuardado(page);
  const [paginaId, imagemId] = src.split("/").slice(-2);

  // Pelo aplicativo: sem login, e com a outra conta.
  const png = { "content-type": "image/png" };
  const contexto = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
  });
  expect((await contexto.request.get(src)).status()).toBe(401);
  await entrar(await contexto.newPage(), BIA);
  expect((await contexto.request.get(src)).status()).toBe(404);
  const envio = { headers: png, data: outra.buffer };
  expect((await contexto.request.put(src, envio)).status()).toBe(404);
  await contexto.close();

  // A própria dona também não troca uma imagem já guardada.
  expect((await page.request.put(src, envio)).status()).toBe(409);

  // Direto no armazenamento: a proteção não depende só do aplicativo.
  const ana = await sessaoDireta(request, ANA);
  const bia = await sessaoDireta(request, BIA);
  const pasta = `${process.env.E2E_SUPABASE_URL}/storage/v1/object`;
  const arquivo = `page-images/${ana.contaId}/${paginaId}/${imagemId}`;
  const ler = (cabecalhos: Record<string, string>) =>
    request.get(`${pasta}/authenticated/${arquivo}`, { headers: cabecalhos });

  expect((await ler(ana.cabecalhos)).status()).toBe(200);
  expect((await ler(bia.cabecalhos)).ok()).toBe(false);
  expect((await request.get(`${pasta}/public/${arquivo}`)).ok()).toBe(false);

  const nova = arquivo.replace(imagemId, crypto.randomUUID());
  const invasao = await request.post(`${pasta}/${nova}`, {
    headers: { ...bia.cabecalhos, ...png },
    data: outra.buffer,
  });
  expect(invasao.ok()).toBe(false);

  for (const { cabecalhos } of [ana, bia]) {
    await request.put(`${pasta}/${arquivo}`, {
      headers: { ...cabecalhos, ...png },
      data: outra.buffer,
    });
    await request.delete(`${pasta}/${arquivo}`, { headers: cabecalhos });
  }
  const depois = await page.request.get(src);
  expect(depois.status()).toBe(200);
  expect((await depois.body()).equals(original.buffer)).toBe(true);
});
