import assert from "node:assert/strict";
import { crc32, deflateSync } from "node:zlib";
import test from "node:test";

import { criarCopiaCaderno } from "../src/lib/editor/caderno-backup.ts";
import { codificarDocumentoV2 } from "../src/lib/editor/document-format.ts";
import { lerBackupCompleto } from "../src/lib/editor/image-backup-recovery.ts";
import { criarZip } from "../src/lib/zip.ts";

const IMAGEM = "33333333-3333-4333-8333-333333333333";
const VERSAO = "2026-12-25T12:00:00.123456+00:00";
const decodificador = async () => ({ largura: 1, altura: 1 });
const id = (numero) =>
  `22222222-2222-4222-8222-${String(numero).padStart(12, "0")}`;

function parte(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo, "ascii"), dados]);
  const tamanho = Buffer.alloc(4);
  const crc = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);
  crc.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tamanho, corpo, crc]);
}

const ihdr = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0]);
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  parte("IHDR", ihdr),
  parte("IDAT", deflateSync(Buffer.from([0, 9, 50, 80, 255]))),
  parte("IEND", Buffer.alloc(0)),
]);

/** Lê o ZIP pelo índice central, conferindo o CRC de cada arquivo. */
async function abrirZip(blob) {
  const dados = Buffer.from(await blob.arrayBuffer());
  const fim = dados.length - 22;
  assert.equal(dados.readUInt32LE(fim), 0x06054b50);
  const arquivos = new Map();
  let posicao = dados.readUInt32LE(fim + 16);

  for (let i = 0; i < dados.readUInt16LE(fim + 10); i++) {
    assert.equal(dados.readUInt32LE(posicao), 0x02014b50);
    const tamanho = dados.readUInt32LE(posicao + 24);
    const letras = dados.readUInt16LE(posicao + 28);
    const local = dados.readUInt32LE(posicao + 42);
    const nome = dados.toString("utf8", posicao + 46, posicao + 46 + letras);
    assert.equal(dados.readUInt32LE(local), 0x04034b50);
    assert.equal(dados.toString("utf8", local + 30, local + 30 + letras), nome);
    const inicio = local + 30 + letras;
    const conteudo = dados.subarray(inicio, inicio + tamanho);
    assert.equal(crc32(conteudo), dados.readUInt32LE(posicao + 16));
    arquivos.set(nome, conteudo);
    posicao += 46 + letras;
  }

  assert.equal(posicao, fim);
  return arquivos;
}

const comImagem = codificarDocumentoV2({
  type: "doc",
  content: [
    {
      type: "image",
      attrs: {
        imageId: IMAGEM,
        alt: "",
        caption: "",
        widthPercent: 100,
        alignment: "center",
        originalWidth: 1,
        originalHeight: 1,
      },
    },
  ],
});

const paginas = {
  [id(1)]: { titulo: "Poções & Ervas", conteudo: comImagem, versao: VERSAO },
  [id(2)]: { titulo: "魔法", conteudo: "", versao: VERSAO },
  [id(3)]: { titulo: "../Fuga", conteudo: "Texto antigo", versao: VERSAO },
};

const caderno = {
  id: id(9),
  titulo: "Botânica",
  descricao: "Plantas noturnas",
  capitulos: [
    {
      id: id(11),
      titulo: "Início",
      arquivado: false,
      paginas: [
        { id: id(1), titulo: "Poções & Ervas", arquivada: false },
        { id: id(2), titulo: "魔法", arquivada: true },
      ],
    },
    { id: id(12), titulo: "Vazio", arquivado: false, paginas: [] },
    {
      id: id(13),
      titulo: "Início",
      arquivado: true,
      paginas: [{ id: id(3), titulo: "../Fuga", arquivada: false }],
    },
  ],
};

function servirImagem(t, resposta) {
  t.mock.method(globalThis, "fetch", async () => resposta());
}

const comPng = () =>
  new Response(png, { headers: { "Content-Type": "image/png" } });

