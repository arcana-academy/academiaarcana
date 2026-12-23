type Item = { id: string; title: string; created_at: string };

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

/**
 * Rótulo de cada item por id. Nomes repetidos recebem a data
 * de criação, para que a pessoa saiba qual está escolhendo.
 */
export function rotularItens(itens: readonly Item[]): Map<string, string> {
  const repeticoes = new Map<string, number>();

  for (const { title } of itens) {
    repeticoes.set(title, (repeticoes.get(title) ?? 0) + 1);
  }

  return new Map(
    itens.map(({ id, title, created_at }) => [
      id,
      (repeticoes.get(title) ?? 0) > 1
        ? `${title} (criado em ${formatoData.format(new Date(created_at))})`
        : title,
    ])
  );
}
