import assert from "node:assert/strict";

import { codificarDocumentoV2 } from "../src/lib/editor/document-format.ts";
import { verificarPersistenciaImagens } from "../src/lib/editor/image-persistence-guard.ts";
import {
  caminhoImagem,
  enderecoImagem,
  listarImagensConteudo,
} from "../src/lib/editor/image-storage.ts";
import { listarImagensArmazenadas } from "../src/lib/editor/image-storage-server.ts";
import { enviarImagem } from "../src/lib/editor/image-upload.ts";

let total = 0;

async function teste(nome, executar) {
  await executar();
  total++;
  console.log(`PASS - ${nome}`);
}

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const PAGINA = "33333333-3333-4333-8333-333333333333";

const texto = (text) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});

const imagem = (imageId) => ({
  type: "image",
  attrs: {
    imageId,
    alt: "",
    caption: "",
    widthPercent: 100,
    alignment: "center",
    originalWidth: 10,
    originalHeight: 10,
  },
});

const v2 = (...content) => codificarDocumentoV2({ type: "doc", content });

await teste("01 - listar imagens sem repetir", () => {
  assert.deepEqual(
    listarImagensConteudo(v2(imagem(A), texto("x"), imagem(B), imagem(A))).sort(),
    [A, B]
  );
});

await teste("02 - texto simples e palavra image nao sao imagens", () => {
  assert.deepEqual(listarImagensConteudo('"image"'), []);
  assert.deepEqual(listarImagensConteudo(v2(texto('"image"'))), []);
});

await teste("03 - permitir quando todas estao guardadas", () => {
  assert.deepEqual(
    verificarPersistenciaImagens(v2(imagem(A), imagem(B)), new Set([A, B])),
    { permitido: true }
  );
});

await teste("04 - bloquear quando falta uma", () => {
  assert.deepEqual(
    verificarPersistenciaImagens(v2(imagem(A), imagem(B)), new Set([A])),
    { permitido: false, motivo: "imagens-pendentes" }
  );
});

await teste("05 - caminho e endereco", () => {
  assert.equal(caminhoImagem("u", "p", "i"), "u/p/i");
  assert.equal(enderecoImagem(PAGINA, A), `/grimorios/imagens/${PAGINA}/${A}`);
});

const cliente = (resposta) => ({
  storage: { from: () => ({ list: async () => resposta }) },
});

await teste("06 - consulta de imagens guardadas", async () => {
  assert.deepEqual(
    await listarImagensArmazenadas(
      cliente({ data: [{ name: A }], error: null }), "u", PAGINA
    ),
    new Set([A])
  );
});

await teste("07 - falha na consulta nao vira lista vazia", async () => {
  assert.equal(
    await listarImagensArmazenadas(
      cliente({ data: null, error: new Error("x") }), "u", PAGINA
    ),
    null
  );
});

const fetchOriginal = globalThis.fetch;
const arquivo = new Blob([new Uint8Array(3)], { type: "image/png" });

await teste("08 - envio usa PUT com o tipo do arquivo", async () => {
  let chamada;
  globalThis.fetch = async (...args) => {
    chamada = args;
    return new Response(null, { status: 204 });
  };
  await enviarImagem(PAGINA, { id: A, arquivo });
  assert.equal(chamada[0], enderecoImagem(PAGINA, A));
  assert.equal(chamada[1].method, "PUT");
  assert.equal(chamada[1].headers["Content-Type"], "image/png");
});

await teste("09 - falhas de envio sao informadas", async () => {
  for (const [status, esperado] of [
    [401, /sessão expirou/],
    [403, /200 imagens/],
    [422, /inválida/],
    [502, /Não foi possível/],
  ]) {
    globalThis.fetch = async () => new Response(null, { status });
    await assert.rejects(enviarImagem(PAGINA, { id: A, arquivo }), esperado);
  }
  globalThis.fetch = async () => { throw new TypeError("rede"); };
  await assert.rejects(enviarImagem(PAGINA, { id: A, arquivo }), /comunicação/);
});

globalThis.fetch = fetchOriginal;

assert.equal(total, 9);
console.log("IMAGE_PERSISTED_TESTS=9/9");
