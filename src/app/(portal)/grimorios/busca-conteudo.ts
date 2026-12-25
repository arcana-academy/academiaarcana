import type { JSONContent } from "@tiptap/core";

import { converterLegado } from "../../../lib/editor/legacy-parser";
import {
  lerDocumento,
  possuiFormatoArcana,
} from "../../../lib/editor/document-format";

export type TrechoBusca = {
  antes: string;
  termo: string;
  depois: string;
};

const CONTEXTO = 60;

function juntarTexto(no: JSONContent): string {
  if (no.type === "text") return no.text ?? "";
  if (no.type === "hardBreak") return "\n";
  if (no.type === "inlineMath") return no.attrs?.latex ?? "";
  if (no.type === "blockMath") return (no.attrs?.latex ?? "") + "\n";

  const texto = (no.content ?? []).map(juntarTexto).join("");

  return no.type === "paragraph" ||
    no.type === "heading" ||
    no.type === "codeBlock"
    ? texto + "\n"
    : texto;
}

// Devolve somente o texto visível, sem marcadores nem a estrutura do Documento V2.
export function extrairTexto(conteudo: string): string {
  if (!possuiFormatoArcana(conteudo)) {
    return juntarTexto(converterLegado(conteudo));
  }

  const resultado = lerDocumento(conteudo);

  return resultado.valido ? juntarTexto(resultado.documento) : "";
}

// Partes do termo que aparecem iguais no texto simples e no Documento V2.
export function partesDaBusca(busca: string): string[] {
  return busca.split(/[\s"\\]+/).filter(Boolean);
}

// Localiza a primeira ocorrência do termo e devolve o texto ao redor dela.
export function extrairTrecho(
  texto: string,
  busca: string
): TrechoBusca | null {
  const termo = busca.trim();
  if (!termo) return null;

  const termoLiteral = termo
    .replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&")
    .replace(/\s+/g, "\\s+");
  const encontrado = new RegExp(termoLiteral, "iu").exec(texto);
  if (!encontrado) return null;

  const inicio = encontrado.index;
  const fim = inicio + encontrado[0].length;
  const antes = Array.from(
    texto.slice(Math.max(0, inicio - CONTEXTO * 2), inicio)
  );
  const depois = Array.from(texto.slice(fim, fim + CONTEXTO * 2));

  const cortouAntes = inicio > CONTEXTO * 2 || antes.length > CONTEXTO;
  const cortouDepois =
    texto.length > fim + CONTEXTO * 2 || depois.length > CONTEXTO;

  return {
    antes:
      (cortouAntes ? "…" : "") +
      antes.slice(-CONTEXTO).join("").replace(/\s+/g, " ").trimStart(),
    termo: encontrado[0].replace(/\s+/g, " "),
    depois:
      depois.slice(0, CONTEXTO).join("").replace(/\s+/g, " ").trimEnd() +
      (cortouDepois ? "…" : ""),
  };
}
