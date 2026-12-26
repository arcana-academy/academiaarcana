import { readFile } from "node:fs/promises";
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

test("a cópia com imagens leva os arquivos idênticos, ou não é criada", async ({
  page,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const guardada = await gerarImagem(page, "image/png", "#5b3a6e");
  const nova = await gerarImagem(page, "image/webp", "#c9a227");
  const botao = page.getByRole("button", { name: "Baixar cópia com imagens" });
  await expect(botao).toHaveCount(0);

  await inserir(page, guardada);
  await salvar(page);
  await page.goto(endereco);
  await enderecoGuardado(page);
  // A segunda só existe neste navegador: ainda não foi salva.
  await inserir(page, nova);

  const baixado = page.waitForEvent("download");
  await botao.click();
  const download = await baixado;
  expect(download.suggestedFilename()).toMatch(/^arcana-.+-backup\.arcana$/);
  await expect(page.getByText("Cópia criada com o texto e 2 imagens")).toBeVisible();

  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 8).toString()).toBe("ARCANAB1");
  let posicao = 12 + bytes.readUInt32BE(8);
  const { imagens: entradas } = JSON.parse(
    bytes.subarray(12, posicao).toString()
  ) as { imagens: { bytes: number }[] };
  const arquivos = entradas.map((entrada) => {
    const inicio = posicao;
    posicao += entrada.bytes;
    return bytes.subarray(inicio, posicao).toString("base64");
  });
  expect(posicao).toBe(bytes.length);
  expect(arquivos.sort()).toEqual(
    [guardada, nova].map(({ buffer }) => buffer.toString("base64")).sort()
  );

  // Sem uma das imagens, nada é baixado.
  await page.route("**/grimorios/imagens/**", (rota) =>
    rota.fulfill({ status: 404 })
  );
  let baixou = false;
  page.on("download", () => (baixou = true));
  await botao.click();
  await expect(
    page.getByText("A cópia não foi criada e a página continua aberta.")
  ).toBeVisible();
  expect(baixou).toBe(false);
});

test("a cópia com imagens volta ao editor e pode ser salva", async ({ page }) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const guardada = await gerarImagem(page, "image/png", "#5b3a6e");
  const nova = await gerarImagem(page, "image/webp", "#c9a227");
  await inserir(page, guardada);
  await salvar(page);

  // A cópia só volta enquanto a página não é salva outra vez.
  await page.route("**/grimorios/salvar-pagina", (rota) => rota.abort());
  await inserir(page, nova);

  const baixado = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar cópia com imagens" }).click();
  const copia = {
    name: "copia.arcana",
    mimeType: "application/octet-stream",
    buffer: await readFile(await (await baixado).path()),
  };
  const recuperar = async (arquivo: Arquivo) => {
    const escolha = page.waitForEvent("filechooser");
    await page
      .getByRole("button", { name: "Recuperar cópia de segurança" })
      .click();
    await (await escolha).setFiles(arquivo);
  };

  // Sair sem salvar perde a segunda imagem, que só existia no navegador.
  page.once("dialog", (aviso) => aviso.accept());
  await page.goto(endereco);
  await page.unroute("**/grimorios/salvar-pagina");
  await expect(imagens(page)).toHaveCount(1);

  // Alterada: recusada, e a página fica como estava.
  const alterada = Buffer.from(copia.buffer);
  alterada[alterada.length - 20] ^= 1;
  await recuperar({ ...copia, buffer: alterada });
  await expect(page.getByText("danificada ou foi alterada")).toBeVisible();
  await expect(imagens(page)).toHaveCount(1);

  // Desistir na confirmação também não muda nada.
  page.once("dialog", (aviso) => aviso.dismiss());
  await recuperar(copia);
  await expect(
    page.getByRole("button", { name: "Recuperar cópia de segurança" })
  ).toBeEnabled();
  await expect(imagens(page)).toHaveCount(1);

  let pergunta = "";
  page.once("dialog", (aviso) => {
    pergunta = aviso.message();
    return aviso.accept();
  });
  await recuperar(copia);
  await expect(page.getByText("Cópia recuperada no editor.")).toBeVisible();
  expect(pergunta).toContain("Imagens: 2");
  await expect(imagens(page)).toHaveCount(2);
  await expect(page.getByText("Alterações não salvas")).toBeVisible();

  await salvar(page);
  await page.goto(endereco);
  const vistas = [];
  for (const indice of [0, 1]) {
    const resposta = await page.request.get(await enderecoGuardado(page, indice));
    vistas.push((await resposta.body()).toString("base64"));
  }
  expect(vistas.sort()).toEqual(
    [guardada, nova].map(({ buffer }) => buffer.toString("base64")).sort()
  );
});

