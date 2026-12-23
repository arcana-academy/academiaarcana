import assert from "node:assert/strict";

import {
  inspecionarImagemBinaria,
} from "../src/lib/editor/image-validation.ts";

import {
  LIMITES_IMAGEM,
} from "../src/lib/editor/image-security.ts";

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function bytes(...valores) {
  return Buffer.from(valores);
}

function u32BE(valor) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(valor);
  return b;
}

function u32LE(valor) {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(valor);
  return b;
}

function u16BE(valor) {
  const b = Buffer.alloc(2);
  b.writeUInt16BE(valor);
  return b;
}

function u16LE(valor) {
  const b = Buffer.alloc(2);
  b.writeUInt16LE(valor);
  return b;
}

function u24LE(valor) {
  const b = Buffer.alloc(3);
  b.writeUIntLE(valor, 0, 3);
  return b;
}

function juntar(...partes) {
  return Buffer.concat(partes);
}

function crc32(dados) {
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

function segmentoPNG(tipo, dados = Buffer.alloc(0)) {
  const corpo = juntar(
    Buffer.from(tipo, "ascii"),
    dados
  );

  return juntar(
    u32BE(dados.length),
    corpo,
    u32BE(crc32(corpo))
  );
}

function cabecalhoPNG(
  largura = 1200,
  altura = 800,
  parametros = [8, 6, 0, 0, 0]
) {
  return segmentoPNG(
    "IHDR",
    juntar(
      u32BE(largura),
      u32BE(altura),
      Buffer.from(parametros)
    )
  );
}

function png({
  largura = 1200,
  altura = 800,
  parametros = [8, 6, 0, 0, 0],
  segmentos = [],
  idat = true,
  iend = true,
} = {}) {
  return juntar(
    bytes(137, 80, 78, 71, 13, 10, 26, 10),

    cabecalhoPNG(
      largura,
      altura,
      parametros
    ),

    ...segmentos,

    ...(idat
      ? [segmentoPNG("IDAT", bytes(1, 2, 3))]
      : []),

    ...(iend
      ? [segmentoPNG("IEND")]
      : [])
  );
}

function segmentoJPEG(marcador, dados) {
  return juntar(
    bytes(0xff, marcador),
    u16BE(dados.length + 2),
    dados
  );
}

function jpeg({
  largura = 1200,
  altura = 800,
  marcador = 0xc0,
  sof = true,
  sos = true,
  eoi = true,
  componentes = 3,
} = {}) {
  const cabecalho = juntar(
    bytes(8),
    u16BE(altura),
    u16BE(largura),
    bytes(componentes),

    ...Array.from(
      { length: componentes },
      (_, i) => bytes(i + 1, 0x11, 0)
    )
  );

  const scan = bytes(
    3,
    1, 0,
    2, 0,
    3, 0,
    0, 63, 0
  );

  return juntar(
    bytes(0xff, 0xd8),

    ...(sof
      ? [segmentoJPEG(marcador, cabecalho)]
      : []),

    ...(sos
      ? [
          segmentoJPEG(0xda, scan),
          bytes(1, 2, 3),
        ]
      : []),

    ...(eoi
      ? [bytes(0xff, 0xd9)]
      : [])
  );
}

function segmentoWebP(tipo, dados) {
  return juntar(
    Buffer.from(tipo, "ascii"),
    u32LE(dados.length),
    dados,

    ...(dados.length % 2
      ? [bytes(0)]
      : [])
  );
}

function riff(...segmentos) {
  const corpo = juntar(
    Buffer.from("WEBP", "ascii"),
    ...segmentos
  );

  return juntar(
    Buffer.from("RIFF", "ascii"),
    u32LE(corpo.length),
    corpo
  );
}

function vp8(
  largura = 1200,
  altura = 800
) {
  return segmentoWebP(
    "VP8 ",
    juntar(
      bytes(0, 0, 0, 0x9d, 0x01, 0x2a),
      u16LE(largura),
      u16LE(altura),
      bytes(1, 2, 3)
    )
  );
}

function vp8l(
  largura = 1200,
  altura = 800
) {
  const bits =
    ((largura - 1) |
      ((altura - 1) << 14)) >>> 0;

  return segmentoWebP(
    "VP8L",
    juntar(
      bytes(0x2f),
      u32LE(bits),
      bytes(1, 2, 3)
    )
  );
}

function vp8x(
  largura = 1200,
  altura = 800,
  flags = 0
) {
  return segmentoWebP(
    "VP8X",
    juntar(
      bytes(flags, 0, 0, 0),
      u24LE(largura - 1),
      u24LE(altura - 1)
    )
  );
}

function aceitar(
  dados,
  formato,
  largura = 1200,
  altura = 800,
  declarado = formato
) {
  const resultado =
    inspecionarImagemBinaria(
      dados,
      declarado
    );

  assert.deepEqual(resultado, {
    formato,
    largura,
    altura,
    bytes: dados.length,
  });
}

function rejeitar(dados, formato) {
  assert.throws(() =>
    inspecionarImagemBinaria(
      dados,
      formato
    )
  );
}

teste("01 - Estrutura PNG reconhecida", () => {
  aceitar(png(), "image/png");
});

teste("02 - Estrutura JPEG reconhecida", () => {
  aceitar(jpeg(), "image/jpeg");
});

teste("03 - Estrutura WebP VP8 reconhecida", () => {
  aceitar(riff(vp8()), "image/webp");
});

teste("04 - Estrutura WebP VP8L reconhecida", () => {
  aceitar(riff(vp8l()), "image/webp");
});

teste("05 - Estrutura WebP estendida reconhecida", () => {
  aceitar(
    riff(vp8x(), vp8()),
    "image/webp"
  );
});

teste("06 - Arquivo vazio rejeitado", () => {
  rejeitar(Buffer.alloc(0));
});

teste("07 - Arquivo acima de 5 MiB rejeitado", () => {
  rejeitar(
    Buffer.alloc(LIMITES_IMAGEM.bytes + 1)
  );
});

teste("08 - Tipo de dados incorreto rejeitado", () => {
  rejeitar("imagem.png");
});

teste("09 - SVG rejeitado", () => {
  rejeitar(
    Buffer.from("<svg></svg>")
  );
});

teste("10 - GIF rejeitado", () => {
  rejeitar(
    Buffer.from("GIF89a")
  );
});

teste("11 - HTML rejeitado", () => {
  rejeitar(
    Buffer.from("<html></html>")
  );
});

teste("12 - PDF rejeitado", () => {
  rejeitar(
    Buffer.from("%PDF-1.7")
  );
});

teste("13 - MIME divergente rejeitado", () => {
  rejeitar(png(), "image/jpeg");
});

teste("14 - MIME proibido rejeitado", () => {
  rejeitar(png(), "image/svg+xml");
});

teste("15 - MIME vazio permite deteccao binaria", () => {
  aceitar(
    png(),
    "image/png",
    1200,
    800,
    ""
  );
});

teste("16 - MIME ausente permite deteccao binaria", () => {
  const resultado =
    inspecionarImagemBinaria(png());

  assert.equal(
    resultado.formato,
    "image/png"
  );
});

teste("17 - PNG com dimensoes minimas", () => {
  aceitar(
    png({ largura: 1, altura: 1 }),
    "image/png",
    1,
    1
  );
});

teste("18 - PNG com dimensoes maximas", () => {
  aceitar(
    png({ largura: 4096, altura: 4096 }),
    "image/png",
    4096,
    4096
  );
});

teste("19 - PNG com largura excessiva rejeitado", () => {
  rejeitar(png({ largura: 4097 }));
});

teste("20 - PNG com altura excessiva rejeitado", () => {
  rejeitar(png({ altura: 4097 }));
});

teste("21 - PNG com dimensao zero rejeitado", () => {
  rejeitar(png({ largura: 0 }));
});

teste("22 - PNG truncado rejeitado", () => {
  rejeitar(png().subarray(0, 30));
});

teste("23 - PNG sem IDAT rejeitado", () => {
  rejeitar(png({ idat: false }));
});

teste("24 - PNG sem IEND rejeitado", () => {
  rejeitar(png({ iend: false }));
});

teste("25 - PNG com bytes posteriores ao IEND rejeitado", () => {
  rejeitar(juntar(png(), bytes(1)));
});

teste("26 - PNG com profundidade invalida rejeitado", () => {
  rejeitar(
    png({ parametros: [3, 6, 0, 0, 0] })
  );
});

teste("27 - PNG com compressao invalida rejeitado", () => {
  rejeitar(
    png({ parametros: [8, 6, 1, 0, 0] })
  );
});

teste("28 - PNG com IHDR duplicado rejeitado", () => {
  rejeitar(
    png({
      segmentos: [cabecalhoPNG()],
    })
  );
});

teste("29 - PNG animado rejeitado", () => {
  rejeitar(
    png({
      segmentos: [
        segmentoPNG("acTL", Buffer.alloc(8)),
      ],
    })
  );
});

teste("30 - PNG com segmento truncado rejeitado", () => {
  const dados = Buffer.from(png());

  dados.writeUInt32BE(999999, 33);

  rejeitar(dados);
});

teste("31 - JPEG progressivo reconhecido", () => {
  aceitar(
    jpeg({ marcador: 0xc2 }),
    "image/jpeg"
  );
});

teste("32 - JPEG com dimensoes maximas", () => {
  aceitar(
    jpeg({ largura: 4096, altura: 4096 }),
    "image/jpeg",
    4096,
    4096
  );
});

teste("33 - JPEG com largura excessiva rejeitado", () => {
  rejeitar(jpeg({ largura: 4097 }));
});

teste("34 - JPEG com altura zero rejeitado", () => {
  rejeitar(jpeg({ altura: 0 }));
});

teste("35 - JPEG sem SOF rejeitado", () => {
  rejeitar(jpeg({ sof: false }));
});

teste("36 - JPEG sem SOS rejeitado", () => {
  rejeitar(jpeg({ sos: false }));
});

teste("37 - JPEG sem EOI rejeitado", () => {
  rejeitar(jpeg({ eoi: false }));
});

teste("38 - JPEG com componentes excessivos rejeitado", () => {
  rejeitar(jpeg({ componentes: 5 }));
});

teste("39 - JPEG com segmento invalido rejeitado", () => {
  const dados = Buffer.from(jpeg());

  dados.writeUInt16BE(65535, 4);

  rejeitar(dados);
});

teste("40 - JPEG com bytes posteriores ao EOI rejeitado", () => {
  rejeitar(juntar(jpeg(), bytes(1)));
});

teste("41 - WebP VP8 com dimensoes maximas", () => {
  aceitar(
    riff(vp8(4096, 4096)),
    "image/webp",
    4096,
    4096
  );
});

teste("42 - WebP VP8L com dimensoes maximas", () => {
  aceitar(
    riff(vp8l(4096, 4096)),
    "image/webp",
    4096,
    4096
  );
});

teste("43 - WebP com largura excessiva rejeitado", () => {
  rejeitar(riff(vp8(4097, 800)));
});

teste("44 - WebP VP8L com altura excessiva rejeitado", () => {
  rejeitar(riff(vp8l(1200, 4097)));
});

teste("45 - WebP com tamanho RIFF invalido rejeitado", () => {
  const dados = Buffer.from(riff(vp8()));

  dados.writeUInt32LE(0, 4);

  rejeitar(dados);
});

teste("46 - WebP sem imagem rejeitado", () => {
  rejeitar(riff(vp8x()));
});

teste("47 - WebP com imagens duplicadas rejeitado", () => {
  rejeitar(riff(vp8(), vp8l()));
});

teste("48 - WebP com dimensoes conflitantes rejeitado", () => {
  rejeitar(
    riff(vp8x(100, 100), vp8())
  );
});

teste("49 - WebP animado rejeitado", () => {
  rejeitar(
    riff(vp8x(1200, 800, 0x02), vp8())
  );

  rejeitar(
    riff(
      segmentoWebP("ANIM", Buffer.alloc(6)),
      vp8()
    )
  );
});

teste("50 - Leitura respeita deslocamento do buffer", () => {
  const original = png();

  const maior = juntar(
    bytes(9, 9, 9, 9),
    original,
    bytes(8, 8, 8)
  );

  const recorte = maior.subarray(
    4,
    4 + original.length
  );

  aceitar(recorte, "image/png");
});

assert.equal(aprovados, 50);

console.log(
  "TESTES_IMAGE_VALIDATION=" +
  aprovados + "/50"
);