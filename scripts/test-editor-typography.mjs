import assert from "node:assert/strict";

import {
  PREFIXO_V2,
  codificarDocumentoV2,
  lerDocumento,
  normalizarDocumento,
} from "../src/lib/editor/document-format.ts";

import {
  FONTES_ARCANA,
  TAMANHOS_ARCANA,
} from "../src/lib/editor/editor-typography.ts";

import {
  prepararConteudoVisual,
} from "../src/lib/editor/editor-document.ts";

import {
  validarDocumento,
} from "../src/lib/editor/validation.ts";

import {
  validarConteudoSalvamento,
} from "../src/lib/editor/save-validation.ts";

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function documento(atributos) {
  return {
    type: "doc",
    content: [{
      type: "paragraph",
      attrs: { textAlign: null },
      content: [{
        type: "text",
        text: "Academia Arcana",
        ...(atributos === undefined
          ? {}
          : {
              marks: [{
                type: "textStyle",
                attrs: atributos,
              }],
            }),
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

function verificar(doc) {
  const esperado = normalizarDocumento(doc);
  const codificado = codificarDocumentoV2(doc);
  const leitura = lerDocumento(codificado);

  assert.equal(leitura.valido, true);
  assert.deepEqual(leitura.documento, esperado);

  assert.equal(
    validarConteudoSalvamento(codificado).valido,
    true
  );

  return leitura.documento;
}

function rejeitar(doc) {
  assert.equal(
    lerDocumento(envelope(doc)).valido,
    false
  );

  assert.throws(() =>
    codificarDocumentoV2(doc)
  );
}

for (const fonte of FONTES_ARCANA) {
  teste("Fonte " + fonte.nome, () => {
    const doc = verificar(documento({
      fontFamily: fonte.valor,
    }));

    assert.equal(
      doc.content[0].content[0].marks[0]
        .attrs.fontFamily,
      fonte.valor
    );
  });
}

for (const tamanho of TAMANHOS_ARCANA) {
  teste("Tamanho " + tamanho, () => {
    const doc = verificar(documento({
      fontSize: tamanho,
    }));

    assert.equal(
      doc.content[0].content[0].marks[0]
        .attrs.fontSize,
      tamanho
    );
  });
}

for (const fonte of FONTES_ARCANA) {
  for (const tamanho of TAMANHOS_ARCANA) {
    teste(
      "Combinacao " + fonte.nome + " " + tamanho,
      () => {
        verificar(documento({
          color: "#49304f",
          fontFamily: fonte.valor,
          fontSize: tamanho,
        }));
      }
    );
  }
}

for (const valor of [
  "Comic Sans MS",
  "inherit",
  "url(https://example.invalid)",
  "Arial; display:none",
  "Georgia, Arial",
  123,
  true,
  {},
]) {
  teste(
    "Fonte invalida " + JSON.stringify(valor),
    () => {
      rejeitar(documento({
        fontFamily: valor,
      }));
    }
  );
}

for (const valor of [
  "0px",
  "-12px",
  "999px",
  "12em",
  "100%",
  "calc(12px + 1px)",
  "16px; display:none",
  16,
  true,
  {},
]) {
  teste(
    "Tamanho invalido " + JSON.stringify(valor),
    () => {
      rejeitar(documento({
        fontSize: valor,
      }));
    }
  );
}

for (const valor of [
  null,
  [],
  "",
  0,
  false,
]) {
  teste(
    "Atributos de paragrafo invalidos " +
      JSON.stringify(valor),
    () => {
      const doc = documento();

      doc.content[0].attrs = valor;

      rejeitar(doc);

      assert.throws(() =>
        normalizarDocumento(doc)
      );
    }
  );

  teste(
    "Atributos de destaque invalidos " +
      JSON.stringify(valor),
    () => {
      const doc = documento();

      doc.content[0].content[0].marks = [{
        type: "highlight",
        attrs: valor,
      }];

      rejeitar(doc);

      assert.throws(() =>
        normalizarDocumento(doc)
      );
    }
  );

  teste(
    "Atributos de estilo invalidos " +
      JSON.stringify(valor),
    () => {
      const doc = documento(valor);

      rejeitar(doc);

      assert.throws(() =>
        normalizarDocumento(doc)
      );
    }
  );
}

teste("Documento colorido anterior preservado", () => {
  const original = envelope(documento({
    color: "#49304f",
  }));

  const leitura = lerDocumento(original);

  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("Documento antigo sem tipografia preservado", () => {
  const original = envelope(documento());

  const leitura = lerDocumento(original);

  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("Documento legado preservado", () => {
  const original = "**Academia Arcana**";

  const leitura = lerDocumento(original);

  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("Tipografia combinada com outras marcas", () => {
  const doc = documento({
    color: "#315d99",
    fontFamily: "Georgia",
    fontSize: "24px",
  });

  doc.content[0].attrs.textAlign = "center";

  doc.content[0].content[0].marks.push(
    { type: "bold" },
    { type: "italic" },
    {
      type: "highlight",
      attrs: { color: "#f5dfa0" },
    }
  );

  verificar(normalizarDocumento(doc));
});

teste("Estilo completamente vazio rejeitado", () => {
  rejeitar(documento({
    color: null,
    fontFamily: null,
    fontSize: null,
  }));
});

teste("Remocao de fonte preserva tamanho e cor", () => {
  const doc = verificar(documento({
    color: "#49304f",
    fontFamily: null,
    fontSize: "20px",
  }));

  const attrs =
    doc.content[0].content[0].marks[0].attrs;

  assert.equal(attrs.color, "#49304f");
  assert.equal(attrs.fontFamily, null);
  assert.equal(attrs.fontSize, "20px");
});

teste("Remocao de tamanho preserva fonte e cor", () => {
  const doc = verificar(documento({
    color: "#49304f",
    fontFamily: "Georgia",
    fontSize: null,
  }));

  const attrs =
    doc.content[0].content[0].marks[0].attrs;

  assert.equal(attrs.color, "#49304f");
  assert.equal(attrs.fontFamily, "Georgia");
  assert.equal(attrs.fontSize, null);
});

teste("Remocao de cor preserva fonte e tamanho", () => {
  const doc = verificar(documento({
    color: null,
    fontFamily: "Arial",
    fontSize: "18px",
  }));

  const attrs =
    doc.content[0].content[0].marks[0].attrs;

  assert.equal(attrs.color, null);
  assert.equal(attrs.fontFamily, "Arial");
  assert.equal(attrs.fontSize, "18px");
});

teste("Fonte nao pode ser descartada pelo legado", () => {
  assert.equal(
    validarDocumento(documento({
      fontFamily: "Georgia",
    })).valido,
    false
  );
});

teste("Tamanho nao pode ser descartado pelo legado", () => {
  assert.equal(
    validarDocumento(documento({
      fontSize: "24px",
    })).valido,
    false
  );
});

teste("Atributo tipografico desconhecido rejeitado", () => {
  rejeitar(documento({
    fontFamily: "Georgia",
    estiloDesconhecido: "teste",
  }));
});

teste("Alteracao tipografica gera formato V2", () => {
  const resultado = prepararConteudoVisual(
    documento({
      fontFamily: "Georgia",
      fontSize: "24px",
    }),
    "Academia Arcana"
  );

  assert.equal(resultado.valido, true);
  assert.ok(resultado.conteudo.startsWith(PREFIXO_V2));
});

assert.equal(aprovados, 107);

console.log(
  "TESTES_TYPOGRAPHY=" + aprovados + "/107"
);