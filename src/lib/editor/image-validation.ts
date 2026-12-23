import {
  LIMITES_IMAGEM,
  formatoImagemPermitido,
} from "./image-security";

export type FormatoImagem =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export type MetadadosImagem = {
  formato: FormatoImagem;
  largura: number;
  altura: number;
  bytes: number;
};

function falhar(mensagem: string): never {
  throw new Error(mensagem);
}

function corresponde(
  dados: Uint8Array,
  inicio: number,
  assinatura: readonly number[]
): boolean {
  return inicio >= 0 &&
    inicio + assinatura.length <= dados.length &&
    assinatura.every(
      (valor, i) => dados[inicio + i] === valor
    );
}

function ascii(
  dados: Uint8Array,
  inicio: number,
  tamanho: number
): string {
  if (
    inicio < 0 ||
    inicio + tamanho > dados.length
  ) {
    falhar("Estrutura binaria incompleta.");
  }

  return String.fromCharCode(
    ...dados.subarray(inicio, inicio + tamanho)
  );
}

function leitura(dados: Uint8Array): DataView {
  return new DataView(
    dados.buffer,
    dados.byteOffset,
    dados.byteLength
  );
}

function verificarDimensoes(
  largura: number,
  altura: number
): void {
  if (
    !Number.isSafeInteger(largura) ||
    !Number.isSafeInteger(altura) ||
    largura < 1 ||
    altura < 1 ||
    largura > LIMITES_IMAGEM.dimensao ||
    altura > LIMITES_IMAGEM.dimensao
  ) {
    falhar("Dimensoes de imagem nao permitidas.");
  }
}

function inspecionarPNG(
  dados: Uint8Array
): [number, number] {
  if (dados.length < 45) {
    falhar("PNG incompleto.");
  }

  const view = leitura(dados);

  if (
    view.getUint32(8) !== 13 ||
    ascii(dados, 12, 4) !== "IHDR"
  ) {
    falhar("Cabecalho PNG invalido.");
  }

  const largura = view.getUint32(16);
  const altura = view.getUint32(20);

  verificarDimensoes(largura, altura);

  const profundidade = dados[24];
  const cor = dados[25];

  const combinacoes: Record<number, number[]> = {
    0: [1, 2, 4, 8, 16],
    2: [8, 16],
    3: [1, 2, 4, 8],
    4: [8, 16],
    6: [8, 16],
  };

  if (
    !combinacoes[cor]?.includes(profundidade) ||
    dados[26] !== 0 ||
    dados[27] !== 0 ||
    ![0, 1].includes(dados[28])
  ) {
    falhar("Parametros PNG invalidos.");
  }

  let posicao = 8;
  let quantidade = 0;
  let possuiIDAT = false;

  while (posicao + 12 <= dados.length) {
    quantidade++;

    if (quantidade > 10000) {
      falhar("PNG excessivamente complexo.");
    }

    const tamanho = view.getUint32(posicao);

    const tipo = ascii(
      dados,
      posicao + 4,
      4
    );

    const fim = posicao + 12 + tamanho;

    if (fim > dados.length) {
      falhar("Segmento PNG incompleto.");
    }

    if (!/^[A-Za-z]{4}$/.test(tipo)) {
      falhar("Segmento PNG invalido.");
    }

    if (
      tipo === "IHDR" &&
      posicao !== 8
    ) {
      falhar("Cabecalho PNG duplicado.");
    }

    if (
      ["acTL", "fcTL", "fdAT"].includes(tipo)
    ) {
      falhar("PNG animado nao permitido.");
    }

    if (tipo === "IDAT" && tamanho > 0) {
      possuiIDAT = true;
    }

    if (tipo === "IEND") {
      if (
        tamanho !== 0 ||
        !possuiIDAT ||
        fim !== dados.length
      ) {
        falhar("Final PNG invalido.");
      }

      return [largura, altura];
    }

    posicao = fim;
  }

  return falhar("PNG sem final valido.");
}

