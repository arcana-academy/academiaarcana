import type { JSONContent } from "@tiptap/core";
import { lerDocumento, possuiFormatoArcana } from "./document-format";
import { identificadorImagemPermitido } from "./image-security";

export const BUCKET_IMAGENS = "page-images";

export function caminhoImagem(
  usuarioId: string,
  paginaId: string,
  imagemId: string
): string {
  return `${usuarioId}/${paginaId}/${imagemId}`;
}

export function enderecoImagem(
  paginaId: string,
  imagemId: string
): string {
  return `/grimorios/imagens/${paginaId}/${imagemId}`;
}

export function listarImagensDocumento(
  documento: JSONContent
): string[] {
  const encontradas = new Set<string>();
  const pilha: JSONContent[] = [documento];

  while (pilha.length) {
    const no = pilha.pop()!;

    if (
      no.type === "image" &&
      identificadorImagemPermitido(no.attrs?.imageId)
    ) {
      encontradas.add(no.attrs.imageId);
    }

    for (const filho of no.content ?? []) {
      pilha.push(filho);
    }
  }

  return Array.from(encontradas);
}

export function listarImagensConteudo(conteudo: string): string[] {
  // Evita interpretar o documento inteiro quando não há imagens.
  if (
    !possuiFormatoArcana(conteudo) ||
    !conteudo.includes('"image"')
  ) {
    return [];
  }

  const resultado = lerDocumento(conteudo);

  return resultado.valido === false
    ? []
    : listarImagensDocumento(resultado.documento);
}
