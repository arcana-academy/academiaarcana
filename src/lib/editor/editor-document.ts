import type { JSONContent } from "@tiptap/core";

import {
  codificarDocumentoV2,
  documentosEquivalentes,
  lerDocumento,
  possuiFormatoArcana,
} from "./document-format";

import {
  verificarCompatibilidadeLegada,
} from "./validation";

import {
  validarConteudoSalvamento,
} from "./save-validation";

export function podeEditarVisualmente(
  conteudo: string
): boolean {
  if (possuiFormatoArcana(conteudo)) {
    return lerDocumento(conteudo).valido;
  }

  return verificarCompatibilidadeLegada(conteudo).valido;
}

export function prepararConteudoVisual(
  documento: JSONContent,
  original: string
):
  | { valido: true; conteudo: string }
  | { valido: false; erro: string } {
  try {
    const anterior = lerDocumento(original);

    if (anterior.valido === false) {
      return {
        valido: false,
        erro: anterior.erro,
      };
    }

    const equivalente = documentosEquivalentes(
      documento,
      anterior.documento
    );

    const conteudo = equivalente
      ? original
      : codificarDocumentoV2(documento);

    const validacao =
      validarConteudoSalvamento(conteudo);

    if (validacao.valido === false) {
      return {
        valido: false,
        erro: validacao.erro,
      };
    }

    return {
      valido: true,
      conteudo,
    };
  } catch (erro) {
    return {
      valido: false,
      erro: erro instanceof Error
        ? erro.message
        : "Falha ao preparar documento.",
    };
  }
}

export function podeEditarTextualmente(
  conteudo: string
): boolean {
  return !possuiFormatoArcana(conteudo);
}

export function documentoEstruturadoInvalido(
  conteudo: string
): boolean {
  return possuiFormatoArcana(conteudo)
    && !lerDocumento(conteudo).valido;
}