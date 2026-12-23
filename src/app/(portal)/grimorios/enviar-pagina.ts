import type { salvarPagina } from "./workspace-actions";

type ResultadoSalvamento = Awaited<ReturnType<typeof salvarPagina>>;

const LIMITE_RESPOSTA_MS = 30_000;

/**
 * Envia a página por um endereço fixo, e não por Server Action:
 * o identificador de uma Server Action muda a cada publicação e
 * impediria uma aba já aberta de salvar.
 *
 * Lança erro quando o resultado não pôde ser confirmado. Repetir o
 * mesmo envio é seguro.
 */
export async function enviarPagina(
  dados: FormData
): Promise<ResultadoSalvamento> {
  const resposta = await fetch("/grimorios/salvar-pagina", {
    method: "PUT",
    body: dados,
    signal: AbortSignal.timeout(LIMITE_RESPOSTA_MS),
  });

  if (!resposta.ok) {
    throw new Error("Salvamento nao confirmado.");
  }

  return await resposta.json() as ResultadoSalvamento;
}
