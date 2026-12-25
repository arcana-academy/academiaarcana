import {
  validarImagemLocal,
  type DecodificadorImagem,
} from "./image-decoding";
import type {
  ImagemRegistrada,
  RegistroLocalImagens,
} from "./image-local-registry";
import { LIMITES_BACKUP_COMPLETO } from "./image-backup-format";
import { enderecoImagem, listarImagensConteudo } from "./image-storage";

const LIMITE_LEITURA_MS = 60_000;

/** De onde o backup completo tira os arquivos das imagens. */
export type FonteImagensBackup = Pick<
  RegistroLocalImagens,
  "ativo" | "obter"
>;

async function baixarImagem(paginaId: string, id: string): Promise<Blob> {
  let resposta: Response;

  try {
    resposta = await fetch(enderecoImagem(paginaId, id), {
      cache: "no-store",
      signal: AbortSignal.timeout(LIMITE_LEITURA_MS),
    });

    if (resposta.ok) return await resposta.blob();
  } catch {
    throw new Error("Falha de comunicação ao ler uma imagem.");
  }

  if (resposta.status === 401) {
    throw new Error("Sua sessão expirou. Entre novamente em outra aba.");
  }

  throw new Error("Uma imagem desta página não está disponível.");
}

/**
 * Reúne os arquivos de todas as imagens do documento: os desta sessão, que
 * podem ainda não ter sido enviados, e os guardados no servidor.
 * Se um deles faltar, falha, para não gerar uma cópia que pareça completa.
 */
export async function reunirImagensBackup(
  paginaId: string,
  conteudo: string,
  registro: FonteImagensBackup | null,
  decodificador?: DecodificadorImagem
): Promise<FonteImagensBackup> {
  const imagens = new Map<string, ImagemRegistrada>();
  let total = 0;

  // Uma por vez: no celular, abrir todas juntas pode esgotar a memória.
  for (const id of listarImagensConteudo(conteudo)) {
    let imagem = registro?.obter(id);

    if (!imagem) {
      const recebida = await baixarImagem(paginaId, id);

      try {
        const { arquivo, metadados } = await validarImagemLocal(
          recebida,
          decodificador
        );
        imagem = Object.freeze({ id, arquivo, metadados, urlTemporaria: "" });
      } catch {
        throw new Error("Uma imagem desta página está danificada.");
      }
    }

    total += imagem.arquivo.size;

    if (total > LIMITES_BACKUP_COMPLETO.imagensTotal) {
      throw new Error("As imagens desta página passam do limite de 50 MB.");
    }

    imagens.set(id, imagem);
  }

  return { ativo: true, obter: (id) => imagens.get(id) };
}
