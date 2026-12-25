import type { Node } from "@tiptap/pm/model";
import { NodeSelection, Selection, type Transaction } from "@tiptap/pm/state";

import { TIPOS_FORMULA } from "./formula-security";

export type Formula = { latex: string; emBloco: boolean };

/** Fórmula selecionada, ou null. */
export function formulaSelecionada(selecao: Selection): Formula | null {
  if (!(selecao instanceof NodeSelection)) return null;

  const { type, attrs } = selecao.node;
  return TIPOS_FORMULA.includes(type.name)
    ? { latex: attrs.latex, emBloco: type.name === "blockMath" }
    : null;
}

/** Cursor depois da fórmula: selecionada, a próxima letra digitada a apagaria. */
export function sairDaFormula(transacao: Transaction): Transaction {
  const { doc, selection } = transacao;

  return formulaSelecionada(selection)
    ? transacao.setSelection(Selection.near(doc.resolve(selection.to)))
    : transacao;
}

function colocar(transacao: Transaction, posicao: number, no: Node): void {
  const local = transacao.doc.resolve(posicao);
  const { parent, depth } = local;

  if (no.isInline && parent.inlineContent) {
    transacao.insert(posicao, no);
    return;
  }

  // Um parágrafo vazio dá lugar à fórmula, em vez de sobrar uma linha em branco.
  if (no.isBlock && parent.isTextblock && !parent.content.size) {
    const indice = local.index(depth - 1);

    if (local.node(depth - 1).canReplaceWith(indice, indice + 1, no.type)) {
      transacao.replaceWith(local.before(), local.after(), no);
      return;
    }
  }

  transacao.replaceRangeWith(posicao, posicao, no);
}

/**
 * Grava a fórmula: troca a que estiver selecionada ou insere outra depois da
 * seleção, sem apagar o texto selecionado.
 */
export function gravarFormula(
  transacao: Transaction,
  { latex, emBloco }: Formula
): Transaction {
  const { selection, doc } = transacao;
  const { nodes } = doc.type.schema;
  const nova = nodes[emBloco ? "blockMath" : "inlineMath"].create({ latex });
  const atual = formulaSelecionada(selection);
  const { from, to } = selection;

  if (!atual) {
    colocar(transacao, to, nova);
  } else if (atual.emBloco === emBloco) {
    transacao.setNodeMarkup(from, undefined, { latex });
    transacao.setSelection(NodeSelection.create(transacao.doc, from));
  } else if (atual.emBloco) {
    transacao.replaceWith(from, to, nodes.paragraph.create(null, nova));
  } else {
    transacao.delete(from, to);
    colocar(transacao, from, nova);
  }

  return sairDaFormula(transacao).scrollIntoView();
}