function inspecionarJPEG(
  dados: Uint8Array
): [number, number] {
  const view = leitura(dados);

  if (
    dados.length < 12 ||
    !corresponde(
      dados,
      dados.length - 2,
      [0xff, 0xd9]
    )
  ) {
    falhar("JPEG incompleto.");
  }

  const marcadoresSOF = new Set([
    0xc0, 0xc1, 0xc2, 0xc3,
    0xc5, 0xc6, 0xc7,
    0xc9, 0xca, 0xcb,
    0xcd, 0xce, 0xcf,
  ]);

  let posicao = 2;
  let quantidade = 0;

  let dimensoes: [number, number] | null = null;

  while (posicao < dados.length - 2) {
    quantidade++;

    if (quantidade > 10000) {
      falhar("JPEG excessivamente complexo.");
    }

    if (dados[posicao] !== 0xff) {
      falhar("Marcador JPEG invalido.");
    }

    while (
      posicao < dados.length &&
      dados[posicao] === 0xff
    ) {
      posicao++;
    }

    if (posicao >= dados.length) {
      falhar("Marcador JPEG incompleto.");
    }

    const marcador = dados[posicao++];

    if (
      marcador === 0x00 ||
      marcador === 0xd8 ||
      marcador === 0xd9 ||
      marcador === 0x01 ||
      (marcador >= 0xd0 && marcador <= 0xd7)
    ) {
      falhar("Marcador JPEG inesperado.");
    }

    if (posicao + 2 > dados.length) {
      falhar("Segmento JPEG incompleto.");
    }

    const tamanho = view.getUint16(posicao);
    const fim = posicao + tamanho;

    if (
      tamanho < 2 ||
      fim > dados.length - 2
    ) {
      falhar("Tamanho de segmento JPEG invalido.");
    }

    if (marcadoresSOF.has(marcador)) {
      if (tamanho < 11 || dimensoes !== null) {
        falhar("Cabecalho JPEG invalido.");
      }

      const altura = view.getUint16(posicao + 3);
      const largura = view.getUint16(posicao + 5);
      const componentes = dados[posicao + 7];

      if (
        componentes < 1 ||
        componentes > 4 ||
        tamanho !== 8 + 3 * componentes
      ) {
        falhar("Componentes JPEG invalidos.");
      }

      verificarDimensoes(largura, altura);

      dimensoes = [largura, altura];
    }

    if (marcador === 0xda) {
      if (
        dimensoes === null ||
        tamanho < 8 ||
        fim >= dados.length - 2
      ) {
        falhar("Dados JPEG invalidos.");
      }

      return dimensoes;
    }

    posicao = fim;
  }

  return falhar("JPEG sem dados de imagem.");
}

function inteiro24LE(
  dados: Uint8Array,
  inicio: number
): number {
  return dados[inicio] +
    dados[inicio + 1] * 256 +
    dados[inicio + 2] * 65536;
}

