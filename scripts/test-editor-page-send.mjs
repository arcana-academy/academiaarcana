import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import { enviarPagina } from "../src/app/(portal)/grimorios/enviar-pagina.ts";

let total = 0;

async function teste(nome, executar) {
  await executar();
  total++;
  console.log(`PASS - ${nome}`);
}

const dados = new FormData();
dados.set("content", "Academia Arcana");

await teste("01 - envia por endereco fixo e com tempo limite", async () => {
  let chamada;
  globalThis.fetch = async (...args) => {
    chamada = args;
    return Response.json({ ok: true, estado: "salvo", titulo: "t", versao: "v" });
  };

  const resultado = await enviarPagina(dados);

  assert.equal(chamada[0], "/grimorios/salvar-pagina");
  assert.equal(chamada[1].method, "PUT");
  assert.equal(chamada[1].body, dados);
  assert.ok(chamada[1].signal instanceof AbortSignal);
  assert.equal(resultado.versao, "v");
});

await teste("02 - recusa do servidor chega ao editor", async () => {
  globalThis.fetch = async () => Response.json({ ok: false, estado: "conflito" });
  assert.deepEqual(await enviarPagina(dados), { ok: false, estado: "conflito" });
});

await teste("03 - resposta sem confirmacao vira erro", async () => {
  globalThis.fetch = async () => new Response(null, { status: 502 });
  await assert.rejects(enviarPagina(dados));

  globalThis.fetch = async () => new Response("<html>", { status: 200 });
  await assert.rejects(enviarPagina(dados));
});

await teste("04 - formulario nao depende de Server Action", async () => {
  const form = await readFile(
    new URL("../src/app/(portal)/grimorios/editor-pagina-form.tsx", import.meta.url),
    "utf8"
  );
  assert.doesNotMatch(form, /workspace-actions/);
});

await teste("05 - a escrita continua ativa durante o envio", async () => {
  const form = await readFile(
    new URL("../src/app/(portal)/grimorios/editor-pagina-form.tsx", import.meta.url),
    "utf8"
  );
  assert.match(form, /<fieldset\s+disabled=\{recuperando\}/);
  assert.match(form, /\sbloqueado=\{recuperando\}\s+insercaoBloqueada=\{salvando \|\| recuperando\}/);
  assert.doesNotMatch(form, /readOnly=\{salvando/);
});

assert.equal(total, 5);
console.log("PAGE_SEND_TESTS=5/5");