test("o caderno inteiro é baixado, e cada página dele volta ao editor", async ({
  page,
}) => {
  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);
  await inserir(page, await gerarImagem(page, "image/png", "#5b3a6e"));
  await salvar(page);

  const caderno = endereco.split("/capitulos/")[0];
  const copia = `/grimorios/copia/${caderno.split("/").pop()}`;
  const paginaId = endereco.split("/").pop();
  const botao = page.getByRole("button", { name: "Baixar caderno completo" });

  await page.goto(caderno);
  const baixado = page.waitForEvent("download");
  await botao.click();
  const download = await baixado;
  expect(download.suggestedFilename()).toMatch(/^arcana-.+-caderno\.zip$/);
  await expect(
    page.getByText("Cópia criada com 1 página e 1 imagem.")
  ).toBeVisible();

  // Sem compactação, a página aparece inteira dentro do ZIP.
  const zip = await readFile(await download.path());
  expect(zip.includes(JSON.stringify(titulos.capitulo))).toBe(true);
  const nome = /01-[a-z0-9-]+\/01-[a-z0-9-]+\.arcana/.exec(
    zip.toString("latin1")
  )![0];
  const local = zip.indexOf(Buffer.concat([
    Buffer.from([nome.length, 0, 0, 0]),
    Buffer.from(nome),
  ]));
  const inicio = local + 4 + nome.length;
  const arcana = zip.subarray(inicio, inicio + zip.readUInt32LE(local - 4));
  expect(arcana.subarray(0, 8).toString()).toBe("ARCANAB1");

  await page.goto(endereco);
  await expect(imagens(page)).toHaveCount(1);
  page.once("dialog", (aviso) => aviso.accept());
  const escolha = page.waitForEvent("filechooser");
  await page
    .getByRole("button", { name: "Recuperar cópia de segurança" })
    .click();
  await (await escolha).setFiles({
    name: "pagina.arcana",
    mimeType: "application/octet-stream",
    buffer: arcana,
  });
  await expect(page.getByText("Cópia recuperada no editor.")).toBeVisible();

  // Sem uma das imagens, nada é baixado.
  page.once("dialog", (aviso) => aviso.accept());
  await page.goto(caderno);
  await page.route("**/grimorios/imagens/**", (rota) =>
    rota.fulfill({ status: 404 })
  );
  let baixou = false;
  page.on("download", () => (baixou = true));
  await botao.click();
  await expect(
    page.getByText("A cópia não foi criada e o caderno continua como estava.")
  ).toBeVisible();
  expect(baixou).toBe(false);

  // Nem outra pessoa, nem quem não entrou, lê o caderno.
  const enderecos = [copia, `${copia}?pagina=${paginaId}`];
  for (const alvo of enderecos) {
    expect((await page.request.get(alvo)).status()).toBe(200);
  }
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL(/\/login/);
  for (const alvo of enderecos) {
    expect((await page.request.get(alvo)).status()).toBe(401);
  }
  await entrar(page, BIA);
  for (const alvo of enderecos) {
    expect((await page.request.get(alvo)).status()).toBe(404);
  }
});

