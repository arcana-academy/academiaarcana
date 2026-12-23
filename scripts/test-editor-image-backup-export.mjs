import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";

import {
  criarBackupCompleto,
  nomeArquivoBackupCompleto,
} from "../src/lib/editor/image-backup-export.ts";

import {
  lerCabecalhoBackupCompleto,
  MIME_BACKUP_COMPLETO,
} from "../src/lib/editor/image-backup-format.ts";

import {
  validarManifestoBackupCompleto,
} from "../src/lib/editor/image-backup-manifest.ts";

import {
  RegistroLocalImagens,
} from "../src/lib/editor/image-local-registry.ts";

import {
  codificarDocumentoV2,
} from "../src/lib/editor/document-format.ts";

const PAGINA =
  "22222222-2222-4222-8222-222222222222";

const AUSENTE =
  "99999999-9999-4999-8999-999999999999";

const DATA = "2026-12-23T12:00:00.000Z";

let aprovados = 0;
let falhas = 0;

async function teste(nome, executar) {
  try {
    await executar();
    aprovados++;
    console.log("PASS - " + nome);
  } catch (erro) {
    falhas++;
    console.error("FAIL - " + nome);
    console.error(erro);
  }
}

function crc32(dados) {
  let crc = 0xffffffff;

  for (const byte of dados) {
    crc ^= byte;

    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^
        ((crc & 1) ? 0xedb88320 : 0);
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(tipo, dados) {
  const nome = Buffer.from(tipo, "ascii");
  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);

  const crc = Buffer.alloc(4);

  crc.writeUInt32BE(
    crc32(Buffer.concat([nome, dados]))
  );

  return Buffer.concat([
    tamanho, nome, dados, crc,
  ]);
}

function criarPNG(cor = 100) {
  const ihdr = Buffer.alloc(13);

  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);

  ihdr[8] = 8;
  ihdr[9] = 6;

  return new Blob([
    Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10,
    ]),
    chunk("IHDR", ihdr),
    chunk(
      "IDAT",
      deflateSync(
        Buffer.from([0, cor, 50, 80, 255])
      )
    ),
    chunk("IEND", Buffer.alloc(0)),
  ], {
    type: "image/png",
  });
}

function criarRegistro() {
  let contador = 0;

  return new RegistroLocalImagens({
    gerarId: () =>
      "11111111-1111-4111-8111-" +
      String(++contador).padStart(12, "0"),

    criarURL: () =>
      "blob:teste-" + contador,

    revogarURL: () => {},

    decodificador: async () => ({
      largura: 1,
      altura: 1,
    }),
  });
}

async function comRegistro(executar) {
  const registro = criarRegistro();

  try {
    await executar(registro);
  } finally {
    registro.encerrar();
  }
}

function atributos(id) {
  return {
    imageId: id,
    alt: "Imagem de teste",
    caption: "Legenda",
    widthPercent: 75,
    alignment: "center",
    originalWidth: 1,
    originalHeight: 1,
  };
}

function dados(ids = []) {
  return {
    paginaId: PAGINA,
    titulo: "Anotacoes Arcanas",
    versao: DATA,

    conteudo: codificarDocumentoV2({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "text",
              text: "Academia Arcana",
            },
          ],
        },

        ...ids.map(id => ({
          type: "image",
          attrs: atributos(id),
        })),
      ],
    }),
  };
}

async function interpretar(blob) {
  const cabecalho = new Uint8Array(
    await blob.slice(0, 12).arrayBuffer()
  );

  const tamanho =
    lerCabecalhoBackupCompleto(cabecalho);

  const texto = await blob
    .slice(12, 12 + tamanho)
    .text();

  const manifesto = JSON.parse(texto);

  let offset = 12 + tamanho;

  const imagens = [];

  for (const entrada of manifesto.imagens) {
    imagens.push(
      blob.slice(
        offset,
        offset + entrada.bytes,
        entrada.formato
      )
    );

    offset += entrada.bytes;
  }

  return {
    manifesto,
    imagens,
    offset,
    texto,
  };
}

await teste("01 - nome de arquivo normalizado", () => {
  assert.equal(
    nomeArquivoBackupCompleto("Caderno de Estudos"),
    "arcana-caderno-de-estudos-backup.arcana"
  );
});

await teste("02 - nome com acentos", () => {
  assert.equal(
    nomeArquivoBackupCompleto("Revis\u00e3o"),
    "arcana-revisao-backup.arcana"
  );
});

await teste("03 - nome vazio usa fallback", () => {
  assert.equal(
    nomeArquivoBackupCompleto("!!!"),
    "arcana-pagina-backup.arcana"
  );
});

