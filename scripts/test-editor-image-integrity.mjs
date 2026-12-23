import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";

import {
  calcularCRC32,
  verificarIntegridadeImagem,
} from "../src/lib/editor/image-integrity.ts";

import {
  validarImagemLocal,
  decodificarNoNavegador,
} from "../src/lib/editor/image-decoding.ts";

import {
  LIMITES_IMAGEM,
} from "../src/lib/editor/image-security.ts";

let aprovados = 0;

async function teste(nome, executar) {
  await executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function bytes(...valores) {
  return Buffer.from(valores);
}

function juntar(...partes) {
  return Buffer.concat(partes);
}

function u32(valor) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(valor);
  return b;
}

// Implementacao independente para as fixtures.
function crcReferencia(dados) {
  let crc = 0xffffffff;

  for (const valor of dados) {
    crc ^= valor;

    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^
        ((crc & 1) ? 0xedb88320 : 0);
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function segmento(tipo, dados = Buffer.alloc(0)) {
  const corpo = juntar(
    Buffer.from(tipo, "ascii"),
    dados
  );

  return juntar(
    u32(dados.length),
    corpo,
    u32(crcReferencia(corpo))
  );
}

function png({
  cor = 6,
  profundidade = 8,
  antes = [],
  depois = [],
  dados = null,
} = {}) {
  const canais = {
    0: 1,
    2: 3,
    3: 1,
    4: 2,
    6: 4,
  }[cor];

  const pixels = Buffer.alloc(
    1 + Math.ceil(canais * profundidade / 8)
  );

  const comprimido =
    dados ?? deflateSync(pixels);

  return juntar(
    bytes(137, 80, 78, 71, 13, 10, 26, 10),

    segmento(
      "IHDR",
      juntar(
        u32(1),
        u32(1),
        bytes(
          profundidade,
          cor,
          0, 0, 0
        )
      )
    ),

    ...antes,

    segmento("IDAT", comprimido),

    ...depois,

    segmento("IEND")
  );
}

function blob(
  dados = png(),
  tipo = "image/png"
) {
  return new Blob(
    [dados],
    { type: tipo }
  );
}

function dimensoes(
  largura = 1,
  altura = 1
) {
  return async () => ({
    largura,
    altura,
  });
}

function aceitar(dados) {
  const resultado =
    verificarIntegridadeImagem(dados);

  assert.deepEqual(resultado, {
    formato: "image/png",
    largura: 1,
    altura: 1,
    bytes: dados.length,
  });
}

function rejeitar(dados) {
  assert.throws(() =>
    verificarIntegridadeImagem(dados)
  );
}

async function rejeitarLocal(
  arquivo,
  decoder = dimensoes()
) {
  await assert.rejects(() =>
    validarImagemLocal(
      arquivo,
      decoder
    )
  );
}

await teste("01 - CRC32 vetor conhecido", () => {
  assert.equal(
    calcularCRC32(
      Buffer.from("123456789")
    ),
    0xcbf43926
  );
});

await teste("02 - CRC32 vazio", () => {
  assert.equal(
    calcularCRC32(Buffer.alloc(0)),
    0
  );
});

await teste("03 - CRC32 referencia independente", () => {
  const dados = Buffer.from(
    Array.from(
      { length: 256 },
      (_, i) => i
    )
  );

  assert.equal(
    calcularCRC32(dados),
    crcReferencia(dados)
  );
});

await teste("04 - PNG RGBA com pixels comprimidos", () => {
  aceitar(png());
});

await teste("05 - PNG RGB", () => {
  aceitar(png({ cor: 2 }));
});

await teste("06 - PNG escala de cinza", () => {
  aceitar(png({ cor: 0 }));
});

await teste("07 - PNG com cinza e transparencia", () => {
  aceitar(png({ cor: 4 }));
});

await teste("08 - CRC do IHDR corrompido", () => {
  const dados = Buffer.from(png());

  dados[29] ^= 1;

  rejeitar(dados);
});

await teste("09 - CRC do IDAT corrompido", () => {
  const dados = Buffer.from(png());

  const tamanho = dados.readUInt32BE(33);
  const posicaoCRC = 41 + tamanho;

  dados[posicaoCRC] ^= 1;

  rejeitar(dados);
});

await teste("10 - CRC do IEND corrompido", () => {
  const dados = Buffer.from(png());

  dados[dados.length - 1] ^= 1;

  rejeitar(dados);
});

await teste("11 - Segmento critico desconhecido", () => {
  rejeitar(
    png({
      antes: [
        segmento("ABCD", bytes(1)),
      ],
    })
  );
});

await teste("12 - Segmento reservado invalido", () => {
  rejeitar(
    png({
      antes: [
        segmento("ABcD", bytes(1)),
      ],
    })
  );
});

await teste("13 - Segmento auxiliar desconhecido permitido", () => {
  aceitar(
    png({
      antes: [
        segmento("abCD", bytes(1)),
      ],
    })
  );
});

await teste("14 - PNG indexado com paleta", () => {
  aceitar(
    png({
      cor: 3,
      profundidade: 1,
      antes: [
        segmento("PLTE", bytes(0, 0, 0)),
      ],
    })
  );
});

await teste("15 - PNG indexado sem paleta", () => {
  rejeitar(
    png({
      cor: 3,
      profundidade: 1,
    })
  );
});

await teste("16 - Paleta duplicada", () => {
  const paleta =
    segmento("PLTE", bytes(0, 0, 0));

  rejeitar(
    png({
      antes: [paleta, paleta],
    })
  );
});

await teste("17 - Paleta com tamanho invalido", () => {
  rejeitar(
    png({
      antes: [
        segmento("PLTE", bytes(1, 2)),
      ],
    })
  );
});

await teste("18 - Paleta acima do limite", () => {
  rejeitar(
    png({
      antes: [
        segmento(
          "PLTE",
          Buffer.alloc(771)
        ),
      ],
    })
  );
});

await teste("19 - Paleta excede profundidade", () => {
  rejeitar(
    png({
      cor: 3,
      profundidade: 1,
      antes: [
        segmento(
          "PLTE",
          Buffer.alloc(9)
        ),
      ],
    })
  );
});

await teste("20 - Paleta proibida em escala de cinza", () => {
  rejeitar(
    png({
      cor: 0,
      antes: [
        segmento("PLTE", bytes(0, 0, 0)),
      ],
    })
  );
});

await teste("21 - Paleta posterior ao IDAT", () => {
  rejeitar(
    png({
      depois: [
        segmento("PLTE", bytes(0, 0, 0)),
      ],
    })
  );
});

await teste("22 - IDAT consecutivos permitidos", () => {
  const comprimido =
    deflateSync(Buffer.alloc(5));

  aceitar(
    png({
      dados: comprimido.subarray(0, 3),
      depois: [
        segmento(
          "IDAT",
          comprimido.subarray(3)
        ),
      ],
    })
  );
});

await teste("23 - IDAT nao consecutivos rejeitados", () => {
  rejeitar(
    png({
      depois: [
        segmento("abCD", bytes(1)),
        segmento("IDAT", bytes(2)),
      ],
    })
  );
});

await teste("24 - Validacao local com decoder simulado", async () => {
  const resultado =
    await validarImagemLocal(
      blob(),
      dimensoes()
    );

  assert.equal(
    resultado.metadados.formato,
    "image/png"
  );

  assert.equal(
    resultado.metadados.largura,
    1
  );

  assert.equal(
    resultado.metadados.altura,
    1
  );
});

await teste("25 - Bytes preservados no Blob normalizado", async () => {
  const original = png();

  const resultado =
    await validarImagemLocal(
      blob(original),
      dimensoes()
    );

  const restaurado = Buffer.from(
    await resultado.arquivo.arrayBuffer()
  );

  assert.deepEqual(
    restaurado,
    original
  );
});

await teste("26 - MIME vazio normalizado", async () => {
  const resultado =
    await validarImagemLocal(
      blob(png(), ""),
      dimensoes()
    );

  assert.equal(
    resultado.arquivo.type,
    "image/png"
  );
});

await teste("27 - MIME divergente rejeitado", async () => {
  await rejeitarLocal(
    blob(png(), "image/jpeg")
  );
});

await teste("28 - Arquivo vazio rejeitado", async () => {
  await rejeitarLocal(
    new Blob([])
  );
});

await teste("29 - Arquivo acima de 5 MiB rejeitado", async () => {
  await rejeitarLocal(
    new Blob([
      Buffer.alloc(
        LIMITES_IMAGEM.bytes + 1
      ),
    ])
  );
});

await teste("30 - Objeto que nao e Blob rejeitado", async () => {
  await rejeitarLocal(
    { size: 10, type: "image/png" }
  );
});

await teste("31 - Falha de integridade impede decoder", async () => {
  const dados = Buffer.from(png());

  dados[dados.length - 1] ^= 1;

  let chamadas = 0;

  await rejeitarLocal(
    blob(dados),
    async () => {
      chamadas++;
      return {
        largura: 1,
        altura: 1,
      };
    }
  );

  assert.equal(chamadas, 0);
});

await teste("32 - Falha do decoder propagada", async () => {
  await assert.rejects(
    () => validarImagemLocal(
      blob(),
      async () => {
        throw new Error("Falha simulada.");
      }
    ),
    /Falha simulada/
  );
});

await teste("33 - Largura decodificada conflitante", async () => {
  await rejeitarLocal(
    blob(),
    dimensoes(2, 1)
  );
});

await teste("34 - Altura decodificada conflitante", async () => {
  await rejeitarLocal(
    blob(),
    dimensoes(1, 2)
  );
});

await teste("35 - Dimensao decodificada zero", async () => {
  await rejeitarLocal(
    blob(),
    dimensoes(0, 1)
  );
});

await teste("36 - Dimensao decodificada excessiva", async () => {
  await rejeitarLocal(
    blob(),
    dimensoes(4097, 1)
  );
});

await teste("37 - Dimensoes nao inteiras rejeitadas", async () => {
  for (const largura of [
    NaN,
    Infinity,
    1.5,
    "1",
  ]) {
    await rejeitarLocal(
      blob(),
      dimensoes(largura, 1)
    );
  }
});

await teste("38 - Resposta ausente do decoder rejeitada", async () => {
  await rejeitarLocal(
    blob(),
    async () => null
  );
});

await teste("39 - API de decodificacao indisponivel", async () => {
  const anterior = Object.getOwnPropertyDescriptor(
    globalThis,
    "createImageBitmap"
  );

  try {
    Object.defineProperty(
      globalThis,
      "createImageBitmap",
      {
        configurable: true,
        writable: true,
        value: undefined,
      }
    );

    await assert.rejects(
      () => decodificarNoNavegador(blob()),
      /indisponivel/
    );
  } finally {
    if (anterior) {
      Object.defineProperty(
        globalThis,
        "createImageBitmap",
        anterior
      );
    } else {
      delete globalThis.createImageBitmap;
    }
  }
});

await teste("40 - Bitmap simulado liberado da memoria", async () => {
  const anterior = Object.getOwnPropertyDescriptor(
    globalThis,
    "createImageBitmap"
  );

  let fechamentos = 0;

  try {
    Object.defineProperty(
      globalThis,
      "createImageBitmap",
      {
        configurable: true,
        writable: true,

        value: async (arquivo, opcoes) => {
          assert.ok(arquivo instanceof Blob);

          assert.equal(
            opcoes.imageOrientation,
            "none"
          );

          return {
            width: 1,
            height: 1,

            close() {
              fechamentos++;
            },
          };
        },
      }
    );

    const resultado =
      await decodificarNoNavegador(blob());

    assert.deepEqual(resultado, {
      largura: 1,
      altura: 1,
    });

    assert.equal(fechamentos, 1);
  } finally {
    if (anterior) {
      Object.defineProperty(
        globalThis,
        "createImageBitmap",
        anterior
      );
    } else {
      delete globalThis.createImageBitmap;
    }
  }
});

assert.equal(aprovados, 40);

console.log(
  "TESTES_IMAGE_INTEGRITY=" +
  aprovados + "/40"
);