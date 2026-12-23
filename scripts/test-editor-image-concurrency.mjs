import assert from "node:assert/strict";
import { deflateSync } from "node:zlib";

import {
  RegistroLocalImagens,
  LIMITE_DECODIFICACOES_SIMULTANEAS,
  LIMITES_REGISTRO_LOCAL,
} from "../src/lib/editor/image-local-registry.ts";

import {
  calcularCRC32,
} from "../src/lib/editor/image-integrity.ts";

function chunk(tipo, dados) {
  const nome = Buffer.from(tipo, "ascii");
  const corpo = Buffer.concat([nome, dados]);
  const tamanho = Buffer.alloc(4);
  const crc = Buffer.alloc(4);

  tamanho.writeUInt32BE(dados.length);
  crc.writeUInt32BE(calcularCRC32(corpo) >>> 0);

  return Buffer.concat([tamanho, corpo, crc]);
}

function png() {
  const ihdr = Buffer.alloc(13);

  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);

  ihdr[8] = 8;
  ihdr[9] = 6;

  return new Blob([
    Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10
    ]),
    chunk("IHDR", ihdr),
    chunk(
      "IDAT",
      deflateSync(
        Buffer.from([0, 255, 0, 0, 255])
      )
    ),
    chunk("IEND", Buffer.alloc(0)),
  ], {
    type: "image/png",
  });
}

function ambiente() {
  let contador = 0;
  let ativos = 0;
  let pico = 0;

  const iniciados = [];
  const finalizados = [];
  const revogados = [];
  const urls = [];
  const controles = new Map();

  const registro = new RegistroLocalImagens({
    gerarId() {
      contador++;

      return (
        "11111111-1111-4111-8111-" +
        String(contador).padStart(12, "0")
      );
    },

    criarURL() {
      const url = `blob:arcana-fila-${urls.length + 1}`;
      urls.push(url);
      return url;
    },

    revogarURL(url) {
      revogados.push(url);
    },

    decodificador() {
      const id = iniciados.length + 1;

      iniciados.push(id);

      ativos++;
      pico = Math.max(pico, ativos);

      return new Promise((resolve, reject) => {
        controles.set(id, {
          concluir() {
            controles.delete(id);
            ativos--;
            finalizados.push(id);

            resolve({
              largura: 1,
              altura: 1,
            });
          },

          falhar() {
            controles.delete(id);
            ativos--;
            finalizados.push(id);

            reject(
              new Error("Falha simulada de decodificacao.")
            );
          },
        });
      });
    },
  });

  function solicitar(quantidade) {
    return Array.from(
      { length: quantidade },
      () => registro.registrar(png()).then(
        valor => ({ ok: true, valor }),
        erro => ({ ok: false, erro })
      )
    );
  }

  return {
    registro,
    iniciados,
    finalizados,
    revogados,
    urls,
    controles,
    solicitar,

    get ativos() {
      return ativos;
    },

    get pico() {
      return pico;
    },

    concluir(id) {
      assert.ok(controles.has(id));
      controles.get(id).concluir();
    },

    falhar(id) {
      assert.ok(controles.has(id));
      controles.get(id).falhar();
    },
  };
}

async function aguardar(condicao) {
  const limite = Date.now() + 5000;

  while (!condicao()) {
    if (Date.now() > limite) {
      throw new Error(
        "Tempo limite aguardando processamento."
      );
    }

    await new Promise(resolve => {
      setTimeout(resolve, 1);
    });
  }
}

async function drenar(a, quantidade) {
  while (a.finalizados.length < quantidade) {
    await aguardar(() => a.controles.size > 0);

    const ids = [...a.controles.keys()];

    for (const id of ids) {
      a.concluir(id);
    }
  }
}

let aprovados = 0;

async function teste(nome, executar) {
  await executar();

  aprovados++;

  console.log(
    `PASS - ${String(aprovados).padStart(2, "0")} - ${nome}`
  );
}

await teste("Limite configurado em duas decodificacoes", async () => {
  assert.equal(
    LIMITE_DECODIFICACOES_SIMULTANEAS,
    2
  );
});

await teste("Primeira imagem inicia normalmente", async () => {
  const a = ambiente();
  const p = a.solicitar(1);

  await aguardar(() => a.ativos === 1);

  a.concluir(1);

  assert.equal((await p[0]).ok, true);
  a.registro.encerrar();
});