await teste("04 - nome limitado a 80 caracteres", () => {
  assert.equal(
    nomeArquivoBackupCompleto("a".repeat(200)),
    "arcana-" + "a".repeat(80) + "-backup.arcana"
  );
});

await teste("05 - nome nao permite caminhos", () => {
  const nome =
    nomeArquivoBackupCompleto("../../pasta\\arquivo");

  assert.equal(nome.includes("/"), false);
  assert.equal(nome.includes("\\"), false);
});

await teste("06 - exporta documento sem imagens", async () => {
  await comRegistro(async registro => {
    const resultado =
      await criarBackupCompleto(dados(), registro);

    assert.ok(resultado.arquivo instanceof Blob);
    assert.equal(resultado.manifesto.imagens.length, 0);
  });
});

await teste("07 - preserva documento legado", async () => {
  await comRegistro(async registro => {
    const valor = dados();
    valor.conteudo = "Anotacao legada";

    const resultado =
      await criarBackupCompleto(valor, registro);

    assert.equal(
      resultado.manifesto.pagina.conteudo,
      valor.conteudo
    );
  });
});

await teste("08 - MIME do arquivo correto", async () => {
  await comRegistro(async registro => {
    const resultado =
      await criarBackupCompleto(dados(), registro);

    assert.equal(
      resultado.arquivo.type,
      MIME_BACKUP_COMPLETO
    );
  });
});

await teste("09 - preserva titulo pagina e revisao", async () => {
  await comRegistro(async registro => {
    const valor = dados();

    const resultado =
      await criarBackupCompleto(valor, registro);

    assert.equal(
      resultado.manifesto.pagina.id,
      valor.paginaId
    );

    assert.equal(
      resultado.manifesto.pagina.titulo,
      valor.titulo
    );

    assert.equal(
      resultado.manifesto.pagina.versaoOriginal,
      valor.versao
    );
  });
});

await teste("10 - preserva documento estruturado", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const valor = dados([imagem.id]);

    const resultado =
      await criarBackupCompleto(valor, registro);

    assert.equal(
      resultado.manifesto.pagina.conteudo,
      valor.conteudo
    );
  });
});

await teste("11 - exporta uma imagem", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id]), registro
      );

    assert.equal(
      resultado.manifesto.imagens.length, 1
    );

    assert.equal(
      resultado.manifesto.imagens[0].id,
      imagem.id
    );
  });
});

await teste("12 - preserva bytes originais", async () => {
  await comRegistro(async registro => {
    const original = criarPNG();

    const imagem =
      await registro.registrar(original);

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id]), registro
      );

    const lido =
      await interpretar(resultado.arquivo);

    assert.deepEqual(
      Buffer.from(
        await lido.imagens[0].arrayBuffer()
      ),
      Buffer.from(
        await original.arrayBuffer()
      )
    );
  });
});

await teste("13 - hash corresponde aos bytes reais", async () => {
  await comRegistro(async registro => {
    const original = criarPNG();

    const imagem =
      await registro.registrar(original);

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id]), registro
      );

    const esperado = createHash("sha256")
      .update(
        Buffer.from(await original.arrayBuffer())
      )
      .digest("hex");

    assert.equal(
      resultado.manifesto.imagens[0].sha256,
      esperado
    );
  });
});

await teste("14 - preserva dimensoes formato e tamanho", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id]), registro
      );

    const entrada =
      resultado.manifesto.imagens[0];

    assert.equal(entrada.largura, 1);
    assert.equal(entrada.altura, 1);
    assert.equal(entrada.formato, "image/png");

    assert.equal(
      entrada.bytes,
      imagem.arquivo.size
    );
  });
});

await teste("15 - tamanho binario exato", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id]), registro
      );

    const lido =
      await interpretar(resultado.arquivo);

    assert.equal(
      lido.offset,
      resultado.arquivo.size
    );
  });
});

await teste("16 - duas imagens distintas", async () => {
  await comRegistro(async registro => {
    const a =
      await registro.registrar(criarPNG(10));

    const b =
      await registro.registrar(criarPNG(20));

    const resultado =
      await criarBackupCompleto(
        dados([a.id, b.id]), registro
      );

    assert.equal(
      resultado.manifesto.imagens.length, 2
    );

    assert.notEqual(
      resultado.manifesto.imagens[0].sha256,
      resultado.manifesto.imagens[1].sha256
    );
  });
});

await teste("17 - imagem repetida usa um arquivo", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id, imagem.id]),
        registro
      );

    assert.equal(
      resultado.manifesto.imagens.length, 1
    );
  });
});

