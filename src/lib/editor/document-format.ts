import { verificarFormulasDocumento } from "./formula-security";
import { verificarImagensDocumento } from "./image-security";
import { completarAtributosCompativeis } from "./document-compatibility";
import { lerJsonSeguro } from "./strict-json";
import { getSchema, type JSONContent } from "@tiptap/core";
import { criarExtensoesArcana } from "../../components/editor/editor-extensions";
import { converterLegado } from "./legacy-parser";
import {
  verificarCaracteres,
  verificarAtributosDocumento,
} from "./document-security";

export const PREFIXO_ARCANA = "ARCANA_DOCUMENT:";
export const PREFIXO_V2 = PREFIXO_ARCANA + "2:";
export const LIMITE_DOCUMENTO = 1000000;

const esquema = getSchema(criarExtensoesArcana());

type DocumentoV2 = {
  formato: "arcana";
  versao: 2;
  documento: JSONContent;
};

export type ResultadoDocumento =
  | {
      valido: true;
      formato: "legado" | "v2";
      documento: JSONContent;
    }
  | {
      valido: false;
      erro: string;
    };

function objeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object"
    && valor !== null
    && !Array.isArray(valor);
}

function canonico(valor: unknown): string {
  if (Array.isArray(valor)) {
    return "[" + valor.map(canonico).join(",") + "]";
  }

  if (objeto(valor)) {
    return "{" + Object.keys(valor)
      .sort()
      .map((chave) =>
        JSON.stringify(chave) + ":" + canonico(valor[chave])
      )
      .join(",") + "}";
  }

  return JSON.stringify(valor) ?? "undefined";
}

function verificarComplexidade(valor: unknown) {
  const pilha = [{ valor, profundidade: 0 }];
  let quantidade = 0;

  while (pilha.length) {
    const item = pilha.pop()!;

    quantidade++;

    if (quantidade > 100000 || item.profundidade > 80) {
      throw new Error("Documento excessivamente complexo.");
    }

    if (typeof item.valor === "number"
        && !Number.isFinite(item.valor)) {
      throw new Error("Valor numerico invalido.");
    }

    if (typeof item.valor === "string") {
      verificarCaracteres(item.valor);
    }

    if (Array.isArray(item.valor)) {
      for (const filho of item.valor) {
        pilha.push({
          valor: filho,
          profundidade: item.profundidade + 1,
        });
      }
    } else if (objeto(item.valor)) {
      for (const [chave, filho] of Object.entries(item.valor)) {
        if (["__proto__", "constructor", "prototype"].includes(chave)) {
          throw new Error("Propriedade nao permitida.");
        }

        pilha.push({
          valor: filho,
          profundidade: item.profundidade + 1,
        });
      }
    }
  }
}

export function normalizarDocumento(
  documento: JSONContent
): JSONContent {
  verificarComplexidade(documento);

  if (!documento || documento.type !== "doc") {
    throw new Error("Documento Arcano invalido.");
  }

  // Validar imagens e formulas antes que o schema
  // possa descartar atributos desconhecidos.
  verificarImagensDocumento(documento);
  verificarFormulasDocumento(documento);

  const compativel = completarAtributosCompativeis(documento);
  const no = esquema.nodeFromJSON(compativel);

  no.check();

  if (no.type !== esquema.topNodeType) {
    throw new Error("Tipo de documento invalido.");
  }

  const normalizado = no.toJSON();

  verificarAtributosDocumento(normalizado);

  return normalizado;
}

export function documentosEquivalentes(
  primeiro: JSONContent,
  segundo: JSONContent
): boolean {
  const a = normalizarDocumento(primeiro);
  const b = normalizarDocumento(segundo);

  if (canonico(completarAtributosCompativeis(primeiro)) !== canonico(a)) {
    throw new Error(
      "A normalizacao alteraria dados do documento."
    );
  }

  return canonico(a) === canonico(b);
}

export function codificarDocumentoV2(
  documento: JSONContent
): string {
  const normalizado = normalizarDocumento(documento);

  if (canonico(completarAtributosCompativeis(documento)) !== canonico(normalizado)) {
    throw new Error(
      "A normalizacao alteraria dados do documento."
    );
  }

  const envelope: DocumentoV2 = {
    formato: "arcana",
    versao: 2,
    documento: normalizado,
  };

  const resultado = PREFIXO_V2 + JSON.stringify(envelope);

  if (resultado.length > LIMITE_DOCUMENTO) {
    throw new Error("Limite de armazenamento excedido.");
  }

  return resultado;
}

export function possuiFormatoArcana(
  conteudo: string
): boolean {
  return conteudo.startsWith(PREFIXO_ARCANA);
}

export function lerDocumento(
  conteudo: string
): ResultadoDocumento {
  try {
    if (conteudo.length > LIMITE_DOCUMENTO) {
      throw new Error("Limite de armazenamento excedido.");
    }

    verificarCaracteres(conteudo);

    if (!possuiFormatoArcana(conteudo)) {
      return {
        valido: true,
        formato: "legado",
        documento: normalizarDocumento(
          converterLegado(conteudo)
        ),
      };
    }

    if (!conteudo.startsWith(PREFIXO_V2)) {
      throw new Error("Versao de documento nao suportada.");
    }

    const envelope: unknown = lerJsonSeguro(
      conteudo.slice(PREFIXO_V2.length)
    );

    verificarComplexidade(envelope);

    if (
      !objeto(envelope) ||
      envelope.formato !== "arcana" ||
      envelope.versao !== 2 ||
      !objeto(envelope.documento) ||
      Object.keys(envelope).length !== 3
    ) {
      throw new Error("Envelope Arcano invalido.");
    }

    const documento = envelope.documento as JSONContent;
    const normalizado = normalizarDocumento(documento);

    if (canonico(completarAtributosCompativeis(documento)) !== canonico(normalizado)) {
      throw new Error(
        "O documento possui dados incompatíveis."
      );
    }

    return {
      valido: true,
      formato: "v2",
      documento: normalizado,
    };
  } catch (erro) {
    return {
      valido: false,
      erro: erro instanceof Error
        ? erro.message
        : "Falha na leitura do documento.",
    };
  }
}