test("a cópia do caderno volta como caderno novo, e continua após uma queda", async ({
  page,
}) => {
  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);
  const original = await gerarImagem(page, "image/png", "#5b3a6e");
  await escrever(page, "Raiz de mandrágora");
  await inserir(page, original);
  await salvar(page);

  // Um segundo capítulo, vazio, para conferir a ordem.
  const [caderno, capituloId] = endereco.split("/capitulos/");
  const grimorio = caderno.split("/cadernos/")[0];
  await page.goto(caderno);
  const segundo = titulos.capitulo + " B";
  await page.getByLabel("Nome do capítulo").fill(segundo);
  await page.getByRole("button", { name: "Criar capítulo" }).click();
  await expect(page.getByText("Capítulo criado com sucesso.")).toBeVisible();

  const baixado = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar caderno completo" }).click();
  const copia = {
    name: "caderno.zip",
    mimeType: "application/zip",
    buffer: await readFile(await (await baixado).path()),
  };

  await page.goto(grimorio);
  const campo = page.getByLabel("Arquivo da cópia do caderno");
  const abrir = page.getByRole("link", { name: /^Abrir caderno: / });
  await expect(abrir).toHaveCount(1);

  // Alterada ou recusada na pergunta: nada é criado.
  const alterada = Buffer.from(copia.buffer);
  alterada[alterada.length >> 1] ^= 1;
  await campo.setInputFiles({ ...copia, buffer: alterada });
  await expect(page.getByText("Nada foi criado.")).toBeVisible();
  let pergunta = "";
  page.once("dialog", (aviso) => {
    pergunta = aviso.message();
    return aviso.dismiss();
  });
  await campo.setInputFiles(copia);
  await expect.poll(() => pergunta).toContain("2 capítulos, 1 página e 1 imagem");
  await page.reload();
  await expect(abrir).toHaveCount(1);

  // A internet cai no envio da imagem; depois a pessoa continua.
  await page.route("**/grimorios/imagens/**", (rota) => rota.abort());
  page.once("dialog", (aviso) => aviso.accept());
  await campo.setInputFiles(copia);
  await expect(
    page.getByText("Você pode continuar de onde parou.")
  ).toBeVisible();
  await page.unroute("**/grimorios/imagens/**");
  await page.getByRole("button", { name: "Continuar recuperação" }).click();
  await expect(
    page.getByText("Caderno recuperado com 1 página e 1 imagem.")
  ).toBeVisible();

  // Só um caderno a mais, ao lado do original.
  await expect(abrir).toHaveCount(2);
  await expect(
    page.getByRole("link", { name: `Abrir caderno: ${titulos.caderno}`, exact: true })
  ).toBeVisible();
  await page.getByRole("link", { name: "Abrir caderno recuperado" }).click();
  await expect(
    page.getByRole("heading", { name: `${titulos.caderno} (recuperado)` })
  ).toBeVisible();
  const novo = new URL(page.url()).pathname;
  expect(novo).not.toBe(caderno);
  await expect(
    page.getByRole("link", { name: /^Abrir capítulo: / })
  ).toHaveText(["Abrir capítulo", "Abrir capítulo"]);
  await expect(page.locator("#lista-capitulos h3")).toHaveText([
    titulos.capitulo,
    segundo,
  ]);

  await page
    .getByRole("link", { name: `Abrir capítulo: ${titulos.capitulo}`, exact: true })
    .click();
  await page
    .getByRole("link", { name: `Abrir página: ${titulos.pagina}` })
    .click();
  await expect(editor(page)).toContainText("Raiz de mandrágora");
  const src = await enderecoGuardado(page);
  expect(src).not.toContain(capituloId.split("/").pop()!);
  expect(
    (await (await page.request.get(src)).body()).equals(original.buffer)
  ).toBe(true);

  // Outra conta não grava aqui, e pedido inválido é recusado.
  const pedir = (dados: object) =>
    page.request.put("/grimorios/recuperar-caderno", { data: dados });
  const pedido = {
    etapa: "caderno",
    grimorioId: grimorio.split("/").pop(),
    titulo: "Intruso",
    descricao: "",
    imagens: 0,
  };
  expect((await pedir({ ...pedido, titulo: "x" })).status()).toBe(400);
  expect((await pedir({ etapa: "apagar" })).status()).toBe(400);
  const cheio = await pedir({ ...pedido, imagens: 200 });
  expect(cheio.status()).toBe(409);

  // Resposta perdida: repetir devolve o mesmo item, e o arquivado continua.
  const repetir = async (dados: object) => {
    const [um, dois] = [await pedir(dados), await pedir(dados)];
    const { id } = await um.json();
    expect((await dois.json()).id).toBe(id);
    return id as string;
  };
  const { id: cadernoId } = await (
    await pedir({ ...pedido, titulo: "T".repeat(120) })
  ).json();
  const comum = { posicao: 0, arquivado: true };
  const capituloNovo = await repetir({
    ...comum, etapa: "capitulo", cadernoId, titulo: "Antigo",
  });
  await repetir({
    ...comum, etapa: "pagina", capituloId: capituloNovo, titulo: "Velha",
  });
  await page.goto(`${grimorio}/cadernos/${cadernoId}/arquivados`);
  await expect(page.getByText("(recuperação incompleta)").first()).toBeAttached();
  await expect(page.locator("article h3")).toHaveText(["Antigo"]);
  await page.goto(
    `${grimorio}/cadernos/${cadernoId}/capitulos/${capituloNovo}/arquivadas`
  );
  await expect(page.locator("article h3")).toHaveText(["Velha"]);
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await expect(page).toHaveURL(/\/login/);
  expect((await pedir(pedido)).status()).toBe(401);
  await entrar(page, BIA);
  expect((await pedir(pedido)).status()).toBe(404);
  const alheio = {
    cadernoId: caderno.split("/").pop(),
    titulo: "Intruso",
    posicao: 0,
    arquivado: false,
  };
  expect((await pedir({ ...alheio, etapa: "capitulo" })).status()).toBe(502);
  expect(
    (await pedir({ ...alheio, etapa: "concluir", ordem: [] })).status()
  ).toBe(502);
});
