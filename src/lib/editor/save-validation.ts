import { verificarCaracteres } from "./document-security";
import {
  LIMITE_DOCUMENTO,
  lerDocumento,
  possuiFormatoArcana,
} from "./document-format";

type ResultadoSalvamento =
  | {
      valido: true;
      formato: "legado" | "v2";
    }
  | {
      valido: false;
      erro: string;
    };

export function validarConteudoSalvamento(
  conteudo: unknown
): ResultadoSalvamento {
  if (typeof conteudo !== "string") {
    return {
      valido: false,
      erro: "Conteudo invalido.",
    };
  }

  if (conteudo.length > LIMITE_DOCUMENTO) {
    return {
      valido: false,
      erro: "Limite de armazenamento excedido.",
    };
  }

  if (conteudo.includes("\u0000")) {
    return {
      valido: false,
      erro: "Caractere nao permitido.",
    };
  }

  try {
    verificarCaracteres(conteudo);
  } catch {
    return {
      valido: false,
      erro: "Conteudo possui caracteres invalidos.",
    };
  }

  if (!possuiFormatoArcana(conteudo)) {
    return {
      valido: true,
      formato: "legado",
    };
  }

  const resultado = lerDocumento(conteudo);

  if (resultado.valido === false) {
    return {
      valido: false,
      erro: resultado.erro,
    };
  }

  if (resultado.formato !== "v2") {
    return {
      valido: false,
      erro: "Formato estruturado invalido.",
    };
  }

  return {
    valido: true,
    formato: "v2",
  };
}