await teste("18 - ignora imagem nao referenciada", async () => {
  await comRegistro(async registro => {
    const a =
      await registro.registrar(criarPNG(10));

    await registro.registrar(criarPNG(20));

    const resultado =
      await criarBackupCompleto(
        dados([a.id]), registro
      );

    assert.equal(
      resultado.manifesto.imagens.length, 1
    );

    assert.equal(
      resultado.manifesto.imagens[0].id,
      a.id
    );
  });
});

await teste("19 - manifesto nao inclui URL temporaria", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id]), registro
      );

    const lido =
      await interpretar(resultado.arquivo);

    assert.equal(
      lido.texto.includes("blob:teste-"),
      false
    );
  });
});

await teste("20 - manifesto binario passa na validacao", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const resultado =
      await criarBackupCompleto(
        dados([imagem.id]), registro
      );

    const lido =
      await interpretar(resultado.arquivo);

    const validado =
      validarManifestoBackupCompleto(
        lido.manifesto, PAGINA
      );

    assert.deepEqual(
      validado,
      resultado.manifesto
    );
  });
});

await teste("21 - rejeita imagem ausente", async () => {
  await comRegistro(async registro => {
    await assert.rejects(() =>
      criarBackupCompleto(
        dados([AUSENTE]), registro
      )
    );
  });
});

await teste("22 - rejeita registro encerrado", async () => {
  const registro = criarRegistro();
  registro.encerrar();

  await assert.rejects(() =>
    criarBackupCompleto(dados(), registro)
  );
});

await teste("23 - rejeita documento invalido", async () => {
  await comRegistro(async registro => {
    const valor = dados();

    valor.conteudo =
      "ARCANA_DOCUMENT:999:{}";

    await assert.rejects(() =>
      criarBackupCompleto(valor, registro)
    );
  });
});

await teste("24 - rejeita titulo vazio", async () => {
  await comRegistro(async registro => {
    const valor = dados();
    valor.titulo = " ";

    await assert.rejects(() =>
      criarBackupCompleto(valor, registro)
    );
  });
});

await teste("25 - rejeita revisao invalida", async () => {
  await comRegistro(async registro => {
    const valor = dados();
    valor.versao = "invalida";

    await assert.rejects(() =>
      criarBackupCompleto(valor, registro)
    );
  });
});

await teste("26 - rejeita dimensoes divergentes", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const valor = dados();

    valor.conteudo = codificarDocumentoV2({
      type: "doc",
      content: [
        {
          type: "image",
          attrs: {
            ...atributos(imagem.id),
            originalWidth: 2,
          },
        },
      ],
    });

    await assert.rejects(() =>
      criarBackupCompleto(valor, registro)
    );
  });
});

await teste("27 - encerramento durante exportacao", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const promessa =
      criarBackupCompleto(
        dados([imagem.id]), registro
      );

    registro.encerrar();

    await assert.rejects(promessa);
  });
});

await teste("28 - remocao durante exportacao", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const promessa =
      criarBackupCompleto(
        dados([imagem.id]), registro
      );

    registro.liberarImagemNaoInserida(
      imagem.id
    );

    await assert.rejects(promessa);
  });
});

await teste("29 - exportacao preserva registro", async () => {
  await comRegistro(async registro => {
    const imagem =
      await registro.registrar(criarPNG());

    const quantidade = registro.quantidade;
    const bytes = registro.totalBytes;

    await criarBackupCompleto(
      dados([imagem.id]), registro
    );

    assert.equal(
      registro.quantidade, quantidade
    );

    assert.equal(
      registro.totalBytes, bytes
    );

    assert.equal(
      registro.obter(imagem.id), imagem
    );

    assert.equal(registro.ativo, true);
  });
});

await teste("30 - exporta 20 imagens distintas", async () => {
  await comRegistro(async registro => {
    const ids = [];

    for (let i = 0; i < 20; i++) {
      const imagem =
        await registro.registrar(criarPNG(i));

      ids.push(imagem.id);
    }

    const resultado =
      await criarBackupCompleto(
        dados(ids), registro
      );

    const lido =
      await interpretar(resultado.arquivo);

    assert.equal(
      lido.manifesto.imagens.length, 20
    );

    assert.equal(lido.imagens.length, 20);

    assert.equal(
      lido.offset,
      resultado.arquivo.size
    );

    for (let i = 0; i < 20; i++) {
      const entrada =
        lido.manifesto.imagens[i];

      const hash = createHash("sha256")
        .update(
          Buffer.from(
            await lido.imagens[i].arrayBuffer()
          )
        )
        .digest("hex");

      assert.equal(hash, entrada.sha256);
    }
  });
});

console.log("\nTOTAL=" + (aprovados + falhas));
console.log("PASS=" + aprovados);
console.log("FAIL=" + falhas);

if (falhas !== 0 || aprovados !== 30) {
  process.exitCode = 1;
}
