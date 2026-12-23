import type { JSONContent } from "@tiptap/core";
import { validarConteudoSalvamento } from "./save-validation";
import {
  lerDocumento,
  possuiFormatoArcana,
} from "./document-format";

export type ResultadoPersistenciaImagem =
  | { permitido: true }
  | {
      permitido: false;
      motivo: "documento-invalido" | "imagens-pendentes";
    };

export function possuiImagensDocumento(
  documento: JSONContent
): boolean {
  const pilha: JSONContent[] = [documento];

  while (pilha.length) {
    const no = pilha.pop()!;

    if (no.type === "image") {
      return true;
    }

    for (const filho of no.content ?? []) {
      pilha.push(filho);
    }
  }

  return false;
}

export function verificarPersistenciaImagens(
  conteudo: unknown
): ResultadoPersistenciaImagem {
  if (typeof conteudo !== "string") {
    return {
      permitido: false,
      motivo: "documento-invalido",
    };
  }

  if (!possuiFormatoArcana(conteudo)) {
    const validacao = validarConteudoSalvamento(conteudo);

    if (validacao.valido === false) {
      return {
        permitido: false,
        motivo: "documento-invalido",
      };
    }

    return { permitido: true };
  }

  const resultado = lerDocumento(conteudo);

  if (resultado.valido === false) {
    return {
      permitido: false,
      motivo: "documento-invalido",
    };
  }

  if (possuiImagensDocumento(resultado.documento)) {
    return {
      permitido: false,
      motivo: "imagens-pendentes",
    };
  }

  return { permitido: true };
}