import { getMarkRange } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";

export const LIMITE_ENDERECO = 2000;

// Só http e https, sem usuário e senha ("https://banco.com@outro.com") nem
// espaços ou aspas. Regra de texto, e não new URL(): o que foi salvo precisa
// continuar valendo em qualquer navegador e versão do servidor.
const ENDERECO =
  /^https?:\/\/[^\s\u0000-\u001f\u007f"'<>\\/?#@]+(?:[/?#][^\s\u0000-\u001f\u007f"<>\\]*)?$/;

export function enderecoPermitido(valor: unknown): valor is string {
  return (
    typeof valor === "string" &&
    valor.length <= LIMITE_ENDERECO &&
    ENDERECO.test(valor)
  );
}

/** Aceita "exemplo.com" e devolve o endereço completo, ou null. */
export function normalizarEndereco(texto: string): string | null {
  const limpo = texto.trim();

  try {
    const url = new URL(
      /^https?:\/\//i.test(limpo) ? limpo : `https://${limpo}`
    );

    return url.hostname.includes(".") && enderecoPermitido(url.href)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/** O link em volta do cursor, ou que contém toda a seleção. */
export function linkSelecionado({ schema, selection }: EditorState) {
  const { $from, to } = selection;
  const intervalo = getMarkRange($from, schema.marks.link);

  if (!intervalo || to > intervalo.to) {
    return null;
  }

  const marca = $from.doc
    .nodeAt(intervalo.from)!
    .marks.find((item) => item.type === schema.marks.link)!;

  return { ...intervalo, endereco: marca.attrs.href as string };
}
