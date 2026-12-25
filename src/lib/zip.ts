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

/**
 * Lê um ZIP criado por criarZip, que pode ter sido alterado: confere a
 * estrutura toda e só entrega um arquivo depois de conferir o CRC dele.
 */
export async function lerZip(
  arquivo: Blob
): Promise<ReadonlyMap<string, () => Promise<Blob>>> {
  const recusar = (): never => {
    throw new Error(
      "Este não é o arquivo ZIP original ou ele está incompleto. " +
        "Use o arquivo como foi baixado, sem descompactar nem alterar."
    );
  };
  const ler = async (inicio: number, tamanho: number) => {
    if (inicio < 0 || inicio + tamanho > arquivo.size) recusar();
    return new DataView(
      await arquivo.slice(inicio, inicio + tamanho).arrayBuffer()
    );
  };

  const fim = await ler(arquivo.size - 22, 22);
  const quantidade = fim.getUint16(10, true);
  const tamanhoIndice = fim.getUint32(12, true);
  const inicioIndice = fim.getUint32(16, true);

  if (
    fim.getUint32(0, true) !== 0x06054b50 ||
    inicioIndice + tamanhoIndice !== arquivo.size - 22
  ) {
    recusar();
  }

  const indice = await ler(inicioIndice, tamanhoIndice);
  const entradas = new Map<string, () => Promise<Blob>>();
  let posicao = 0;
  let total = 0;

  for (let i = 0; i < quantidade; i++) {
    if (
      posicao + 46 > tamanhoIndice ||
      indice.getUint32(posicao, true) !== 0x02014b50 ||
      indice.getUint16(posicao + 10, true) !== 0
    ) {
      recusar();
    }

    const crc = indice.getUint32(posicao + 16, true);
    const tamanho = indice.getUint32(posicao + 24, true);
    const letras = indice.getUint16(posicao + 28, true);
    const extras =
      indice.getUint16(posicao + 30, true) + indice.getUint16(posicao + 32, true);
    const local = indice.getUint32(posicao + 42, true);

    total += tamanho;

    if (
      extras !== 0 ||
      posicao + 46 + letras > tamanhoIndice ||
      total > inicioIndice
    ) {
      recusar();
    }

    const nome = new TextDecoder().decode(
      new Uint8Array(indice.buffer, posicao + 46, letras)
    );

    if (entradas.has(nome)) recusar();

    entradas.set(nome, async () => {
      const cabecalho = await ler(local, 30);
      const inicio = local + 30 + letras;

      if (
        cabecalho.getUint32(0, true) !== 0x04034b50 ||
        cabecalho.getUint16(26, true) !== letras ||
        cabecalho.getUint16(28, true) !== 0 ||
        inicio + tamanho > inicioIndice
      ) {
        recusar();
      }

      const conteudo = arquivo.slice(inicio, inicio + tamanho);
      const dados = new Uint8Array(await conteudo.arrayBuffer());

      if (calcularCrc32(dados) !== crc) recusar();

      return conteudo;
    });
    posicao += 46 + letras;
  }

  if (posicao !== tamanhoIndice) recusar();

  return entradas;
}
