import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (erro) {
      if (
        erro.code === "ERR_MODULE_NOT_FOUND" &&
        specifier.startsWith(".") &&
        !/\.[a-z]+$/i.test(specifier)
      ) {
        return nextResolve(specifier + ".ts", context);
      }

      throw erro;
    }
  },
});

const {
  podeEditarVisualmente,
  prepararConteudoVisual,
  podeEditarTextualmente,
  documentoEstruturadoInvalido,
} = await import("../src/lib/editor/editor-document.ts");

const {
  lerDocumento,
  normalizarDocumento,
  codificarDocumentoV2,
  PREFIXO_V2,
} = await import("../src/lib/editor/document-format.ts");

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

const legado = "**Academia Arcana**";
const anterior = lerDocumento(legado).documento;

const combinado = normalizarDocumento({
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "Academia Arcana",
          marks: [
            { type: "bold" },
            { type: "italic" },
            { type: "underline" },
            { type: "highlight" },
          ],
        },
      ],
    },
  ],
});

const v2 = codificarDocumentoV2(combinado);

teste("Documento legado abre visualmente", () => {
  assert.equal(podeEditarVisualmente(legado), true);
});

teste("Documento V2 abre visualmente", () => {
  assert.equal(podeEditarVisualmente(v2), true);
});

teste("Legado sem alteracao permanece identico", () => {
  assert.deepEqual(
    prepararConteudoVisual(anterior, legado),
    { valido: true, conteudo: legado }
  );
});

teste("Documento alterado utiliza V2", () => {
  const resultado =
    prepararConteudoVisual(combinado, legado);

  assert.equal(resultado.valido, true);
  assert.ok(resultado.conteudo.startsWith(PREFIXO_V2));
});

teste("Quatro marcas simultaneas preservadas", () => {
  const resultado =
    prepararConteudoVisual(combinado, legado);

  const recuperado = lerDocumento(resultado.conteudo);

  assert.deepEqual(recuperado.documento, combinado);
});

teste("Documento V2 sem alteracao preservado", () => {
  assert.deepEqual(
    prepararConteudoVisual(combinado, v2),
    { valido: true, conteudo: v2 }
  );
});

teste("Modo textual permitido para legado", () => {
  assert.equal(podeEditarTextualmente(legado), true);
});

teste("Modo textual bloqueado para V2", () => {
  assert.equal(podeEditarTextualmente(v2), false);
});

teste("Documento corrompido nao abre visualmente", () => {
  assert.equal(
    podeEditarVisualmente(PREFIXO_V2 + "{erro"),
    false
  );
});

teste("Documento corrompido identificado", () => {
  assert.equal(
    documentoEstruturadoInvalido(PREFIXO_V2 + "{erro"),
    true
  );
});

teste("Versao desconhecida protegida", () => {
  assert.equal(
    documentoEstruturadoInvalido("ARCANA_DOCUMENT:99:{}"),
    true
  );
});

teste("Sobrescrita de original invalido bloqueada", () => {
  assert.equal(
    prepararConteudoVisual(
      combinado,
      PREFIXO_V2 + "{erro"
    ).valido,
    false
  );
});

teste("Documento valido nao identificado como corrompido", () => {
  assert.equal(
    documentoEstruturadoInvalido(v2),
    false
  );
});

teste("Documento legado nao identificado como corrompido", () => {
  assert.equal(
    documentoEstruturadoInvalido(legado),
    false
  );
});

console.log("\nTESTES_EDITOR_DOCUMENT=" + aprovados + "/14");