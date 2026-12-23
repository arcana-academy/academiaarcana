import { getSchema, type JSONContent } from "@tiptap/core";

import { criarExtensoesArcana } from "../../components/editor/editor-extensions";
import { converterLegado } from "./legacy-parser";
import { serializarDocumento } from "./serialization";

const esquema = getSchema(criarExtensoesArcana());

type ResultadoValidacao =
  | {
      valido: true;
      conteudo: string;
    }
  | {
      valido: false;
      erro: string;
    };

export function validarDocumento(
  documento: JSONContent
): ResultadoValidacao {
  try {
    const original = esquema.nodeFromJSON(documento);

    original.check();

    const conteudo = serializarDocumento(
      original.toJSON()
    );

    const restaurado = esquema.nodeFromJSON(
      converterLegado(conteudo)
    );

    restaurado.check();

    if (!original.eq(restaurado)) {
      return {
        valido: false,
        erro: "A conversao alteraria a estrutura do documento.",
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
        : "Falha na validacao do documento.",
    };
  }
}

export function verificarCompatibilidadeLegada(
  conteudo: string
): ResultadoValidacao {
  try {
    const documento = converterLegado(conteudo);
    const resultado = validarDocumento(documento);

    if (!resultado.valido) {
      return resultado;
    }

    if (resultado.conteudo !== conteudo) {
      return {
        valido: false,
        erro: "O conteudo original exige preservacao no modo textual.",
      };
    }

    return {
      valido: true,
      conteudo,
    };
  } catch {
    return {
      valido: false,
      erro: "Nao foi possivel validar o conteudo original.",
    };
  }
}