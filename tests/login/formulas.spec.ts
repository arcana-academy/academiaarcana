import { expect, test, type Page } from "@playwright/test";

import {
  ANA,
  criarPagina,
  editor,
  entrar,
  escrever,
  salvar,
  sessaoDireta,
} from "./apoio";

const linha = (latex: string) => ({ type: "inlineMath", attrs: { latex } });
const bloco = (latex: string) => ({ type: "blockMath", attrs: { latex } });
const texto = (text: string) => ({ type: "text", text });

/** Arquivos recebidos que trazem o KaTeX. */
function observarKatex(page: Page) {
  const recebidos: string[] = [];
  page.on("response", async (resposta) => {
    if (!resposta.url().includes("/_next/static/")) return;
    const corpo = await resposta.text().catch(() => "");
    if (corpo.includes("KaTeX parse error")) recebidos.push(resposta.url());
  });
  return recebidos;
}

test("fórmulas aparecem no editor, na leitura e na busca, e sobrevivem ao salvar", async ({
  page,
  request,
}) => {
  const externos: string[] = [];
  page.on("request", (pedido) => {
    const { protocol, hostname } = new URL(pedido.url());
    if (protocol.startsWith("http") && !/^(localhost|127\.0\.0\.1)$/.test(hostname)) {
      externos.push(hostname);
    }
  });

  await entrar(page);
  const { titulos, endereco } = await criarPagina(page);

  // Sem fórmula, a página não baixa o KaTeX.
  const recebidos = observarKatex(page);
  await escrever(page, "Texto comum");
  await salvar(page);
  await page.goto(endereco);
  await expect(editor(page)).toHaveText("Texto comum");
  await page.waitForLoadState("networkidle");
  expect(recebidos).toEqual([]);

  // Gravada direto no banco isolado, para incluir uma fórmula inválida.
  const { cabecalhos } = await sessaoDireta(request, ANA);
  const paginaId = endereco.split("/").pop();
  const alvo = `${process.env.E2E_SUPABASE_URL}/rest/v1/pages?id=eq.${paginaId}&select=content`;
  const conteudo =
    "ARCANA_DOCUMENT:2:" +
    JSON.stringify({
      formato: "arcana",
      versao: 2,
      documento: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            attrs: { textAlign: null },
            content: [texto("Área "), linha("\\pi r^2"), texto(" do círculo")],
          },
          bloco("\\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}"),
          bloco(Array(60).fill("x").join("+") + "\\text{fim}"),
          bloco("\\frac{a"),
        ],
      },
    });
  const gravada = await request.patch(alvo, {
    headers: { ...cabecalhos, prefer: "return=representation" },
    data: { content: conteudo },
  });
  expect(await gravada.json()).toEqual([{ content: conteudo }]);

  const conferir = async (area: ReturnType<typeof editor>) => {
    await expect(area.locator(".arcana-formula math")).toHaveCount(3);
    await expect(area.locator(".arcana-formula mfrac")).toHaveCount(1);
    await expect(area.getByText("Fórmula inválida: \\frac{a")).toBeVisible();
    // Fórmula larga rola no próprio espaço, sem alargar a página.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
      )
    ).toBeLessThanOrEqual(0);
  };

  await page.goto(endereco);
  await conferir(editor(page));
  expect(recebidos.length).toBeGreaterThan(0);

  // Editar ao lado da fórmula e desfazer não a altera.
  await editor(page).getByText("do círculo").click();
  await page.keyboard.press("End");
  await page.keyboard.type(" novo");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await conferir(editor(page));
  await page.keyboard.type("!");
  await salvar(page);

  const [{ content: salvo }] = await (
    await request.get(alvo, { headers: cabecalhos })
  ).json();
  const formulas = (valor: string) => valor.match(/"latex":"[^"]*"/g);
  expect(formulas(salvo)).toEqual(formulas(conteudo));

  await page.goto(`${endereco.split("/paginas/")[0]}/ler`);
  await conferir(page.getByLabel(`Conteúdo da página: ${titulos.pagina}`));

  // No papel não há rolagem: a fórmula larga quebra em linhas.
  await page.emulateMedia({ media: "print" });
  expect(
    await page
      .locator(".arcana-formula")
      .evaluateAll((lista) =>
        lista.map((item) => item.scrollWidth - item.clientWidth)
      )
  ).toEqual([0, 0, 0, 0]);
  await page.emulateMedia({ media: "screen" });

  await page.goto("/grimorios");
  await page.getByLabel("Título ou conteúdo").fill("\\frac{n(n+1)");
  await page.getByRole("button", { name: "Buscar páginas" }).click();
  await expect(page.locator("mark").first()).toHaveText("\\frac{n(n+1)");

  expect(externos).toEqual([]);
});