await teste("Duas imagens podem decodificar juntas", async () => {
  const a = ambiente();
  const p = a.solicitar(2);

  await aguardar(() => a.ativos === 2);

  assert.equal(a.pico, 2);

  await drenar(a, 2);
  await Promise.all(p);

  a.registro.encerrar();
});

await teste("Terceira imagem aguarda capacidade", async () => {
  const a = ambiente();
  const p = a.solicitar(3);

  await aguardar(() => a.ativos === 2);

  assert.equal(a.iniciados.length, 2);

  a.concluir(1);

  await aguardar(() => a.iniciados.length === 3);

  await drenar(a, 3);
  await Promise.all(p);

  a.registro.encerrar();
});

await teste("Quarenta solicitacoes respeitam o limite", async () => {
  const a = ambiente();
  const p = a.solicitar(40);

  await drenar(a, 40);

  const resultados = await Promise.all(p);

  assert.ok(resultados.every(r => r.ok));
  assert.equal(a.pico, 2);
  assert.equal(a.registro.quantidade, 40);

  a.registro.encerrar();
});

await teste("Conclusao libera uma vaga", async () => {
  const a = ambiente();
  const p = a.solicitar(4);

  await aguardar(() => a.ativos === 2);

  a.concluir(2);

  await aguardar(() => a.iniciados.length === 3);

  assert.equal(a.ativos, 2);

  await drenar(a, 4);
  await Promise.all(p);

  a.registro.encerrar();
});

await teste("Fila progride mesmo com conclusao fora de ordem", async () => {
  const a = ambiente();
  const p = a.solicitar(4);

  await aguardar(() => a.ativos === 2);

  a.concluir(2);

  await aguardar(() => a.iniciados.length === 3);

  a.concluir(3);

  await aguardar(() => a.iniciados.length === 4);

  assert.deepEqual(a.finalizados, [2, 3]);

  await drenar(a, 4);
  await Promise.all(p);

  a.registro.encerrar();
});

await teste("Fila processa todas as solicitacoes", async () => {
  const a = ambiente();
  const p = a.solicitar(10);

  await drenar(a, 10);

  const resultados = await Promise.all(p);

  assert.ok(resultados.every(r => r.ok));
  assert.equal(a.ativos, 0);
  assert.equal(a.controles.size, 0);
  assert.equal(a.registro.quantidade, 10);

  a.registro.encerrar();
});

await teste("Fila volta a aceitar novas solicitacoes", async () => {
  const a = ambiente();

  const primeiro = a.solicitar(2);

  await drenar(a, 2);
  await Promise.all(primeiro);

  const segundo = a.solicitar(3);

  await drenar(a, 5);

  assert.ok(
    (await Promise.all(segundo)).every(r => r.ok)
  );

  assert.equal(a.registro.quantidade, 5);
  assert.equal(a.pico, 2);

  a.registro.encerrar();
});

await teste("Limite de arquivos inclui solicitacoes pendentes", async () => {
  const a = ambiente();

  const limite = LIMITES_REGISTRO_LOCAL.arquivos;

  const p = a.solicitar(limite + 1);

  const excedente = await p[limite];

  assert.equal(excedente.ok, false);

  await drenar(a, limite);

  const resultados = await Promise.all(p);

  assert.equal(
    resultados.filter(r => r.ok).length,
    limite
  );

  a.registro.encerrar();
});

await teste("Falha libera vaga para proxima imagem", async () => {
  const a = ambiente();
  const p = a.solicitar(3);

  await aguardar(() => a.ativos === 2);

  a.falhar(1);

  await aguardar(() => a.iniciados.length === 3);

  await drenar(a, 3);

  const resultados = await Promise.all(p);

  assert.equal(
    resultados.filter(r => !r.ok).length,
    1
  );

  assert.equal(a.registro.quantidade, 2);

  a.registro.encerrar();
});

await teste("Duas falhas nao bloqueiam a fila", async () => {
  const a = ambiente();
  const p = a.solicitar(4);

  await aguardar(() => a.ativos === 2);

  a.falhar(1);
  a.falhar(2);

  await drenar(a, 4);

  const resultados = await Promise.all(p);

  assert.equal(
    resultados.filter(r => !r.ok).length,
    2
  );

  assert.equal(a.registro.quantidade, 2);

  a.registro.encerrar();
});

