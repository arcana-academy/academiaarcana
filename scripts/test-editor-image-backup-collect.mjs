import assert from "node:assert/strict";
import { deflateSync, crc32 } from "node:zlib";
import test from "node:test";

import { reunirImagensBackup } from "../src/lib/editor/image-backup-collect.ts";
import {
  ehBackupCompleto,
  lerBackupCompleto,
  restaurarImagensBackup,
} from "../src/lib/editor/image-backup-recovery.ts";
import { RegistroLocalImagens } from "../src/lib/editor/image-local-registry.ts";
import { criarBackupCompleto } from "../src/lib/editor/image-backup-export.ts";
import { codificarDocumentoV2 } from "../src/lib/editor/document-format.ts";
import { enderecoImagem } from "../src/lib/editor/image-storage.ts";

const PAGINA = "22222222-2222-4222-8222-222222222222";
const LOCAL = "11111111-1111-4111-8111-111111111111";
const GUARDADA = "33333333-3333-4333-8333-333333333333";

const decodificador = async () => ({ largura: 1, altura: 1 });

function parte(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
  const tamanho = Buffer.alloc(4);
  const crc = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, crc]);
}

function png(cor) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    parte("IHDR", ihdr),
    parte("IDAT", deflateSync(Buffer.from([0, cor, 50, 80, 255]))),
    parte("IEND", Buffer.alloc(0)),
  ]);
}

const conteudo = codificarDocumentoV2({
  type: "doc",
  content: [LOCAL, GUARDADA].map((imageId) => ({
    type: "image",
    attrs: {
      imageId,
      alt: "",
      caption: "",
      widthPercent: 100,
      alignment: "center",
      originalWidth: 1,
      originalHeight: 1,
    },
  })),
});

const registro = {
  ativo: true,
  obter: (id) =>
    id === LOCAL
      ? {
          id,
          arquivo: new Blob([png(10)], { type: "image/png" }),
          metadados: {
            formato: "image/png",
            largura: 1,
            altura: 1,
            bytes: png(10).length,
          },
          urlTemporaria: "blob:local",
        }
      : undefined,
};

function responder(t, resposta) {
  const pedidos = [];
  t.mock.method(globalThis, "fetch", async (endereco) => {
    pedidos.push(endereco);
    return resposta();
  });
  return pedidos;
}

const reunir = () =>
  reunirImagensBackup(PAGINA, conteudo, registro, decodificador);

test("junta a imagem desta sessão e a guardada, na ida e volta", async (t) => {
  const pedidos = responder(
    t,
    () => new Response(png(20), { headers: { "Content-Type": "image/png" } })
  );

  const { arquivo, manifesto } = await criarBackupCompleto(
    {
      paginaId: PAGINA,
      titulo: "Página",
      conteudo,
      versao: "2026-12-25T12:00:00.123456+00:00",
    },
    await reunir()
  );

  // Só a que falta nesta sessão é pedida ao servidor.
  assert.deepEqual(pedidos, [enderecoImagem(PAGINA, GUARDADA)]);

  const bytes = Buffer.from(await arquivo.arrayBuffer());
  let posicao = 12 + bytes.readUInt32BE(8);
  for (const { id, bytes: tamanho } of manifesto.imagens) {
    const fim = posicao + tamanho;
    assert.deepEqual(
      bytes.subarray(posicao, fim),
      png(id === LOCAL ? 10 : 20)
    );
    posicao = fim;
  }
  assert.equal(manifesto.imagens.length, 2);
  assert.equal(posicao, bytes.length);
});

for (const [nome, resposta, esperado] of [
  ["ausente", () => new Response(null, { status: 404 }), /não está disponível/],
  ["sem sessão", () => new Response(null, { status: 401 }), /sessão expirou/],
  [
    "danificada",
    () =>
      new Response(png(20).subarray(0, 40), {
        headers: { "Content-Type": "image/png" },
      }),
    /danificada/,
  ],
  [
    "sem rede",
    () => {
      throw new TypeError("rede");
    },
    /comunicação/,
  ],
]) {
  test(`imagem ${nome} impede a cópia`, async (t) => {
    responder(t, resposta);
    await assert.rejects(reunir(), esperado);
  });
}

async function criarCopia(t) {
  responder(
    t,
    () => new Response(png(20), { headers: { "Content-Type": "image/png" } })
  );
  const { arquivo } = await criarBackupCompleto(
    {
      paginaId: PAGINA,
      titulo: "Página",
      conteudo,
      versao: "2026-12-25T12:00:00.123456+00:00",
    },
    await reunir()
  );
  return Buffer.from(await arquivo.arrayBuffer());
}

test("a cópia lida de volta devolve o texto e as imagens", async (t) => {
  const bytes = await criarCopia(t);
  const arquivo = new Blob([bytes]);
  assert.equal(await ehBackupCompleto(arquivo), true);
  assert.equal(await ehBackupCompleto(new Blob(["{}"])), false);

  const { manifesto, imagens } = await lerBackupCompleto(arquivo, PAGINA);
  assert.equal(manifesto.pagina.conteudo, conteudo);
  assert.equal(manifesto.pagina.titulo, "Página");
  assert.equal(imagens.length, 2);
  for (const { entrada, arquivo: imagem } of imagens) {
    assert.equal(imagem.type, "image/png");
    assert.deepEqual(
      Buffer.from(await imagem.arrayBuffer()),
      png(entrada.id === LOCAL ? 10 : 20)
    );
  }
});

test("cópia cortada, alterada, aumentada ou de outra página é recusada", async (t) => {
  const bytes = await criarCopia(t);
  const ler = (dados, pagina = PAGINA) =>
    lerBackupCompleto(new Blob([dados]), pagina);

  for (const tamanho of [0, 5, 12, 40, bytes.length - 1]) {
    await assert.rejects(ler(bytes.subarray(0, tamanho)), `corte ${tamanho}`);
  }
  // Um byte trocado em cada parte: assinatura, manifesto e imagem.
  for (const posicao of [0, 14, bytes.length - 30]) {
    const alterado = Buffer.from(bytes);
    alterado[posicao] ^= 1;
    await assert.rejects(ler(alterado), `byte ${posicao}`);
  }
  await assert.rejects(ler(Buffer.concat([bytes, Buffer.from([0])])), /alterado/);
  await assert.rejects(ler(bytes, LOCAL), /outra pagina/);
});

test("as imagens voltam com o mesmo identificador, sem trocar as guardadas", async (t) => {
  const { imagens } = await lerBackupCompleto(
    new Blob([await criarCopia(t)]),
    PAGINA
  );
  const criar = (decodificar = decodificador) =>
    new RegistroLocalImagens({
      criarURL: () => "blob:teste",
      revogarURL: () => {},
      decodificador: decodificar,
    });

  const sessao = criar();
  const desfazer = await restaurarImagensBackup(
    imagens,
    sessao,
    new Set([GUARDADA])
  );
  assert.deepEqual(sessao.listar().map(({ id }) => id), [LOCAL]);
  desfazer();
  assert.equal(sessao.quantidade, 0);

  // Se a segunda falhar, a primeira também sai da sessão.
  let vez = 0;
  const falha = criar(async () => {
    if (++vez === 2) throw new Error("falhou");
    return { largura: 1, altura: 1 };
  });
  await assert.rejects(restaurarImagensBackup(imagens, falha, new Set()));
  assert.equal(falha.quantidade, 0);
});
