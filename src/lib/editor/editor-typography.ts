export const FONTES_ARCANA = [
  { nome: "Georgia", valor: "Georgia", css: "Georgia, serif" },
  { nome: "Palatino", valor: "Palatino", css: "Palatino, Palatino Linotype, serif" },
  { nome: "Times New Roman", valor: "Times New Roman", css: "Times New Roman, serif" },
  { nome: "Arial", valor: "Arial", css: "Arial, sans-serif" },
  { nome: "Verdana", valor: "Verdana", css: "Verdana, sans-serif" },
  { nome: "Courier New", valor: "Courier New", css: "Courier New, monospace" },
] as const;

export const TAMANHOS_ARCANA = [
  "12px",
  "14px",
  "16px",
  "18px",
  "20px",
  "24px",
  "28px",
  "32px",
] as const;

export function fontePermitida(valor: unknown): boolean {
  return FONTES_ARCANA.some(
    (fonte) => fonte.valor === valor
  );
}

export function tamanhoPermitido(valor: unknown): boolean {
  return TAMANHOS_ARCANA.some(
    (tamanho) => tamanho === valor
  );
}

export function obterFonteCSS(valor: unknown): string | null {
  return FONTES_ARCANA.find(
    (fonte) => fonte.valor === valor
  )?.css ?? null;
}