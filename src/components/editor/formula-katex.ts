// Carregado sob demanda: página sem fórmula não baixa o KaTeX.
import katex from "katex";
import "katex/dist/katex.min.css";

import { OPCOES_KATEX } from "../../lib/editor/formula-security";

export function desenharFormula(
  latex: string,
  elemento: HTMLElement,
  emBloco: boolean
): void {
  katex.render(latex, elemento, { ...OPCOES_KATEX, displayMode: emBloco });
}
