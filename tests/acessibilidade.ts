import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// Meta do projeto: WCAG 2.2, nível AA.
const NIVEIS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * Procura na tela aberta os problemas de acessibilidade que uma ferramenta
 * consegue achar. Não substitui teclado, leitor de tela nem conformidade WCAG,
 * e não mede o contraste de texto sobre fundo em degradê.
 */
export async function verificarAcessibilidade(page: Page, tela: string) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(NIVEIS)
    .analyze();

  const problemas = violations.flatMap(({ id, nodes }) =>
    nodes.map(({ target }) => `${id}: ${target.join(" ")}`)
  );

  expect.soft(problemas, `Acessibilidade em ${tela}`).toEqual([]);
}
