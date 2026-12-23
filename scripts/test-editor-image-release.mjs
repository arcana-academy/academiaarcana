import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";

import {
  RegistroLocalImagens,
  LIMITES_REGISTRO_LOCAL,
} from "../src/lib/editor/image-local-registry.ts";

import {
  calcularCRC32,
} from "../src/lib/editor/image-integrity.ts";

function chunk(tipo, dados) {
  const nome = Buffer.from(tipo, "ascii");
  const tamanho = Buffer.alloc(4);

  tamanho.writeUInt32BE(dados.length);

  const crc = Buffer.alloc(4);

  crc.writeUInt32BE(
    calcularCRC32(
      Buffer.concat([nome, dados])
    ) >>> 0
  );

  return Buffer.concat([
    tamanho,
    nome,
    dados,
    crc,
  ]);
}

function png() {
  const assinatura = Buffer.from([
    137, 80, 78, 71, 13, 10, 26, 10,
  ]);

  const ihdr = Buffer.alloc(13);

  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);

  ihdr[8] = 8;
  ihdr[9] = 6;

  const idat = deflateSync(
    Buffer.from([0, 255, 0, 0, 255])
  );

  return new Blob(
    [
      assinatura,
      chunk("IHDR", ihdr),
      chunk("IDAT", idat),
      chunk("IEND", Buffer.alloc(0)),
    ],
    { type: "image/png" }
  );
}

function ambiente() {
  let contador = 0;
  let falharRevogacao = false;

  const criadas = [];
  const revogadas = [];
  const tentativas = [];

  const registro = new RegistroLocalImagens({
    gerarId() {
      contador++;

      return (
        "11111111-1111-4111-8111-" +
        String(contador).padStart(12, "0")
      );
    },

    criarURL() {
      const url =
        "blob:arcana-release-" +
        (criadas.length + 1);

      criadas.push(url);

      return url;
    },

    revogarURL(url) {
      tentativas.push(url);

      if (falharRevogacao) {
        throw new Error("Falha simulada");
      }

      revogadas.push(url);
    },

    async decodificador() {
      return {
        largura: 1,
        altura: 1,
      };
    },
  });

  return {
    registro,
    criadas,
    revogadas,
    tentativas,

    falhar(valor) {
      falharRevogacao = valor;
    },

    adicionar() {
      return registro.registrar(png());
    },
  };
}

let total = 0;

async function teste(nome, executar) {
  const a = ambiente();

  try {
    await executar(a);

    total++;

    console.log("PASS - " + nome);
  } finally {
    a.falhar(false);
    a.registro.encerrar();
  }
}

await teste(
  "01 - libera arquivo nunca inserido",
  async a => {
    const imagem = await a.adicionar();

    assert.equal(
      a.registro.liberarImagemNaoInserida(imagem.id),
      true
    );
  }
);

await teste(
  "02 - remove referencia liberada",
  async a => {
    const imagem = await a.adicionar();

    a.registro.liberarImagemNaoInserida(imagem.id);

    assert.equal(
      a.registro.obter(imagem.id),
      undefined
    );
  }
);

await teste(
  "03 - revoga URL temporaria correta",
  async a => {
    const imagem = await a.adicionar();

    a.registro.liberarImagemNaoInserida(imagem.id);

    assert.deepEqual(
      a.revogadas,
      [imagem.urlTemporaria]
    );
  }
);

await teste(
  "04 - liberacao repetida e inofensiva",
  async a => {
    const imagem = await a.adicionar();

    assert.equal(
      a.registro.liberarImagemNaoInserida(imagem.id),
      true
    );

    assert.equal(
      a.registro.liberarImagemNaoInserida(imagem.id),
      false
    );

    assert.equal(a.revogadas.length, 1);
  }
);

await teste(
  "05 - identificador desconhecido nao libera",
  async a => {
    assert.equal(
      a.registro.liberarImagemNaoInserida(
        "22222222-2222-4222-8222-222222222222"
      ),
      false
    );

    assert.equal(a.revogadas.length, 0);
  }
);

await teste(
  "06 - reduz quantidade registrada",
  async a => {
    const imagem = await a.adicionar();

    assert.equal(a.registro.quantidade, 1);

    a.registro.liberarImagemNaoInserida(imagem.id);

    assert.equal(a.registro.quantidade, 0);
  }
);

await teste(
  "07 - devolve bytes registrados",
  async a => {
    const imagem = await a.adicionar();

    assert.equal(
      a.registro.totalBytes,
      imagem.arquivo.size
    );

    a.registro.liberarImagemNaoInserida(imagem.id);

    assert.equal(a.registro.totalBytes, 0);
  }
);

await teste(
  "08 - contabiliza apenas arquivos restantes",
  async a => {
    const primeira = await a.adicionar();
    const segunda = await a.adicionar();

    a.registro.liberarImagemNaoInserida(primeira.id);

    assert.equal(
      a.registro.totalBytes,
      segunda.arquivo.size
    );
  }
);

