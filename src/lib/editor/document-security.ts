import { verificarImagensDocumento } from "./image-security";
import { verificarTabelasDocumento } from "./table-security";
import {
  fontePermitida,
  tamanhoPermitido,
} from "./editor-typography";

import {
  corTextoPermitida,
  corDestaquePermitida,
} from "./editor-palette";

import { enderecoPermitido } from "./link";

import type { JSONContent } from "@tiptap/core";

export function verificarCaracteres(texto: string): void {
  for (let i = 0; i < texto.length; i++) {
    const codigo = texto.charCodeAt(i);

    if (codigo === 0) {
      throw new Error("Caractere NUL nao permitido.");
    }

    if (codigo >= 0xD800 && codigo <= 0xDBFF) {
      const seguinte = texto.charCodeAt(i + 1);

      if (!(seguinte >= 0xDC00 && seguinte <= 0xDFFF)) {
        throw new Error("Sequencia Unicode invalida.");
      }

      i++;
      continue;
    }

    if (codigo >= 0xDC00 && codigo <= 0xDFFF) {
      throw new Error("Sequencia Unicode invalida.");
    }
  }
}

export function verificarAtributosDocumento(
  documento: JSONContent
): void {
  verificarTabelasDocumento(documento);
  verificarImagensDocumento(documento);

  const pilha: JSONContent[] = [documento];

  while (pilha.length) {
    const no = pilha.pop()!;
    const attrs = no.attrs ?? {};

    if (typeof no.text === "string") {
      verificarCaracteres(no.text);
    }

    if (
      no.type === "paragraph" ||
      no.type === "heading"
    ) {
      const alinhamento = attrs.textAlign;

      if (
        alinhamento !== null &&
        !["left", "center", "right", "justify"].includes(
          alinhamento
        )
      ) {
        throw new Error("Alinhamento de texto invalido.");
      }
    }

    for (const marca of no.marks ?? []) {
      const cor = marca.attrs?.color;

      if (marca.type === "textStyle") {
        const fonte = marca.attrs?.fontFamily;
        const tamanho = marca.attrs?.fontSize;

        if (cor !== null && !corTextoPermitida(cor)) {
          throw new Error("Cor de texto invalida.");
        }

        if (fonte !== null && !fontePermitida(fonte)) {
          throw new Error("Fonte de texto invalida.");
        }

        if (
          tamanho !== null &&
          !tamanhoPermitido(tamanho)
        ) {
          throw new Error("Tamanho de texto invalido.");
        }

        if (
          cor === null &&
          fonte === null &&
          tamanho === null
        ) {
          throw new Error("Estilo de texto vazio.");
        }
      }

      if (marca.type === "link" && !enderecoPermitido(marca.attrs?.href)) {
        throw new Error("Endereco de link invalido.");
      }

      if (
        marca.type === "highlight" &&
        cor !== null &&
        !corDestaquePermitida(cor)
      ) {
        throw new Error("Cor de destaque invalida.");
      }
    }

    switch (no.type) {
      case "heading":
        if (![2, 3, 4].includes(attrs.level)) {
          throw new Error("Nivel de titulo nao permitido.");
        }
        break;

      case "orderedList":
        if (
          !Number.isSafeInteger(attrs.start) ||
          attrs.start < 0 ||
          attrs.type !== null
        ) {
          throw new Error("Atributos de lista numerada invalidos.");
        }
        break;

      case "taskItem":
        if (typeof attrs.checked !== "boolean") {
          throw new Error("Estado de tarefa invalido.");
        }
        break;

      case "codeBlock":
        if (attrs.language !== null) {
          throw new Error("Linguagem de codigo nao suportada.");
        }
        break;
    }

    for (const filho of no.content ?? []) {
      pilha.push(filho);
    }
  }
}