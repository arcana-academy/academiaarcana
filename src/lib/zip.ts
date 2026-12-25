export type EntradaZip = Readonly<{ nome: string; arquivo: Blob }>;

const TABELA_CRC = Uint32Array.from({ length: 256 }, (_, byte) => {
  let crc = byte;
  for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  return crc;
});

function calcularCrc32(dados: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of dados) crc = (crc >>> 8) ^ TABELA_CRC[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

/** Monta um registro do ZIP a partir de pares [bytes, valor]. */
function registro(campos: readonly (readonly [2 | 4, number])[]) {
  const dados = new Uint8Array(campos.reduce((soma, [n]) => soma + n, 0));
  const visao = new DataView(dados.buffer);
  let posicao = 0;

  for (const [bytes, valor] of campos) {
    if (bytes === 2) visao.setUint16(posicao, valor, true);
    else visao.setUint32(posicao, valor, true);
    posicao += bytes;
  }

  return dados;
}

/**
 * Junta os arquivos em um ZIP comum, sem compactar: as imagens já são
 * compactadas. Lê um arquivo por vez, para caber na memória do celular.
 */
export async function criarZip(
  entradas: readonly EntradaZip[],
  data = new Date()
): Promise<Blob> {
  if (entradas.length > 0xfffe) throw new Error("Arquivos demais para um ZIP.");

  const hora =
    (data.getHours() << 11) |
    (data.getMinutes() << 5) |
    (data.getSeconds() >> 1);
  const dia =
    ((data.getFullYear() - 1980) << 9) |
    ((data.getMonth() + 1) << 5) |
    data.getDate();
  const corpo: BlobPart[] = [];
  const indice: BlobPart[] = [];
  let posicao = 0;
  let tamanhoIndice = 0;

  for (const { nome, arquivo } of entradas) {
    const nomeBinario = new TextEncoder().encode(nome);
    const crc = calcularCrc32(new Uint8Array(await arquivo.arrayBuffer()));
    // Versão 2.0, nome em UTF-8 e sem compactação.
    const comuns = [
      [2, 20], [2, 0x0800], [2, 0], [2, hora], [2, dia], [4, crc],
      [4, arquivo.size], [4, arquivo.size], [2, nomeBinario.length], [2, 0],
    ] as const;
    const local = registro([[4, 0x04034b50], ...comuns]);
    const central = registro([
      [4, 0x02014b50], [2, 20], ...comuns,
      [2, 0], [2, 0], [2, 0], [4, 0], [4, posicao],
    ]);

    corpo.push(local, nomeBinario, arquivo);
    indice.push(central, nomeBinario);
    posicao += local.length + nomeBinario.length + arquivo.size;
    tamanhoIndice += central.length + nomeBinario.length;

    if (posicao + tamanhoIndice > 0xfffffffe) {
      throw new Error("Arquivo grande demais para um ZIP.");
    }
  }

  const fim = registro([
    [4, 0x06054b50], [2, 0], [2, 0], [2, entradas.length],
    [2, entradas.length], [4, tamanhoIndice], [4, posicao], [2, 0],
  ]);

  return new Blob([...corpo, ...indice, fim], { type: "application/zip" });
}
