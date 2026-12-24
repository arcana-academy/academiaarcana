/** Máximo de itens que uma ordem manual guarda. */
export const LIMITE_ORDEM = 1000;

/**
 * Coloca os itens na ordem da lista. Itens fora da lista (novos ou
 * trazidos de outro lugar) vão para o fim, na ordem em que chegaram.
 */
export function ordenarPelaLista<T extends { id: string }>(
  itens: readonly T[],
  lista: readonly string[]
): T[] {
  const posicoes = new Map(lista.map((id, indice) => [id, indice]));
  const posicao = ({ id }: T) => posicoes.get(id) ?? lista.length;

  return [...itens].sort((a, b) => posicao(a) - posicao(b));
}

/**
 * Ordem para guardar: a escolhida na tela, com os itens arquivados (que a tela
 * não mostra) logo depois do vizinho que tinham antes, para voltarem ao lugar
 * quando forem restaurados. Itens que saíram dali são descartados.
 */
export function montarOrdem(
  escolhida: readonly string[],
  anterior: readonly { id: string; archived_at: string | null }[]
): string[] {
  const ativos = new Set(
    anterior.filter((item) => !item.archived_at).map((item) => item.id)
  );
  const ordem = escolhida.filter((id) => ativos.has(id));
  const naOrdem = new Set(ordem);
  let vizinho: string | undefined;

  for (const { id, archived_at } of anterior) {
    if (archived_at && ordem.length < LIMITE_ORDEM) {
      ordem.splice(vizinho ? ordem.indexOf(vizinho) + 1 : 0, 0, id);
      naOrdem.add(id);
    }

    if (naOrdem.has(id)) vizinho = id;
  }

  return ordem;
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
