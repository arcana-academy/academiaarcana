/** Entrega ao navegador um arquivo criado na própria tela. */
export function baixarArquivo(arquivo: Blob, nome: string) {
  const endereco = URL.createObjectURL(arquivo);
  const link = document.createElement("a");

  link.href = endereco;
  link.download = nome;

  document.body.appendChild(link);
  link.click();
  link.remove();

  // O iPhone pergunta antes de baixar: o endereço precisa durar até a resposta.
  window.setTimeout(() => URL.revokeObjectURL(endereco), 60_000);
}
