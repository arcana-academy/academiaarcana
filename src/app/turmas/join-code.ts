const JOIN_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/;

/**
 * Aceita o código com espaços, hífens ou letras minúsculas e devolve a forma
 * gravada no banco (8 caracteres, sem I, O, 0 e 1). Fora do formato: null,
 * sem gastar uma tentativa no banco.
 */
export function normalizeJoinCode(raw: string): string | null {
  const code = raw.toUpperCase().replace(/[\s-]/g, "");
  return JOIN_CODE_PATTERN.test(code) ? code : null;
}
