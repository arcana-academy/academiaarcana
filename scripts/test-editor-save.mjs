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
  validarConteudoSalvamento,
} = await import("../src/lib/editor/save-validation.ts");

const {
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

const documento = normalizarDocumento({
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
          ],
        },
      ],
    },
  ],
});

const v2 = codificarDocumentoV2(documento);

teste("Texto legado simples", () => {
  assert.deepEqual(
    validarConteudoSalvamento("Anotacoes"),
    { valido: true, formato: "legado" }
  );
});

teste("Documento vazio", () => {
  assert.equal(
    validarConteudoSalvamento("").valido,
    true
  );
});

teste("Markdown legado preservado", () => {
  assert.equal(
    validarConteudoSalvamento("**Texto**").valido,
    true
  );
});

teste("Documento V2 com marcas combinadas", () => {
  assert.deepEqual(
    validarConteudoSalvamento(v2),
    { valido: true, formato: "v2" }
  );
});

teste("Valor nulo bloqueado", () => {
  assert.equal(
    validarConteudoSalvamento(null).valido,
    false
  );
});

teste("Objeto direto bloqueado", () => {
  assert.equal(
    validarConteudoSalvamento(documento).valido,
    false
  );
});

teste("Numero bloqueado", () => {
  assert.equal(
    validarConteudoSalvamento(123).valido,
    false
  );
});

teste("Limite de armazenamento permitido", () => {
  assert.equal(
    validarConteudoSalvamento(
      "a".repeat(1000000)
    ).valido,
    true
  );
});

teste("Limite excedido bloqueado", () => {
  assert.equal(
    validarConteudoSalvamento(
      "a".repeat(1000001)
    ).valido,
    false
  );
});

teste("Caractere nulo bloqueado", () => {
  assert.equal(
    validarConteudoSalvamento("a\u0000b").valido,
    false
  );
});

teste("JSON corrompido bloqueado", () => {
  assert.equal(
    validarConteudoSalvamento(
      PREFIXO_V2 + "{erro"
    ).valido,
    false
  );
});

teste("Versao desconhecida bloqueada", () => {
  assert.equal(
    validarConteudoSalvamento(
      "ARCANA_DOCUMENT:99:{}"
    ).valido,
    false
  );
});

teste("Envelope vazio bloqueado", () => {
  assert.equal(
    validarConteudoSalvamento(
      PREFIXO_V2 + "{}"
    ).valido,
    false
  );
});

teste("Unicode preservado", () => {
  assert.equal(
    validarConteudoSalvamento(
      "Revisão de conteúdos 📚"
    ).valido,
    true
  );
});

console.log("\nTESTES_SAVE=" + aprovados + "/14");