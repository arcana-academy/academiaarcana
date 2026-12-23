import type { JSONContent } from "@tiptap/core";

const MARCADORES: Record<string, string> = {
  bold: "**",
  italic: "*",
  underline: "__",
  strike: "~~",
  highlight: "==",
};

function erro(mensagem: string): never {
  throw new Error(mensagem);
}

function serializarTexto(no: JSONContent): string {
  if (no.type !== "text") {
    return erro("Elemento de texto nao suportado.");
  }

  const texto = no.text ?? "";
  const marcas = no.marks ?? [];

  if (marcas.length > 1) {
    return erro("Formatacoes combinadas exigem suporte adicional.");
  }

  if (!marcas.length) {
    return texto;
  }

  if (
    marcas[0].type === "textStyle" ||
    (
      marcas[0].type === "highlight" &&
      marcas[0].attrs?.color !== undefined &&
      marcas[0].attrs?.color !== null
    )
  ) {
    return erro("Cores exigem formato V2.");
  }

  const marcador = MARCADORES[marcas[0].type];

  if (!marcador) {
    return erro("Formatacao nao suportada.");
  }

  return marcador + texto + marcador;
}

function serializarTrechos(no: JSONContent): string {
  if (
    no.attrs?.textAlign !== undefined &&
    no.attrs?.textAlign !== null
  ) {
    return erro("Alinhamento exige formato V2.");
  }
  return (no.content ?? [])
    .map(serializarTexto)
    .join("");
}

function serializarItem(no: JSONContent): string {
  const filhos = no.content ?? [];

  if (
    filhos.length !== 1 ||
    filhos[0].type !== "paragraph"
  ) {
    return erro("Item de lista complexo nao suportado.");
  }

  return serializarTrechos(filhos[0]);
}

function serializarBloco(no: JSONContent): string {
  switch (no.type) {
    case "paragraph":
      return serializarTrechos(no);

    case "heading": {
      const nivel = Number(no.attrs?.level);

      if (![2, 3, 4].includes(nivel)) {
        return erro("Nivel de titulo nao suportado.");
      }

      return "#".repeat(nivel - 1)
        + " "
        + serializarTrechos(no);
    }

    case "bulletList":
      return (no.content ?? [])
        .map((item) => "- " + serializarItem(item))
        .join("\n");

    case "orderedList": {
      const inicio = Number(no.attrs?.start ?? 1);

      if (!Number.isSafeInteger(inicio) || inicio < 0) {
        return erro("Numeracao invalida.");
      }

      return (no.content ?? [])
        .map((item, indice) =>
          (inicio + indice)
          + ". "
          + serializarItem(item)
        )
        .join("\n");
    }

    case "taskList":
      return (no.content ?? [])
        .map((item) =>
          (item.attrs?.checked ? "- [x] " : "- [ ] ")
          + serializarItem(item)
        )
        .join("\n");

    case "blockquote":
      return (no.content ?? [])
        .map((filho) => {
          if (filho.type !== "paragraph") {
            return erro("Citacao complexa nao suportada.");
          }

          return "> " + serializarTrechos(filho);
        })
        .join("\n");

    case "horizontalRule":
      return "---";

    case "codeBlock": {
      const texto = (no.content ?? [])
        .map((filho) => {
          if (filho.type !== "text" || filho.marks?.length) {
            return erro("Bloco de codigo invalido.");
          }

          return filho.text ?? "";
        })
        .join("");

      if (texto.split("\n").some((linha) => linha.trim() === "```")) {
        return erro("Delimitador de codigo ambiguo.");
      }

      return "```\n" + texto + "\n```";
    }

    default:
      return erro("Bloco nao suportado: " + no.type);
  }
}

export function serializarDocumento(
  documento: JSONContent
): string {
  if (documento.type !== "doc") {
    return erro("Documento invalido.");
  }

  const resultado = (documento.content ?? [])
    .map(serializarBloco)
    .join("\n");

  if (resultado.length > 1000000) {
    return erro("Limite de caracteres excedido.");
  }

  return resultado;
}