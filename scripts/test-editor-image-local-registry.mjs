import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";

import {
  RegistroLocalImagens,
  LIMITES_REGISTRO_LOCAL,
} from "../src/lib/editor/image-local-registry.ts";

import {
  calcularCRC32,
} from "../src/lib/editor/image-integrity.ts";

import {
  verificarAtributosImagem,
  LIMITES_IMAGEM,
} from "../src/lib/editor/image-security.ts";

let aprovados = 0;

async function teste(nome, executar) {
  await executar();
  aprovados++;
  console.log(`PASS - ${nome}`);
}

function chunk(tipo, dados) {
  const nome = Buffer.from(tipo, "ascii");
  const corpo = Buffer.concat([nome, dados]);

  const tamanho = Buffer.alloc(4);
  tamanho.writeUInt32BE(dados.length);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(calcularCRC32(corpo) >>> 0);

  return Buffer.concat([tamanho, corpo, crc]);
}

function pngBytes(preenchimento = 0) {
  const assinatura = Buffer.from([
    137, 80, 78, 71, 13, 10, 26, 10,
  ]);

  const ihdr = Buffer.alloc(13);

  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  const partes = [
    assinatura,
    chunk("IHDR", ihdr),
  ];

  if (preenchimento > 0) {
    partes.push(
      chunk("arCa", Buffer.alloc(preenchimento))
    );
  }

  partes.push(
    chunk(
      "IDAT",
      deflateSync(Buffer.from([0, 255, 0, 0, 255]))
    ),
    chunk("IEND", Buffer.alloc(0))
  );

  return Buffer.concat(partes);
}

function arquivoPNG(preenchimento = 0) {
  return new Blob(
    [pngBytes(preenchimento)],
    { type: "image/png" }
  );
}

function ambiente(alteracoes = {}) {
  let contador = 0;

  const criadas = [];
  const revogadas = [];

  const registro = new RegistroLocalImagens({
    gerarId: () => {
      contador++;

      return "11111111-1111-4111-8111-" +
        String(contador).padStart(12, "0");
    },

    criarURL: () => {
      const url = `blob:arcana-teste-${criadas.length + 1}`;
      criadas.push(url);
      return url;
    },

    revogarURL: (url) => {
      revogadas.push(url);
    },

    decodificador: async () => ({
      largura: 1,
      altura: 1,
    }),

    ...alteracoes,
  });

  return { registro, criadas, revogadas };
}

await teste("01 - Registro inicialmente ativo", () => {
  const { registro } = ambiente();
  assert.equal(registro.ativo, true);
});

await teste("02 - Registro inicialmente vazio", () => {
  const { registro } = ambiente();
  assert.equal(registro.quantidade, 0);
  assert.equal(registro.totalBytes, 0);
});

await teste("03 - Registrar PNG valido", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  assert.equal(registro.quantidade, 1);
  assert.equal(imagem.metadados.formato, "image/png");
});

await teste("04 - Gerar identificador UUID v4", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  assert.match(
    imagem.id,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  );
});

await teste("05 - Gerar identificadores distintos", async () => {
  const { registro } = ambiente();

  const a = await registro.registrar(arquivoPNG());
  const b = await registro.registrar(arquivoPNG());

  assert.notEqual(a.id, b.id);
});

await teste("06 - Preservar bytes do arquivo", async () => {
  const { registro } = ambiente();
  const arquivo = arquivoPNG();

  const imagem = await registro.registrar(arquivo);

  assert.deepEqual(
    Buffer.from(await imagem.arquivo.arrayBuffer()),
    Buffer.from(await arquivo.arrayBuffer())
  );
});

await teste("07 - Preservar dimensoes originais", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  assert.equal(imagem.metadados.largura, 1);
  assert.equal(imagem.metadados.altura, 1);
});

await teste("08 - Contabilizar bytes", async () => {
  const { registro } = ambiente();
  const arquivo = arquivoPNG();

  await registro.registrar(arquivo);
  await registro.registrar(arquivo);

  assert.equal(registro.totalBytes, arquivo.size * 2);
});

await teste("09 - Recuperar imagem pelo ID", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  assert.equal(registro.obter(imagem.id), imagem);
});

await teste("10 - Verificar existencia", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  assert.equal(registro.possui(imagem.id), true);
});

await teste("11 - ID inexistente", () => {
  const { registro } = ambiente();

  assert.equal(
    registro.obter("11111111-1111-4111-8111-999999999999"),
    undefined
  );
});

await teste("12 - ID malformado", () => {
  const { registro } = ambiente();

  assert.equal(registro.obter("invalido"), undefined);
  assert.equal(registro.possui("invalido"), false);
});

await teste("13 - Listar imagens registradas", async () => {
  const { registro } = ambiente();

  const a = await registro.registrar(arquivoPNG());
  const b = await registro.registrar(arquivoPNG());

  assert.deepEqual(registro.listar(), [a, b]);
});