function inspecionarWebP(
  dados: Uint8Array
): [number, number] {
  if (dados.length < 20) {
    falhar("WebP incompleto.");
  }

  const view = leitura(dados);

  if (
    view.getUint32(4, true) + 8 !== dados.length
  ) {
    falhar("Tamanho RIFF invalido.");
  }

  let posicao = 12;
  let quantidade = 0;

  let canvas: [number, number] | null = null;
  let imagem: [number, number] | null = null;

  while (posicao + 8 <= dados.length) {
    quantidade++;

    if (quantidade > 10000) {
      falhar("WebP excessivamente complexo.");
    }

    const tipo = ascii(dados, posicao, 4);

    const tamanho = view.getUint32(
      posicao + 4,
      true
    );

    const inicio = posicao + 8;
    const fim = inicio + tamanho;
    const proximo = fim + (tamanho % 2);

    if (proximo > dados.length) {
      falhar("Segmento WebP incompleto.");
    }

    if (
      tipo === "ANIM" ||
      tipo === "ANMF"
    ) {
      falhar("WebP animado nao permitido.");
    }

    if (tipo === "VP8X") {
      if (
        tamanho !== 10 ||
        canvas !== null ||
        posicao !== 12
      ) {
        falhar("Cabecalho WebP invalido.");
      }

      if ((dados[inicio] & 0x02) !== 0) {
        falhar("WebP animado nao permitido.");
      }

      canvas = [
        1 + inteiro24LE(dados, inicio + 4),
        1 + inteiro24LE(dados, inicio + 7),
      ];

      verificarDimensoes(...canvas);
    }

    if (tipo === "VP8 ") {
      if (
        imagem !== null ||
        tamanho < 10 ||
        (dados[inicio] & 1) !== 0 ||
        !corresponde(
          dados,
          inicio + 3,
          [0x9d, 0x01, 0x2a]
        )
      ) {
        falhar("Cabecalho VP8 invalido.");
      }

      imagem = [
        view.getUint16(inicio + 6, true) & 0x3fff,
        view.getUint16(inicio + 8, true) & 0x3fff,
      ];

      verificarDimensoes(...imagem);
    }

    if (tipo === "VP8L") {
      if (
        imagem !== null ||
        tamanho < 5 ||
        dados[inicio] !== 0x2f
      ) {
        falhar("Cabecalho VP8L invalido.");
      }

      const bits = view.getUint32(
        inicio + 1,
        true
      );

      if ((bits >>> 29) !== 0) {
        falhar("Versao VP8L invalida.");
      }

      imagem = [
        1 + (bits & 0x3fff),
        1 + ((bits >>> 14) & 0x3fff),
      ];

      verificarDimensoes(...imagem);
    }

    posicao = proximo;
  }

  if (
    posicao !== dados.length ||
    imagem === null
  ) {
    falhar("WebP sem dados de imagem validos.");
  }

  if (
    canvas !== null &&
    (
      canvas[0] !== imagem[0] ||
      canvas[1] !== imagem[1]
    )
  ) {
    falhar("Dimensoes WebP conflitantes.");
  }

  return imagem;
}

export function inspecionarImagemBinaria(
  dados: Uint8Array,
  formatoDeclarado?: string
): MetadadosImagem {
  if (!(dados instanceof Uint8Array)) {
    falhar("Dados de imagem invalidos.");
  }

  if (
    dados.length === 0 ||
    dados.length > LIMITES_IMAGEM.bytes
  ) {
    falhar("Tamanho de arquivo nao permitido.");
  }

  let formato: FormatoImagem;
  let dimensoes: [number, number];

  if (
    corresponde(
      dados,
      0,
      [137, 80, 78, 71, 13, 10, 26, 10]
    )
  ) {
    formato = "image/png";
    dimensoes = inspecionarPNG(dados);
  } else if (
    corresponde(dados, 0, [0xff, 0xd8])
  ) {
    formato = "image/jpeg";
    dimensoes = inspecionarJPEG(dados);
  } else if (
    dados.length >= 12 &&
    ascii(dados, 0, 4) === "RIFF" &&
    ascii(dados, 8, 4) === "WEBP"
  ) {
    formato = "image/webp";
    dimensoes = inspecionarWebP(dados);
  } else {
    return falhar("Formato de imagem nao permitido.");
  }

  if (
    formatoDeclarado !== undefined &&
    formatoDeclarado !== "" &&
    (
      !formatoImagemPermitido(formatoDeclarado) ||
      formatoDeclarado !== formato
    )
  ) {
    falhar("Formato declarado difere do arquivo.");
  }

  verificarDimensoes(...dimensoes);

  return {
    formato,
    largura: dimensoes[0],
    altura: dimensoes[1],
    bytes: dados.length,
  };
}