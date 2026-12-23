export const CORES_TEXTO = [
  { nome: "Grafite", valor: "#252525" },
  { nome: "Ameixa", valor: "#49304f" },
  { nome: "Rubi", valor: "#a13b3b" },
  { nome: "Safira", valor: "#315d99" },
  { nome: "Esmeralda", valor: "#36734e" },
  { nome: "Dourado", valor: "#93651f" },
  { nome: "Ametista", valor: "#7953a1" },
  { nome: "Cobre", valor: "#97552e" },
] as const;

export const CORES_DESTAQUE = [
  { nome: "Pergaminho", valor: "#f5dfa0" },
  { nome: "Lavanda", valor: "#d9b7e9" },
  { nome: "Rosa", valor: "#f4bdc5" },
  { nome: "Menta", valor: "#bce2c2" },
  { nome: "Celeste", valor: "#b9d9ef" },
  { nome: "Ambar", valor: "#f6c49a" },
] as const;

export function corTextoPermitida(
  valor: unknown
): boolean {
  return CORES_TEXTO.some(
    (cor) => cor.valor === valor
  );
}

export function corDestaquePermitida(
  valor: unknown
): boolean {
  return CORES_DESTAQUE.some(
    (cor) => cor.valor === valor
  );
}