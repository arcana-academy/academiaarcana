import type { JSONContent } from "@tiptap/core";

export const TIPOS_FORMULA: readonly unknown[] = ["inlineMath", "blockMath"];

export const LIMITES_FORMULA = {
  caracteres: 2000,
  quantidade: 300,
  // Medido: 600 mil caracteres levavam mais de 20 s para aparecer.
  caracteresPorPagina: 100000,
} as const;

/** Só exibe: sem links, imagens nem HTML vindos da fórmula. */
export const OPCOES_KATEX = {
  trust: false,
  throwOnError: true,
  // Acentos e símbolos fora do LaTeX aparecem sem aviso no console.
  strict: false,
  maxSize: 20,
  maxExpand: 1000,
} as const;

function verificarFormula(no: JSONContent): void {
  const chaves = Object.keys(no).filter(
    (chave) => !["type", "attrs", "marks"].includes(chave)
  );
  const latex: unknown = no.attrs?.latex;

  if (
    chaves.length ||
    Object.keys(no.attrs ?? {}).length !== 1 ||
    typeof latex !== "string"
  ) {
    throw new Error("Estrutura de formula invalida.");
  }

  if (!latex.trim()) {
    throw new Error("Formula vazia.");
  }

  if (latex.length > LIMITES_FORMULA.caracteres) {
    throw new Error("Formula excede o limite de caracteres.");
  }
}

/** Recebe o documento bruto: o esquema descartaria campos desconhecidos. */
export function verificarFormulasDocumento(documento: JSONContent): void {
  const pilha: JSONContent[] = [documento];
  let quantidade = 0;
  let caracteres = 0;

  while (pilha.length) {
    const no = pilha.pop()!;

    if (TIPOS_FORMULA.includes(no.type)) {
      verificarFormula(no);
      caracteres += no.attrs!.latex.length;

      if (
        ++quantidade > LIMITES_FORMULA.quantidade ||
        caracteres > LIMITES_FORMULA.caracteresPorPagina
      ) {
        throw new Error("Limite de formulas excedido.");
      }
    }

    for (const filho of no.content ?? []) {
      pilha.push(filho);
    }
  }
}
