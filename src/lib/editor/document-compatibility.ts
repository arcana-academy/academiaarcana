import type { JSONContent } from "@tiptap/core";

function objeto(
  valor: unknown
): valor is Record<string, unknown> {
  return typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor);
}

function verificarAtributos(
  valor: Record<string, unknown>
): void {
  if (
    Object.hasOwn(valor, "attrs") &&
    !objeto(valor.attrs)
  ) {
    throw new Error("Estrutura de atributos invalida.");
  }
}

export function completarAtributosCompativeis(
  documento: JSONContent
): JSONContent {
  if (!objeto(documento)) {
    throw new Error("Estrutura de documento invalida.");
  }

  verificarAtributos(documento);

  const copia: JSONContent = {
    ...documento,
  };

  if (
    copia.type === "paragraph" ||
    copia.type === "heading"
  ) {
    copia.attrs = {
      textAlign: null,
      ...copia.attrs,
    };
  }

  if (Object.hasOwn(copia, "marks")) {
    if (!Array.isArray(copia.marks)) {
      throw new Error("Estrutura de marcas invalida.");
    }

    copia.marks = copia.marks.map((marca) => {
      if (!objeto(marca)) {
        throw new Error("Marca invalida.");
      }

      verificarAtributos(marca);

      if (marca.type === "highlight") {
        return {
          ...marca,
          attrs: {
            color: null,
            ...marca.attrs,
          },
        };
      }

      if (marca.type === "textStyle") {
        return {
          ...marca,
          attrs: {
            color: null,
            fontFamily: null,
            fontSize: null,
            ...marca.attrs,
          },
        };
      }

      return marca;
    });
  }

  if (Object.hasOwn(copia, "content")) {
    if (!Array.isArray(copia.content)) {
      throw new Error("Estrutura de conteudo invalida.");
    }

    copia.content = copia.content.map(
      completarAtributosCompativeis
    );
  }

  return copia;
}