import type { JSONContent } from "@tiptap/core";

export const LIMITES_IMAGEM = {
  bytes: 5 * 1024 * 1024,
  dimensao: 4096,
  quantidade: 20,
  larguraMinima: 10,
  larguraMaxima: 100,
  textoAlternativo: 250,
  legenda: 500,
} as const;

export const FORMATOS_IMAGEM = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export const ALINHAMENTOS_IMAGEM = [
  "left",
  "center",
  "right",
] as const;

export type AtributosImagemArcana = {
  imageId: string;
  alt: string;
  caption: string;
  widthPercent: number;
  alignment: "left" | "center" | "right";
  originalWidth: number;
  originalHeight: number;
};

const ATRIBUTOS_PERMITIDOS = [
  "imageId",
  "alt",
  "caption",
  "widthPercent",
  "alignment",
  "originalWidth",
  "originalHeight",
] as const;

export function identificadorImagemPermitido(
  valor: unknown
): valor is string {
  return typeof valor === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      valor
    );
}

export function formatoImagemPermitido(
  valor: unknown
): boolean {
  return FORMATOS_IMAGEM.some(
    (formato) => formato === valor
  );
}

function inteiroPermitido(
  valor: unknown,
  minimo: number,
  maximo: number
): valor is number {
  return typeof valor === "number" &&
    Number.isSafeInteger(valor) &&
    valor >= minimo &&
    valor <= maximo;
}

function textoPermitido(
  valor: unknown,
  limite: number
): valor is string {
  if (
    typeof valor !== "string" ||
    valor.length > limite
  ) {
    return false;
  }

  for (let i = 0; i < valor.length; i++) {
    const codigo = valor.charCodeAt(i);

    if (codigo === 0) {
      return false;
    }

    if (codigo >= 0xD800 && codigo <= 0xDBFF) {
      const seguinte = valor.charCodeAt(i + 1);

      if (!(seguinte >= 0xDC00 && seguinte <= 0xDFFF)) {
        return false;
      }

      i++;
      continue;
    }

    if (codigo >= 0xDC00 && codigo <= 0xDFFF) {
      return false;
    }
  }

  return true;
}

export function verificarAtributosImagem(
  valor: unknown
): asserts valor is AtributosImagemArcana {
  if (
    typeof valor !== "object" ||
    valor === null ||
    Array.isArray(valor)
  ) {
    throw new Error("Atributos de imagem invalidos.");
  }

  const attrs = valor as Record<string, unknown>;

  if (
    Object.keys(attrs).length !==
      ATRIBUTOS_PERMITIDOS.length ||
    ATRIBUTOS_PERMITIDOS.some(
      (chave) => !Object.hasOwn(attrs, chave)
    )
  ) {
    throw new Error("Atributos de imagem nao permitidos.");
  }

  if (!identificadorImagemPermitido(attrs.imageId)) {
    throw new Error("Identificador de imagem invalido.");
  }

  if (!textoPermitido(
    attrs.alt,
    LIMITES_IMAGEM.textoAlternativo
  )) {
    throw new Error("Texto alternativo invalido.");
  }

  if (!textoPermitido(
    attrs.caption,
    LIMITES_IMAGEM.legenda
  )) {
    throw new Error("Legenda invalida.");
  }

  if (!inteiroPermitido(
    attrs.widthPercent,
    LIMITES_IMAGEM.larguraMinima,
    LIMITES_IMAGEM.larguraMaxima
  )) {
    throw new Error("Largura de imagem invalida.");
  }

  if (!ALINHAMENTOS_IMAGEM.some(
    (item) => item === attrs.alignment
  )) {
    throw new Error("Alinhamento de imagem invalido.");
  }

  if (
    !inteiroPermitido(
      attrs.originalWidth,
      1,
      LIMITES_IMAGEM.dimensao
    ) ||
    !inteiroPermitido(
      attrs.originalHeight,
      1,
      LIMITES_IMAGEM.dimensao
    )
  ) {
    throw new Error("Dimensoes de imagem invalidas.");
  }
}

export function verificarImagensDocumento(
  documento: JSONContent
): void {
  const pilha: {
    valor: unknown;
    profundidade: number;
  }[] = [
    { valor: documento, profundidade: 0 },
  ];

  let quantidade = 0;
  let visitados = 0;

  while (pilha.length) {
    const item = pilha.pop()!;

    visitados++;

    if (
      visitados > 100000 ||
      item.profundidade > 80
    ) {
      throw new Error(
        "Complexidade do documento excedida."
      );
    }

    if (
      typeof item.valor !== "object" ||
      item.valor === null ||
      Array.isArray(item.valor)
    ) {
      throw new Error("No de documento invalido.");
    }

    const no = item.valor as Record<string, unknown>;

    if (
      typeof no.type !== "string" ||
      no.type.length === 0
    ) {
      throw new Error("Tipo de no invalido.");
    }

    if (
      no.content !== undefined &&
      !Array.isArray(no.content)
    ) {
      throw new Error("Conteudo de no invalido.");
    }

    if (
      no.marks !== undefined &&
      !Array.isArray(no.marks)
    ) {
      throw new Error("Marcacoes de no invalidas.");
    }

    if (no.type === "image") {
      quantidade++;

      if (quantidade > LIMITES_IMAGEM.quantidade) {
        throw new Error("Limite de imagens excedido.");
      }

      verificarAtributosImagem(no.attrs);

      const chavesPermitidas = ["type", "attrs"];

      if (
        Object.keys(no).some(
          (chave) => !chavesPermitidas.includes(chave)
        )
      ) {
        throw new Error("Estrutura de imagem invalida.");
      }
    }

    if (Array.isArray(no.content)) {
      if (
        visitados +
        pilha.length +
        no.content.length > 100000
      ) {
        throw new Error(
          "Complexidade do documento excedida."
        );
      }

      for (const filho of no.content) {
        pilha.push({
          valor: filho,
          profundidade: item.profundidade + 1,
        });
      }
    }
  }
}