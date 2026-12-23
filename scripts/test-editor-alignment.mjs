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
  }
});

const {
  PREFIXO_V2,
  codificarDocumentoV2,
  lerDocumento,
  normalizarDocumento,
} = await import("../src/lib/editor/document-format.ts");

const {
  prepararConteudoVisual,
} = await import("../src/lib/editor/editor-document.ts");

const {
  validarDocumento,
} = await import("../src/lib/editor/validation.ts");

const {
  validarConteudoSalvamento,
} = await import("../src/lib/editor/save-validation.ts");

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function documento(alinhamento, tipo = "paragraph") {
  const attrs = { textAlign: alinhamento };

  if (tipo === "heading") {
    attrs.level = 2;
  }

  return {
    type: "doc",
    content: [{
      type: tipo,
      attrs,
      content: [{
        type: "text",
        text: "Academia Arcana",
      }],
    }],
  };
}

function envelope(doc) {
  return PREFIXO_V2 + JSON.stringify({
    formato: "arcana",
    versao: 2,
    documento: doc,
  });
}

for (const tipo of ["paragraph", "heading"]) {
  for (const alinhamento of [
    "left", "center", "right", "justify", null
  ]) {
    teste(tipo + " - " + alinhamento, () => {
      const original = documento(alinhamento, tipo);

      const codificado = codificarDocumentoV2(original);
      const leitura = lerDocumento(codificado);

      assert.equal(leitura.valido, true);
      assert.equal(
        leitura.documento.content[0].attrs.textAlign,
        alinhamento
      );

      assert.equal(
        validarConteudoSalvamento(codificado).valido,
        true
      );
    });
  }
}

for (const invalido of [
  "middle",
  "inherit",
  "center; color:red",
  123,
  true,
  {},
]) {
  teste("Alinhamento invalido rejeitado: " +
    JSON.stringify(invalido), () => {
    assert.throws(() =>
      normalizarDocumento(documento(invalido))
    );

    assert.equal(
      lerDocumento(envelope(documento(invalido))).valido,
      false
    );
  });
}

teste("Documento legado permanece identico", () => {
  const original = "Academia Arcana";
  const leitura = lerDocumento(original);

  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("V2 anterior sem atributo permanece legivel", () => {
  const original = {
    type: "doc",
    content: [{
      type: "paragraph",
      content: [{
        type: "text",
        text: "Documento anterior",
      }],
    }],
  };

  const leitura = lerDocumento(envelope(original));

  assert.equal(leitura.valido, true);
  assert.equal(
    leitura.documento.content[0].attrs.textAlign,
    null
  );
});

teste("V2 anterior sem alteracao preservado integralmente", () => {
  const anterior = {
    type: "doc",
    content: [{
      type: "heading",
      attrs: { level: 2 },
      content: [{
        type: "text",
        text: "Titulo anterior",
      }],
    }],
  };

  const original = envelope(anterior);
  const leitura = lerDocumento(original);

  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("Alinhamento alterado gera V2", () => {
  const resultado = prepararConteudoVisual(
    documento("center"),
    "Academia Arcana"
  );

  assert.equal(resultado.valido, true);
  assert.ok(resultado.conteudo.startsWith(PREFIXO_V2));
});

teste("Negrito e alinhamento preservados juntos", () => {
  const doc = documento("justify");

  doc.content[0].content[0].marks = [
    { type: "bold" },
    { type: "italic" },
  ];

  const normalizado = normalizarDocumento(doc);
  const leitura = lerDocumento(
    codificarDocumentoV2(normalizado)
  );

  assert.equal(leitura.valido, true);
  assert.deepEqual(leitura.documento, normalizado);
});

teste("Conversao legada nao descarta alinhamento", () => {
  assert.equal(
    validarDocumento(documento("center")).valido,
    false
  );
});

teste("Atributo desconhecido continua bloqueado", () => {
  const doc = documento("left");

  doc.content[0].attrs.desconhecido = true;

  assert.equal(
    lerDocumento(envelope(doc)).valido,
    false
  );
});

teste("Alinhamento removido permanece valido", () => {
  const doc = documento(null);
  const leitura = lerDocumento(codificarDocumentoV2(doc));

  assert.equal(leitura.valido, true);
  assert.equal(
    leitura.documento.content[0].attrs.textAlign,
    null
  );
});

console.log("TESTES_ALIGNMENT=" + aprovados + "/24");