await teste(
  "09 - liberacao repetida nao produz bytes negativos",
  async a => {
    const imagem = await a.adicionar();

    for (let i = 0; i < 10; i++) {
      a.registro.liberarImagemNaoInserida(imagem.id);
    }

    assert.equal(a.registro.totalBytes, 0);
    assert.equal(a.registro.quantidade, 0);
  }
);

await teste(
  "10 - ciclos sucessivos nao acumulam bytes",
  async a => {
    for (let i = 0; i < 50; i++) {
      const imagem = await a.adicionar();

      a.registro.liberarImagemNaoInserida(imagem.id);
    }

    assert.equal(a.registro.totalBytes, 0);
    assert.equal(a.registro.quantidade, 0);
    assert.equal(a.revogadas.length, 50);
  }
);

await teste(
  "11 - preserva outro arquivo registrado",
  async a => {
    const preservada = await a.adicionar();
    const cancelada = await a.adicionar();

    a.registro.liberarImagemNaoInserida(cancelada.id);

    assert.equal(
      a.registro.obter(preservada.id),
      preservada
    );
  }
);

await teste(
  "12 - preserva URL de outro arquivo",
  async a => {
    const preservada = await a.adicionar();
    const cancelada = await a.adicionar();

    a.registro.liberarImagemNaoInserida(cancelada.id);

    assert.equal(
      a.revogadas.includes(preservada.urlTemporaria),
      false
    );
  }
);

await teste(
  "13 - preserva atributos de outro arquivo",
  async a => {
    const preservada = await a.adicionar();
    const cancelada = await a.adicionar();

    const antes =
      a.registro.criarAtributos(preservada.id);

    a.registro.liberarImagemNaoInserida(cancelada.id);

    assert.deepEqual(
      a.registro.criarAtributos(preservada.id),
      antes
    );
  }
);

await teste(
  "14 - impede atributos de arquivo liberado",
  async a => {
    const imagem = await a.adicionar();

    a.registro.liberarImagemNaoInserida(imagem.id);

    assert.throws(
      () => a.registro.criarAtributos(imagem.id)
    );
  }
);

await teste(
  "15 - registro encerrado nao libera novamente",
  async a => {
    const imagem = await a.adicionar();

    a.registro.encerrar();

    assert.equal(
      a.registro.liberarImagemNaoInserida(imagem.id),
      false
    );

    assert.equal(a.revogadas.length, 1);
  }
);

await teste(
  "16 - encerramento nao repete URL ja liberada",
  async a => {
    const imagem = await a.adicionar();

    a.registro.liberarImagemNaoInserida(imagem.id);

    a.registro.encerrar();

    assert.equal(a.revogadas.length, 1);
  }
);

await teste(
  "17 - falha de revogacao preserva registro e bytes",
  async a => {
    const imagem = await a.adicionar();

    a.falhar(true);

    assert.throws(
      () => a.registro.liberarImagemNaoInserida(imagem.id)
    );

    assert.equal(
      a.registro.obter(imagem.id),
      imagem
    );

    assert.equal(
      a.registro.totalBytes,
      imagem.arquivo.size
    );

    assert.equal(a.registro.quantidade, 1);
  }
);

await teste(
  "18 - permite nova tentativa apos falha",
  async a => {
    const imagem = await a.adicionar();

    a.falhar(true);

    assert.throws(
      () => a.registro.liberarImagemNaoInserida(imagem.id)
    );

    a.falhar(false);

    assert.equal(
      a.registro.liberarImagemNaoInserida(imagem.id),
      true
    );

    assert.equal(a.tentativas.length, 2);
    assert.equal(a.revogadas.length, 1);
    assert.equal(a.registro.totalBytes, 0);
  }
);

await teste(
  "19 - recupera vaga quando capacidade esta cheia",
  async a => {
    const imagens = [];

    for (
      let i = 0;
      i < LIMITES_REGISTRO_LOCAL.arquivos;
      i++
    ) {
      imagens.push(await a.adicionar());
    }

    await assert.rejects(
      () => a.adicionar()
    );

    a.registro.liberarImagemNaoInserida(
      imagens[0].id
    );

    await a.adicionar();

    assert.equal(
      a.registro.quantidade,
      LIMITES_REGISTRO_LOCAL.arquivos
    );
  }
);

await teste(
  "20 - arquivo novo recebe identidade independente",
  async a => {
    const primeira = await a.adicionar();

    a.registro.liberarImagemNaoInserida(primeira.id);

    const segunda = await a.adicionar();

    assert.notEqual(
      primeira.id,
      segunda.id
    );

    assert.notEqual(
      primeira.urlTemporaria,
      segunda.urlTemporaria
    );

    assert.equal(a.registro.quantidade, 1);
  }
);

assert.equal(total, 20);

console.log("IMAGE_RELEASE_TESTS=20/20");