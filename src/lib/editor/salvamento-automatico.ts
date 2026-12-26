/** Tempo sem digitar até a página ser salva sozinha. */
export const PAUSA_MS = 3_000;

/** Quem digita sem parar também tem o texto salvo, neste intervalo. */
export const LIMITE_SEM_SALVAR_MS = 30_000;

const NOVAS_TENTATIVAS_MS = [10_000, 30_000, 60_000];

type Situacao = {
  alterado: boolean;
  /** Algo impede salvar agora: conflito, imagem em inserção, etc. */
  impedido: boolean;
  titulo: string;
  /** Falhas de comunicação seguidas, sem nenhum salvamento entre elas. */
  falhas: number;
  /** Há quanto tempo existe texto ainda não salvo. */
  semSalvarMs: number;
};

/**
 * Quanto esperar, em milissegundos, até salvar sozinho.
 * Devolve null quando a página não deve ser salva sem a pessoa pedir.
 */
export function esperaSalvamentoAutomatico({
  alterado,
  impedido,
  titulo,
  falhas,
  semSalvarMs,
}: Situacao): number | null {
  if (!alterado || impedido || !titulo.trim()) return null;

  if (falhas > 0) {
    return NOVAS_TENTATIVAS_MS[
      Math.min(falhas, NOVAS_TENTATIVAS_MS.length) - 1
    ];
  }

  return Math.max(0, Math.min(PAUSA_MS, LIMITE_SEM_SALVAR_MS - semSalvarMs));
}
