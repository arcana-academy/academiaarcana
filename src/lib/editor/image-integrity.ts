import {
  inspecionarImagemBinaria,
  type MetadadosImagem,
} from "./image-validation";

const TABELA_CRC32 = new Uint32Array(256);

for (let i = 0; i < 256; i++) {
  let crc = i;

  for (let j = 0; j < 8; j++) {
    crc = (crc >>> 1) ^
      ((crc & 1) ? 0xedb88320 : 0);
  }

  TABELA_CRC32[i] = crc >>> 0;
}

export function calcularCRC32(
  dados: Uint8Array
): number {
  let crc = 0xffffffff;

  for (const valor of dados) {
    crc = (crc >>> 8) ^
      TABELA_CRC32[(crc ^ valor) & 0xff];
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function verificarIntegridadePNG(
  dados: Uint8Array
): void {
  const view = new DataView(
    dados.buffer,
    dados.byteOffset,
    dados.byteLength
  );

  let posicao = 8;
  let possuiIDAT = false;
  let encerrouIDAT = false;
  let possuiPLTE = false;

  const tipoCor = dados[25];

  while (posicao + 12 <= dados.length) {
    const tamanho = view.getUint32(posicao);

    const inicioTipo = posicao + 4;
    const inicioDados = posicao + 8;
    const inicioCRC = inicioDados + tamanho;
    const fim = inicioCRC + 4;

    if (fim > dados.length) {
      throw new Error("Segmento PNG incompleto.");
    }

    const tipo = String.fromCharCode(
      ...dados.subarray(
        inicioTipo,
        inicioDados
      )
    );

    const crcEsperado = view.getUint32(
      inicioCRC
    );

    const crcCalculado = calcularCRC32(
      dados.subarray(
        inicioTipo,
        inicioCRC
      )
    );

    if (crcEsperado !== crcCalculado) {
      throw new Error(
        "Integridade CRC32 do PNG invalida."
      );
    }

    if (
      (dados[inicioTipo + 2] & 0x20) !== 0
    ) {
      throw new Error(
        "Segmento PNG reservado invalido."
      );
    }

    const critico =
      (dados[inicioTipo] & 0x20) === 0;

    if (
      critico &&
      !["IHDR", "PLTE", "IDAT", "IEND"].includes(tipo)
    ) {
      throw new Error(
        "Segmento critico PNG desconhecido."
      );
    }

    if (tipo === "PLTE") {
      if (
        possuiPLTE ||
        possuiIDAT ||
        tamanho < 3 ||
        tamanho > 768 ||
        tamanho % 3 !== 0 ||
        tipoCor === 0 ||
        tipoCor === 4
      ) {
        throw new Error(
          "Paleta PNG invalida."
        );
      }

      if (
        tipoCor === 3 &&
        tamanho / 3 > 2 ** dados[24]
      ) {
        throw new Error(
          "Paleta PNG excede a profundidade."
        );
      }

      possuiPLTE = true;
    }

    if (tipo === "IDAT") {
      if (encerrouIDAT) {
        throw new Error(
          "Segmentos IDAT nao consecutivos."
        );
      }

      if (tipoCor === 3 && !possuiPLTE) {
        throw new Error(
          "PNG indexado sem paleta."
        );
      }

      possuiIDAT = true;
    } else if (possuiIDAT) {
      encerrouIDAT = true;
    }

    if (tipo === "IEND") {
      return;
    }

    posicao = fim;
  }

  throw new Error("Final PNG invalido.");
}

export function verificarIntegridadeImagem(
  dados: Uint8Array,
  formatoDeclarado?: string
): MetadadosImagem {
  const metadados = inspecionarImagemBinaria(
    dados,
    formatoDeclarado
  );

  if (metadados.formato === "image/png") {
    verificarIntegridadePNG(dados);
  }

  return metadados;
}