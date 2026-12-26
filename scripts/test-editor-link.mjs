import assert from "node:assert/strict";
import { test } from "node:test";

import { getSchema } from "@tiptap/core";
import { EditorState, TextSelection } from "@tiptap/pm/state";

const { codificarDocumentoV2, lerDocumento, PREFIXO_V2 } = await import(
  "../src/lib/editor/document-format.ts"
);
const { enderecoPermitido, linkSelecionado, normalizarEndereco } = await import(
  "../src/lib/editor/link.ts"
);
const { prepararConteudoVisual } = await import(
  "../src/lib/editor/editor-document.ts"
);
const { validarConteudoSalvamento } = await import(
  "../src/lib/editor/save-validation.ts"
);
const { criarExtensoesArcana } = await import(
  "../src/components/editor/editor-extensions.ts"
);

const documento = (attrs, text = "fonte") => ({
  type: "doc",
  content: [
    {
      type: "paragraph",
      attrs: { textAlign: null },
      content: [
        { type: "text", text: "Ver " },
        { type: "text", text, marks: [{ type: "link", attrs }] },
        { type: "text", text: " aqui" },
      ],
    },
  ],
});
// Monta o texto salvo sem passar pela codificação, como faria um envio direto.
const bruto = (valor) =>
  PREFIXO_V2 +
  JSON.stringify({ formato: "arcana", versao: 2, documento: valor });

test("endereço digitado é completado", () => {
  assert.equal(normalizarEndereco(" exemplo.com "), "https://exemplo.com/");
  assert.equal(
    normalizarEndereco("http://exemplo.com/a?b=1#c"),
    "http://exemplo.com/a?b=1#c"
  );
  assert.equal(
    normalizarEndereco("https://pt.wikipedia.org/wiki/História"),
    "https://pt.wikipedia.org/wiki/Hist%C3%B3ria"
  );
});

const PERIGOSOS = [
  "javascript:alert(1)",
  "JavaScript:alert(1)",
  "java\nscript:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "vbscript:x",
  "file:///etc/passwd",
  "//exemplo.com",
  "/grimorios",
  "https://banco.com@exemplo.com",
  "https://a:b@exemplo.com",
  "https://exemplo.com\\@outro.com",
  "https://exemplo.com/\"onclick=x",
  "https://exemplo.com/a b",
  "https://",
  "",
  null,
  7,
  "https://exemplo.com/" + "a".repeat(2000),
];

test("servidor recusa endereço perigoso ou malformado", () => {
  for (const href of PERIGOSOS) {
    assert.equal(enderecoPermitido(href), false, String(href));
    const resultado = validarConteudoSalvamento(bruto(documento({ href })));
    assert.equal(resultado.valido, false, String(href));
  }
  assert.equal(validarConteudoSalvamento(bruto(documento({}))).valido, false);
});

test("o que a tela produz é sempre aceito ou recusado antes de gravar", () => {
  for (const texto of PERIGOSOS.filter((item) => typeof item === "string")) {
    const href = normalizarEndereco(texto);
    assert.ok(href === null || enderecoPermitido(href), texto);
  }
  for (const texto of ["javascript:alert(1)", "mailto:a@b.com", "palavra", ""]) {
    assert.equal(normalizarEndereco(texto), null, texto);
  }
});

test("servidor recusa atributo desconhecido no link", () => {
  const href = "https://exemplo.com/";
  for (const extra of [{ target: "_self" }, { onclick: "x" }, { class: "y" }]) {
    assert.equal(
      validarConteudoSalvamento(bruto(documento({ href, ...extra }))).valido,
      false
    );
  }
});

test("link é salvo e relido igual, e página antiga só muda se for editada", () => {
  const comLink = documento({ href: "https://exemplo.com/" });
  const salvo = codificarDocumentoV2(comLink);
  assert.deepEqual(validarConteudoSalvamento(salvo), {
    valido: true,
    formato: "v2",
  });
  assert.equal(codificarDocumentoV2(lerDocumento(salvo).documento), salvo);

  const antigo = "Ver https://exemplo.com aqui";
  assert.equal(
    prepararConteudoVisual(lerDocumento(antigo).documento, antigo).conteudo,
    antigo
  );
  const editado = prepararConteudoVisual(comLink, antigo);
  assert.equal(editado.valido, true);
  assert.equal(editado.conteudo, salvo);
});

test("acha o link pelo cursor, mesmo com negrito em parte dele", () => {
  const schema = getSchema(criarExtensoesArcana());
  const link = { type: "link", attrs: { href: "https://exemplo.com/" } };
  const doc = schema.nodeFromJSON({
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Ver " },
          { type: "text", text: "fon", marks: [link] },
          { type: "text", text: "te", marks: [link, { type: "bold" }] },
          { type: "text", text: " aqui" },
        ],
      },
    ],
  });
  const em = (de, ate = de) =>
    linkSelecionado(
      EditorState.create({ doc, selection: TextSelection.create(doc, de, ate) })
    );
  const achado = { from: 5, to: 10, endereco: "https://exemplo.com/" };

  assert.deepEqual(em(6), achado);
  assert.deepEqual(em(9), achado);
  assert.deepEqual(em(5, 10), achado);
  assert.equal(em(2), null);
  assert.equal(em(6, 12), null);
});
