import {
  LIMITES_IMAGEM,
} from "./image-security";

import {
  verificarIntegridadeImagem,
} from "./image-integrity";

import type {
  MetadadosImagem,
} from "./image-validation";

export type DimensoesDecodificadas = {
  largura: number;
  altura: number;
};

export type DecodificadorImagem = (
  arquivo: Blob
) => Promise<DimensoesDecodificadas>;

export type ImagemLocalValidada = {
  arquivo: Blob;
  metadados: MetadadosImagem;
};

export async function decodificarNoNavegador(
  arquivo: Blob
): Promise<DimensoesDecodificadas> {
  if (typeof createImageBitmap !== "function") {
    throw new Error(
      "Decodificacao de imagens indisponivel."
    );
  }

  let bitmap: ImageBitmap | null = null;

  try {
    bitmap = await createImageBitmap(
      arquivo,
      {
        imageOrientation: "none",
      }
    );

    return {
      largura: bitmap.width,
      altura: bitmap.height,
    };
  } catch {
    throw new Error(
      "Nao foi possivel decodificar a imagem."
    );
  } finally {
    bitmap?.close();
  }
}

export async function validarImagemLocal(
  arquivo: Blob,
  decodificador: DecodificadorImagem =
    decodificarNoNavegador
): Promise<ImagemLocalValidada> {
  if (!(arquivo instanceof Blob)) {
    throw new Error(
      "Arquivo de imagem invalido."
    );
  }

  if (
    arquivo.size < 1 ||
    arquivo.size > LIMITES_IMAGEM.bytes
  ) {
    throw new Error(
      "Tamanho de arquivo nao permitido."
    );
  }

  const dados = new Uint8Array(
    await arquivo.arrayBuffer()
  );

  if (dados.length !== arquivo.size) {
    throw new Error(
      "Leitura incompleta do arquivo."
    );
  }

  const metadados =
    verificarIntegridadeImagem(
      dados,
      arquivo.type
    );

  const arquivoNormalizado = new Blob(
    [dados],
    {
      type: metadados.formato,
    }
  );

  const dimensoes = await decodificador(
    arquivoNormalizado
  );

  if (
    !dimensoes ||
    !Number.isSafeInteger(dimensoes.largura) ||
    !Number.isSafeInteger(dimensoes.altura) ||
    dimensoes.largura < 1 ||
    dimensoes.altura < 1 ||
    dimensoes.largura > LIMITES_IMAGEM.dimensao ||
    dimensoes.altura > LIMITES_IMAGEM.dimensao
  ) {
    throw new Error(
      "Dimensoes decodificadas invalidas."
    );
  }

  if (
    dimensoes.largura !== metadados.largura ||
    dimensoes.altura !== metadados.altura
  ) {
    throw new Error(
      "Dimensoes da imagem conflitantes."
    );
  }

  return {
    arquivo: arquivoNormalizado,
    metadados,
  };
}