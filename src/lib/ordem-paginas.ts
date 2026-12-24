/** Máximo de páginas que a ordem manual de um capítulo guarda. */
export const LIMITE_ORDEM = 1000;

/**
 * Coloca os itens na ordem da lista. Itens fora da lista (páginas novas ou
 * trazidas de outro capítulo) vão para o fim, na ordem em que chegaram.
 */
export function ordenarPelaLista<T extends { id: string }>(
  itens: readonly T[],
  lista: readonly string[]
): T[] {
  const posicoes = new Map(lista.map((id, indice) => [id, indice]));
  const posicao = ({ id }: T) => posicoes.get(id) ?? lista.length;

  return [...itens].sort((a, b) => posicao(a) - posicao(b));
}

/** Troca um item de lugar, sem alterar a lista recebida. */
export function moverItem<T>(
  itens: readonly T[],
  de: number,
  para: number
): T[] {
  const destino = Math.max(0, Math.min(para, itens.length - 1));
  const copia = [...itens];
  const [item] = copia.splice(de, 1);

  copia.splice(destino, 0, item);

  return copia;
}
