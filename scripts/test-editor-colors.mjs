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
  CORES_TEXTO,
  CORES_DESTAQUE,
} = await import("../src/lib/editor/editor-palette.ts");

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

function documento(marcas = []) {
  return {
    type: "doc",
    content: [{
      type: "paragraph",
      attrs: { textAlign: null },
      content: [{
        type: "text",
        text: "Academia Arcana",
        ...(marcas.length ? { marks: marcas } : {}),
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

function verificarCor(tipo, cor) {
  const doc = documento([
    { type: tipo, attrs: { color: cor } },
  ]);

  const codificado = codificarDocumentoV2(doc);
  const leitura = lerDocumento(codificado);

  assert.equal(leitura.valido, true);

  assert.equal(
    leitura.documento.content[0]
      .content[0].marks[0].attrs.color,
    cor
  );

  assert.equal(
    validarConteudoSalvamento(codificado).valido,
    true
  );
}

for (const cor of CORES_TEXTO) {
  teste("Cor de texto " + cor.nome, () => {
    verificarCor("textStyle", cor.valor);
  });
}

for (const cor of CORES_DESTAQUE) {
  teste("Destaque " + cor.nome, () => {
    verificarCor("highlight", cor.valor);
  });
}

for (const tipo of ["textStyle", "highlight"]) {
  for (const cor of [
    "red",
    "#ffffff",
    "url(https://example.invalid)",
    "var(--cor)",
    "red; display:none",
    123,
    true,
    {},
  ]) {
    teste(
      tipo + " rejeita " + JSON.stringify(cor),
      () => {
        const doc = documento([
          { type: tipo, attrs: { color: cor } },
        ]);

        assert.throws(() =>
          normalizarDocumento(doc)
        );

        assert.equal(
          lerDocumento(envelope(doc)).valido,
          false
        );
      }
    );
  }
}

teste("Marca-texto antigo sem atributo", () => {
  const doc = documento([
    { type: "highlight" },
  ]);

  const leitura = lerDocumento(envelope(doc));

  assert.equal(leitura.valido, true);
  assert.equal(
    leitura.documento.content[0]
      .content[0].marks[0].attrs.color,
    null
  );
});

teste("Marca-texto antigo preservado integralmente", () => {
  const original = envelope(documento([
    { type: "highlight" },
  ]));

  const leitura = lerDocumento(original);
  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("Marca-texto legado preservado", () => {
  const original = "==Academia Arcana==";
  const leitura = lerDocumento(original);

  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("Destaque padrao continua valido", () => {
  verificarCor("highlight", null);
});

teste("Cor de texto vazia rejeitada", () => {
  const doc = documento([
    { type: "textStyle", attrs: { color: null } },
  ]);

  assert.equal(
    lerDocumento(envelope(doc)).valido,
    false
  );
});

teste("Cor e destaque combinados", () => {
  const doc = normalizarDocumento(documento([
    {
      type: "textStyle",
      attrs: { color: "#49304f" },
    },
    {
      type: "highlight",
      attrs: { color: "#f5dfa0" },
    },
  ]));

  const leitura = lerDocumento(
    codificarDocumentoV2(doc)
  );

  assert.equal(leitura.valido, true);
  assert.deepEqual(leitura.documento, doc);
});

teste("Cor, destaque, negrito e alinhamento", () => {
  const original = documento([
    { type: "bold" },
    {
      type: "textStyle",
      attrs: { color: "#315d99" },
    },
    {
      type: "highlight",
      attrs: { color: "#bce2c2" },
    },
  ]);

  original.content[0].attrs.textAlign = "center";

  const doc = normalizarDocumento(original);
  const leitura = lerDocumento(
    codificarDocumentoV2(doc)
  );

  assert.equal(leitura.valido, true);
  assert.deepEqual(leitura.documento, doc);
});

teste("Cor nao pode ser descartada pelo legado", () => {
  assert.equal(
    validarDocumento(documento([
      {
        type: "textStyle",
        attrs: { color: "#49304f" },
      },
    ])).valido,
    false
  );
});

teste("Destaque colorido nao pode ser descartado", () => {
  assert.equal(
    validarDocumento(documento([
      {
        type: "highlight",
        attrs: { color: "#f5dfa0" },
      },
    ])).valido,
    false
  );
});

teste("Atributo de cor desconhecido bloqueado", () => {
  const doc = documento([
    {
      type: "textStyle",
      attrs: {
        color: "#49304f",
        estilo: "desconhecido",
      },
    },
  ]);

  assert.equal(
    lerDocumento(envelope(doc)).valido,
    false
  );
});

teste("Alteracao de cor gera V2", () => {
  const resultado = prepararConteudoVisual(
    documento([
      {
        type: "textStyle",
        attrs: { color: "#49304f" },
      },
    ]),
    "Academia Arcana"
  );

  assert.equal(resultado.valido, true);
  assert.ok(resultado.conteudo.startsWith(PREFIXO_V2));
});

teste("Documento sem cores continua valido", () => {
  const doc = documento();
  const esperado = normalizarDocumento(doc);

  const leitura = lerDocumento(
    codificarDocumentoV2(doc)
  );

  assert.equal(leitura.valido, true);
  assert.deepEqual(leitura.documento, esperado);

  assert.deepEqual(
    JSON.parse(JSON.stringify(leitura.documento)),
    doc
  );
});

assert.equal(aprovados, 42);

console.log("TESTES_COLORS=" + aprovados + "/42");