test("inserir, corrigir, mover e remover fórmulas pela janela", async ({
  page,
  isMobile,
}) => {
  await entrar(page);
  const { endereco } = await criarPagina(page);
  const formulas = editor(page).locator(".arcana-formula");
  const inserir = page.getByRole("button", { name: "Inserir fórmula" });
  const janela = page.getByRole("dialog");
  const campo = janela.getByLabel("Fórmula em LaTeX");
  const aviso = janela.getByRole("alert");

  await escrever(page, "Custa R$ 5 e $$x$$. Área: ");
  await expect(formulas).toHaveCount(0);

  // Vazia ou com erro não entra; Esc fecha e devolve o foco ao texto.
  await inserir.click();
  await expect(janela).toHaveAccessibleName("Inserir fórmula");
  await expect(campo).toBeFocused();
  await campo.press("Enter");
  await expect(aviso).toHaveText("Escreva a fórmula antes de gravar.");
  await campo.fill("\\frac{a");
  await expect(janela.getByText("Fórmula incompleta ou com erro.")).toBeVisible();
  await janela.getByRole("button", { name: "Inserir" }).click();
  await expect(aviso).toHaveText("Corrija a fórmula antes de gravar.");
  await campo.press("Escape");
  await expect(janela).toHaveCount(0);
  await expect(editor(page)).toBeFocused();
  await expect(formulas).toHaveCount(0);

  // Os botões completam o que está escrito.
  await inserir.click();
  await janela.getByRole("button", { name: "Pi", exact: true }).click();
  await page.keyboard.type("r");
  await janela.getByRole("button", { name: "Potência" }).click();
  await page.keyboard.type("2");
  await expect(campo).toHaveValue("\\pi r^{2}");
  await expect(janela.locator(".arcana-formula-previa math")).toHaveCount(1);
  expect(
    await janela.evaluate((item) => item.scrollWidth - item.clientWidth)
  ).toBeLessThanOrEqual(0);
  await campo.press("Enter");
  await expect(janela).toHaveCount(0);
  await expect(formulas.locator("math")).toHaveCount(1);
  await page.keyboard.type(" fim");
  await expect(page.getByText("Página salva com sucesso.")).toHaveCount(0);

  // Tocar abre para corrigir e pôr em linha própria.
  await formulas.click();
  await expect(janela).toHaveAccessibleName("Editar fórmula");
  await expect(campo).toHaveValue("\\pi r^{2}");
  await campo.fill("\\pi r^{3}");
  await janela.getByLabel("Em linha própria").check();
  await janela.getByRole("button", { name: "Gravar" }).click();
  await expect(editor(page).locator(".arcana-formula-bloco math")).toHaveCount(1);
  await expect(formulas).toHaveCount(1);
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(editor(page).locator(".arcana-formula-linha")).toHaveCount(1);
  await page.getByRole("button", { name: "Refazer" }).click();
  await expect(editor(page).locator(".arcana-formula-bloco")).toHaveCount(1);

  await salvar(page);
  await page.goto(endereco);
  await expect(formulas.locator("annotation")).toHaveText("\\pi r^{3}");
  await expect(editor(page)).toContainText("Custa R$ 5 e $$x$$. Área:");
  await expect(editor(page)).toContainText("fim");

  // Cancelar deixa o cursor depois da fórmula: digitar não a apaga.
  await formulas.click();
  await campo.press("Escape");
  await page.keyboard.type("Z");
  await expect(formulas).toHaveCount(1);
  await page.keyboard.press("Backspace");

  // Só com o teclado: a seta seleciona a fórmula e Enter abre a janela.
  // No Android, o editor não recebe o Enter como tecla; ali basta tocar.
  await page.keyboard.press("ArrowLeft");
  if (!isMobile) {
    await page.keyboard.press("Enter");
    await expect(janela).toHaveAccessibleName("Editar fórmula");
    await campo.press("Escape");
    await page.keyboard.press("ArrowLeft");
  }

  // Recortar e colar mantém a fórmula.
  await page.keyboard.press("ControlOrMeta+x");
  await expect(formulas).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+v");
  await expect(formulas.locator("annotation")).toHaveText("\\pi r^{3}");

  await formulas.click();
  await janela.getByRole("button", { name: "Remover" }).click();
  await expect(formulas).toHaveCount(0);
  await salvar(page);

  // Dentro de um bloco de código a fórmula não cabe.
  await page.getByRole("button", { name: "Bloco de código" }).click();
  await expect(inserir).toBeDisabled();
});