await teste("Arquivo invalido nao ocupa vaga permanentemente", async () => {
  const a = ambiente();

  const invalido = a.registro.registrar(
    new Blob(["invalido"], {
      type: "image/png",
    })
  ).then(
    () => false,
    () => true
  );

  const p = a.solicitar(3);

  assert.equal(await invalido, true);

  await drenar(a, 3);

  assert.ok(
    (await Promise.all(p)).every(r => r.ok)
  );

  a.registro.encerrar();
});

await teste("Falhas nao criam URLs temporarias", async () => {
  const a = ambiente();
  const p = a.solicitar(2);

  await aguardar(() => a.ativos === 2);

  a.falhar(1);
  a.falhar(2);

  await Promise.all(p);

  assert.equal(a.urls.length, 0);
  assert.equal(a.registro.quantidade, 0);
  assert.equal(a.registro.totalBytes, 0);

  a.registro.encerrar();
});

await teste("Registro continua utilizavel apos falhas", async () => {
  const a = ambiente();

  const p = a.solicitar(2);

  await aguardar(() => a.ativos === 2);

  a.falhar(1);
  a.falhar(2);

  await Promise.all(p);

  const novo = a.solicitar(1);

  await drenar(a, 3);

  assert.equal((await novo[0]).ok, true);
  assert.equal(a.registro.quantidade, 1);

  a.registro.encerrar();
});

await teste("Encerramento cancela solicitacoes em espera", async () => {
  const a = ambiente();
  const p = a.solicitar(5);

  await aguardar(() => a.ativos === 2);

  a.registro.encerrar();

  const canceladas = await Promise.all(
    p.slice(2)
  );

  assert.ok(
    canceladas.every(r => !r.ok)
  );

  assert.equal(a.iniciados.length, 2);

  a.concluir(1);
  a.concluir(2);

  await Promise.all(p);
});

await teste("Decodificacao concluida apos encerramento nao registra", async () => {
  const a = ambiente();
  const p = a.solicitar(2);

  await aguardar(() => a.ativos === 2);

  a.registro.encerrar();

  a.concluir(1);
  a.concluir(2);

  const resultados = await Promise.all(p);

  assert.ok(
    resultados.every(r => !r.ok)
  );

  assert.equal(a.registro.quantidade, 0);
  assert.equal(a.urls.length, 0);
});

await teste("Encerramento libera URLs anteriormente registradas", async () => {
  const a = ambiente();
  const p = a.solicitar(2);

  await drenar(a, 2);
  await Promise.all(p);

  const pendentes = a.solicitar(3);

  await aguardar(() => a.ativos === 2);

  a.registro.encerrar();

  assert.equal(a.revogados.length, 2);

  a.concluir(3);
  a.concluir(4);

  await Promise.all(pendentes);

  assert.equal(a.urls.length, 2);
  assert.equal(a.registro.quantidade, 0);
});

await teste("Registro encerrado nao aceita novas solicitacoes", async () => {
  const a = ambiente();

  a.registro.encerrar();

  const p = a.solicitar(3);

  const resultados = await Promise.all(p);

  assert.ok(
    resultados.every(r => !r.ok)
  );

  assert.equal(a.iniciados.length, 0);
});

await teste("Registros independentes possuem filas isoladas", async () => {
  const a = ambiente();
  const b = ambiente();

  const pa = a.solicitar(3);
  const pb = b.solicitar(3);

  await aguardar(
    () => a.ativos === 2 && b.ativos === 2
  );

  a.registro.encerrar();

  a.concluir(1);
  a.concluir(2);

  assert.ok(
    (await Promise.all(pa)).every(r => !r.ok)
  );

  await drenar(b, 3);

  assert.ok(
    (await Promise.all(pb)).every(r => r.ok)
  );

  assert.equal(b.registro.quantidade, 3);
  assert.equal(b.pico, 2);

  b.registro.encerrar();
});

assert.equal(aprovados, 20);

console.log(
  `IMAGE_CONCURRENCY_TESTS=${aprovados}/20`
);