await teste("14 - Lista protegida contra alteracoes", async () => {
  const { registro } = ambiente();

  await registro.registrar(arquivoPNG());

  const lista = registro.listar();

  assert.equal(Object.isFrozen(lista), true);
  assert.throws(() => lista.pop(), TypeError);
  assert.equal(registro.quantidade, 1);
});

await teste("15 - Registro de imagem imutavel", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  assert.equal(Object.isFrozen(imagem), true);
  assert.equal(Object.isFrozen(imagem.metadados), true);
});

await teste("16 - Criar atributos compativeis", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  const attrs = registro.criarAtributos(imagem.id);

  verificarAtributosImagem(attrs);

  assert.equal(attrs.imageId, imagem.id);
  assert.equal(attrs.widthPercent, 100);
  assert.equal(attrs.alignment, "center");
  assert.equal(attrs.originalWidth, 1);
  assert.equal(attrs.originalHeight, 1);
});

await teste("17 - Atributos sem URL temporaria", async () => {
  const { registro } = ambiente();
  const imagem = await registro.registrar(arquivoPNG());

  const attrs = registro.criarAtributos(imagem.id);

  assert.equal(Object.hasOwn(attrs, "src"), false);
  assert.equal(Object.hasOwn(attrs, "urlTemporaria"), false);
  assert.equal(JSON.stringify(attrs).includes("blob:"), false);
});

await teste("18 - Rejeitar atributos de imagem inexistente", () => {
  const { registro } = ambiente();

  assert.throws(
    () => registro.criarAtributos("inexistente"),
    /Imagem local nao encontrada/
  );
});

await teste("19 - Rejeitar arquivo vazio", async () => {
  const { registro } = ambiente();

  await assert.rejects(
    registro.registrar(new Blob([])),
    /Tamanho de imagem/
  );
});

await teste("20 - Rejeitar valor que nao seja Blob", async () => {
  const { registro } = ambiente();

  await assert.rejects(
    registro.registrar("arquivo"),
    /Arquivo de imagem invalido/
  );
});

await teste("21 - Rejeitar arquivo acima de 5 MiB", async () => {
  const { registro } = ambiente();

  const arquivo = new Blob([
    new Uint8Array(LIMITES_IMAGEM.bytes + 1),
  ]);

  await assert.rejects(
    registro.registrar(arquivo),
    /Tamanho de imagem/
  );
});

await teste("22 - Rejeitar formato binario invalido", async () => {
  const { registro, criadas } = ambiente();

  await assert.rejects(
    registro.registrar(
      new Blob(["invalido"], { type: "image/png" })
    )
  );

  assert.equal(registro.quantidade, 0);
  assert.equal(registro.totalBytes, 0);
  assert.equal(criadas.length, 0);
});

await teste("23 - Rejeitar MIME divergente", async () => {
  const { registro } = ambiente();

  await assert.rejects(
    registro.registrar(
      new Blob([pngBytes()], { type: "image/jpeg" })
    )
  );

  assert.equal(registro.quantidade, 0);
});

await teste("24 - Rejeitar dimensoes divergentes", async () => {
  const { registro } = ambiente({
    decodificador: async () => ({
      largura: 2,
      altura: 2,
    }),
  });

  await assert.rejects(
    registro.registrar(arquivoPNG())
  );

  assert.equal(registro.totalBytes, 0);
});

await teste("25 - Rejeitar identificador gerado invalido", async () => {
  const { registro, criadas } = ambiente({
    gerarId: () => "invalido",
  });

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /Identificador local/
  );

  assert.equal(criadas.length, 0);
});

await teste("26 - Rejeitar identificador duplicado", async () => {
  const { registro } = ambiente({
    gerarId: () => "11111111-1111-4111-8111-111111111111",
  });

  await registro.registrar(arquivoPNG());

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /Identificador local/
  );

  assert.equal(registro.quantidade, 1);
});

await teste("27 - Rejeitar URL externa", async () => {
  const { registro } = ambiente({
    criarURL: () => "https://example.invalid/imagem.png",
  });

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /URL temporaria/
  );

  assert.equal(registro.quantidade, 0);
});

await teste("28 - Rejeitar URL base64", async () => {
  const { registro } = ambiente({
    criarURL: () => "data:image/png;base64,AAAA",
  });

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /URL temporaria/
  );
});

await teste("29 - Falha na criacao de URL", async () => {
  const { registro } = ambiente({
    criarURL: () => {
      throw new Error("Falha simulada");
    },
  });

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /Falha simulada/
  );

  assert.equal(registro.quantidade, 0);
  assert.equal(registro.totalBytes, 0);
});

