import { enderecoImagem } from "./image-storage";

const LIMITE_ENVIO_MS = 60_000;

/**
 * Envia uma imagem ao armazenamento da página.
 * Repetir o envio da mesma imagem é seguro: o servidor confirma
 * o arquivo já guardado em vez de criar outro.
 */
export async function enviarImagem(
  paginaId: string,
  imagem: { id: string; arquivo: Blob }
): Promise<void> {
  let resposta: Response;

  try {
    resposta = await fetch(enderecoImagem(paginaId, imagem.id), {
      method: "PUT",
      headers: { "Content-Type": imagem.arquivo.type },
      body: imagem.arquivo,
      signal: AbortSignal.timeout(LIMITE_ENVIO_MS),
    });
  } catch {
    throw new Error("Falha de comunicação ao enviar uma imagem.");
  }

  if (resposta.ok) return;

  if (resposta.status === 401) {
    throw new Error(
      "Sua sessão expirou. Entre novamente em outra aba " +
      "e tente salvar sem fechar este editor."
    );
  }

  if (resposta.status === 403) {
    throw new Error(
      "O armazenamento recusou uma imagem. O limite é de " +
      "200 imagens guardadas por conta."
    );
  }

  if (resposta.status === 422) {
    throw new Error("Uma imagem foi considerada inválida pelo servidor.");
  }

  throw new Error("Não foi possível guardar uma imagem.");
}
