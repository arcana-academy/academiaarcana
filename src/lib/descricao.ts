/**
 * O navegador envia as quebras de linha de um formulário como CRLF.
 * Sem esta conversão, uma descrição aceita na tela poderia passar
 * do limite de caracteres no servidor.
 */
export function limparDescricao(valor: string): string {
  return valor.replace(/\r\n/g, "\n").trim();
}