test("a cópia leva tudo, na ordem, e cada página volta pelo editor", async (t) => {
  servirImagem(t, comPng);
  const passos = [];
  const copia = await criarCopiaCaderno(
    caderno,
    async (pagina) => paginas[pagina],
    (feitas, total) => passos.push(`${feitas}/${total}`),
    { decodificador }
  );

  assert.equal(copia.nome, "arcana-botanica-caderno.zip");
  assert.equal(copia.paginas, 3);
  assert.equal(copia.imagens, 1);
  assert.deepEqual(passos, ["0/3", "1/3", "2/3", "3/3"]);

  const arquivos = await abrirZip(copia.arquivo);
  assert.deepEqual(
    [...arquivos.keys()],
    [
      "leia-me.txt",
      "caderno.json",
      "01-inicio/01-pocoes-ervas.arcana",
      "01-inicio/02-pagina.arcana",
      "03-inicio/01-fuga.arcana",
    ]
  );

  const indice = JSON.parse(arquivos.get("caderno.json").toString());
  assert.equal(indice.formato, "arcana-caderno");
  assert.equal(indice.versao, 1);
  assert.equal(indice.caderno.descricao, "Plantas noturnas");
  assert.deepEqual(
    indice.capitulos.map(({ titulo, arquivado, paginas }) => [
      titulo,
      arquivado,
      paginas.length,
    ]),
    [["Início", false, 2], ["Vazio", false, 0], ["Início", true, 1]]
  );
  assert.equal(indice.capitulos[0].paginas[1].arquivada, true);

  for (const capitulo of indice.capitulos) {
    for (const pagina of capitulo.paginas) {
      const lida = await lerBackupCompleto(
        new Blob([arquivos.get(pagina.arquivo)]),
        pagina.id
      );
      assert.equal(lida.manifesto.pagina.titulo, pagina.titulo);
      assert.equal(
        lida.manifesto.pagina.conteudo,
        paginas[pagina.id].conteudo
      );
      assert.equal(lida.manifesto.pagina.versaoOriginal, VERSAO);

      for (const imagem of lida.imagens) {
        assert.deepEqual(
          Buffer.from(await imagem.arquivo.arrayBuffer()),
          png
        );
      }
    }
  }
});

test("sem uma página ou imagem não há cópia, e o aviso diz qual", async (t) => {
  servirImagem(t, () => new Response(null, { status: 404 }));
  const ler = async (pagina) => paginas[pagina];

  await assert.rejects(
    criarCopiaCaderno(caderno, ler, undefined, { decodificador }),
    /Página "Poções & Ervas", do capítulo "Início": Uma imagem/
  );
  await assert.rejects(
    criarCopiaCaderno(caderno, async () => {
      throw new Error("Sua sessão expirou.");
    }),
    /Poções.*Sua sessão expirou/
  );
});

test("caderno vazio, grande demais ou interrompido não gera cópia", async (t) => {
  servirImagem(t, comPng);
  const ler = async (pagina) => paginas[pagina];

  await assert.rejects(
    criarCopiaCaderno({ ...caderno, capitulos: [caderno.capitulos[1]] }, ler),
    /ainda não tem páginas/
  );
  await assert.rejects(
    criarCopiaCaderno(caderno, ler, undefined, { decodificador, limite: 100 }),
    /O caderno passa de/
  );
  await assert.rejects(
    criarCopiaCaderno(
      caderno,
      ler,
      () => {
        throw new Error("Cópia interrompida.");
      },
      { decodificador }
    ),
    /^Error: Cópia interrompida\.$/
  );
});

test("o ZIP aceita nomes com acento e arquivos vazios", async () => {
  const arquivos = await abrirZip(
    await criarZip([
      { nome: "poções/lua.txt", arquivo: new Blob(["ç"]) },
      { nome: "vazio.txt", arquivo: new Blob([]) },
    ])
  );
  assert.equal(arquivos.get("poções/lua.txt").toString(), "ç");
  assert.equal(arquivos.get("vazio.txt").length, 0);
});
