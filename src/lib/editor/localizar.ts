import type { Node } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";

export type Trecho = { from: number; to: number };

/** Trechos do documento iguais ao termo, sem atravessar parágrafos. */
export function localizarTrechos(
  documento: Node,
  termo: string,
  diferenciarMaiusculas: boolean
): Trecho[] {
  if (!termo.trim()) return [];

  const padrao = new RegExp(
    termo
      .replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")
      // O espaço inseparável, comum em texto colado, vale como espaço.
      .replace(/[ \u00a0]/g, "[ \\u00a0]"),
    diferenciarMaiusculas ? "gu" : "giu"
  );
  const trechos: Trecho[] = [];

  documento.descendants((bloco, posicao) => {
    if (!bloco.isTextblock) return true;

    // Cada quebra de linha vira um caractere, como na contagem do documento.
    const texto = bloco.textBetween(0, bloco.content.size, null, "\ufffc");

    for (const { index, 0: achado } of texto.matchAll(padrao)) {
      const from = posicao + 1 + index;
      trechos.push({ from, to: from + achado.length });
    }

    return false;
  });

  return trechos;
}

/** Troca os trechos, que devem estar em ordem, mantendo a formatação do início de cada um. */
export function substituirTrechos(
  transacao: Transaction,
  trechos: readonly Trecho[],
  texto: string
): Transaction {
  const { doc } = transacao;
  const blocos = new Map<number, Trecho[]>();

  for (const trecho of trechos) {
    const inicio = doc.resolve(trecho.from).start();
    const doBloco = blocos.get(inicio);

    if (doBloco) doBloco.push(trecho);
    else blocos.set(inicio, [trecho]);
  }

  // Uma troca por parágrafo: uma por trecho trava a tela em textos longos.
  // Do fim para o começo, para as posições anteriores continuarem valendo.
  for (const [inicio, doBloco] of [...blocos].reverse()) {
    const { content } = doc.resolve(inicio).parent;
    const novos: Node[] = [];
    let ate = doBloco[0].from;

    for (const { from, to } of doBloco) {
      novos.push(...content.cut(ate - inicio, from - inicio).content);

      if (texto) {
        novos.push(doc.type.schema.text(texto, doc.nodeAt(from)?.marks));
      }

      ate = to;
    }

    transacao.replaceWith(doBloco[0].from, ate, novos);
  }

  return transacao;
}