await teste("30 - Aceitar limite de 40 arquivos", async () => {
  const { registro } = ambiente();

  for (let i = 0; i < LIMITES_REGISTRO_LOCAL.arquivos; i++) {
    await registro.registrar(arquivoPNG());
  }

  assert.equal(registro.quantidade, 40);
});

await teste("31 - Rejeitar arquivo 41", async () => {
  const { registro } = ambiente();

  for (let i = 0; i < 40; i++) {
    await registro.registrar(arquivoPNG());
  }

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /Limite de arquivos locais/
  );

  assert.equal(registro.quantidade, 40);
});

await teste("32 - Aplicar limite agregado de bytes", async () => {
  const { registro } = ambiente();

  const base = arquivoPNG().size;
  const arquivo = arquivoPNG(LIMITES_IMAGEM.bytes - base - 12);

  assert.equal(arquivo.size, LIMITES_IMAGEM.bytes);

  for (let i = 0; i < 10; i++) {
    await registro.registrar(arquivo);
  }

  assert.equal(
    registro.totalBytes,
    LIMITES_REGISTRO_LOCAL.bytes
  );

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /Limite de memoria/
  );
});

await teste("33 - Registros concorrentes", async () => {
  const { registro } = ambiente();

  const imagens = await Promise.all(
    Array.from(
      { length: 10 },
      () => registro.registrar(arquivoPNG())
    )
  );

  assert.equal(registro.quantidade, 10);
  assert.equal(new Set(imagens.map(i => i.id)).size, 10);
});

await teste("34 - Limite concorrente de quantidade", async () => {
  const { registro } = ambiente();

  const resultados = await Promise.allSettled(
    Array.from(
      { length: 41 },
      () => registro.registrar(arquivoPNG())
    )
  );

  assert.equal(
    resultados.filter(r => r.status === "fulfilled").length,
    40
  );

  assert.equal(
    resultados.filter(r => r.status === "rejected").length,
    1
  );
});

await teste("35 - Liberar reserva apos falha", async () => {
  let falhar = true;

  const { registro } = ambiente({
    decodificador: async () => {
      if (falhar) {
        throw new Error("Falha simulada");
      }

      return { largura: 1, altura: 1 };
    },
  });

  for (let i = 0; i < 41; i++) {
    await assert.rejects(
      registro.registrar(arquivoPNG())
    );
  }

  falhar = false;

  await registro.registrar(arquivoPNG());

  assert.equal(registro.quantidade, 1);
});

await teste("36 - Encerrar e revogar URLs", async () => {
  const { registro, criadas, revogadas } = ambiente();

  await registro.registrar(arquivoPNG());
  await registro.registrar(arquivoPNG());

  registro.encerrar();

  assert.equal(registro.ativo, false);
  assert.equal(registro.quantidade, 0);
  assert.equal(registro.totalBytes, 0);
  assert.deepEqual(revogadas, criadas);
});

await teste("37 - Encerramento idempotente", async () => {
  const { registro, revogadas } = ambiente();

  await registro.registrar(arquivoPNG());

  registro.encerrar();
  registro.encerrar();

  assert.equal(revogadas.length, 1);
});

await teste("38 - Bloquear registro apos encerramento", async () => {
  const { registro } = ambiente();

  registro.encerrar();

  await assert.rejects(
    registro.registrar(arquivoPNG()),
    /Registro local de imagens encerrado/
  );
});

await teste("39 - Encerrar durante registro pendente", async () => {
  let liberar;
  let sinalizar;

  const iniciado = new Promise(resolve => {
    sinalizar = resolve;
  });

  const { registro, criadas } = ambiente({
    decodificador: async () => {
      sinalizar();

      await new Promise(resolve => {
        liberar = resolve;
      });

      return { largura: 1, altura: 1 };
    },
  });

  const pendente = registro.registrar(arquivoPNG());

  const rejeicao = assert.rejects(
    pendente,
    /Registro local de imagens encerrado/
  );

  await iniciado;

  registro.encerrar();
  liberar();

  await rejeicao;

  assert.equal(registro.quantidade, 0);
  assert.equal(registro.totalBytes, 0);
  assert.equal(criadas.length, 0);
});

await teste("40 - Tentar liberar todas as URLs mesmo com falha", async () => {
  const tentativas = [];

  const { registro } = ambiente({
    revogarURL: (url) => {
      tentativas.push(url);

      if (tentativas.length === 1) {
        throw new Error("Falha simulada");
      }
    },
  });

  await registro.registrar(arquivoPNG());
  await registro.registrar(arquivoPNG());

  assert.throws(
    () => registro.encerrar(),
    /Falha ao liberar URL/
  );

  assert.equal(tentativas.length, 2);
  assert.equal(registro.ativo, false);
  assert.equal(registro.quantidade, 0);
});

assert.equal(aprovados, 40);

console.log(`IMAGE_LOCAL_REGISTRY_TESTS=${aprovados}/40`);