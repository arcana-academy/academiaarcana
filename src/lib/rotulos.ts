type Item = { id: string; title: string; created_at: string };

/**
 * Rótulo de cada item por id. Nomes repetidos recebem a posição
 * na lista exibida na tela, que vai do mais novo para o mais antigo.
 */
export function rotularItens(itens: readonly Item[]): Map<string, string> {
  const repeticoes = new Map<string, number>();

  for (const { title } of itens) {
    repeticoes.set(title, (repeticoes.get(title) ?? 0) + 1);
  }

  const naOrdemDaTela = [...itens].sort(
    (a, b) =>
      Date.parse(b.created_at) - Date.parse(a.created_at) ||
      (a.id < b.id ? 1 : -1)
  );

  return new Map(
    naOrdemDaTela.map(({ id, title }, indice) => [
      id,
      (repeticoes.get(title) ?? 0) > 1
        ? `${title} (${indice + 1}º da lista)`
        : title,
    ])
  );
}
