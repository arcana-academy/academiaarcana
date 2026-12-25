import assert from "node:assert/strict";

import katex from "katex";

const { codificarDocumentoV2, lerDocumento, PREFIXO_V2 } = await import(
  "../src/lib/editor/document-format.ts"
);
const { LIMITES_FORMULA, OPCOES_KATEX } = await import(
  "../src/lib/editor/formula-security.ts"
);
const { validarConteudoSalvamento } = await import(
  "../src/lib/editor/save-validation.ts"
);
const { validarDocumento } = await import("../src/lib/editor/validation.ts");
const { extrairTexto, extrairTrecho } = await import(
  "../src/app/(portal)/grimorios/busca-conteudo.ts"
);

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

const texto = (text) => ({ type: "text", text });
const linha = (latex) => ({ type: "inlineMath", attrs: { latex } });
const bloco = (latex) => ({ type: "blockMath", attrs: { latex } });
const paragrafo = (...content) => ({
  type: "paragraph",
  attrs: { textAlign: null },
  content,
});
const doc = (...content) => ({ type: "doc", content });
// Monta o texto salvo sem passar pela codificação, como faria um envio direto.
const bruto = (documento) =>
  PREFIXO_V2 + JSON.stringify({ formato: "arcana", versao: 2, documento });

function recusa(documento, motivo) {
  const resultado = validarConteudoSalvamento(bruto(documento));
  assert.equal(resultado.valido, false);
  assert.match(resultado.erro, motivo);
}

const comFormulas = doc(
  paragrafo(texto("Área: "), linha("\\pi r^2"), texto(".")),
  bloco("\\frac{a}{b}"),
  {
    type: "bulletList",
    content: [{ type: "listItem", content: [paragrafo(linha("x_1"))] }],
  },
  { type: "blockquote", content: [bloco("\\sqrt{2}")] }
);

teste("Fórmulas em linha e em bloco são salvas e relidas iguais", () => {
  const salvo = codificarDocumentoV2(comFormulas);
  assert.deepEqual(validarConteudoSalvamento(salvo), {
    valido: true,
    formato: "v2",
  });
  assert.equal(codificarDocumentoV2(lerDocumento(salvo).documento), salvo);
});

teste("Fórmula convive com negrito e com tabela", () => {
  const celula = {
    type: "tableCell",
    attrs: { colspan: 1, rowspan: 1, colwidth: null, align: null },
    content: [paragrafo(linha("x")), bloco("y")],
  };
  const salvo = codificarDocumentoV2(
    doc(paragrafo({ ...linha("x"), marks: [{ type: "bold" }] }), {
      type: "table",
      content: [{ type: "tableRow", content: [celula] }],
    })
  );
  assert.equal(validarConteudoSalvamento(salvo).valido, true);
});

teste("Documento com fórmula nunca cai no formato antigo", () => {
  assert.equal(validarDocumento(comFormulas).valido, false);
});

teste("Páginas sem fórmula continuam exatamente iguais", () => {
  const v2 = bruto(doc(paragrafo(texto("Custa R$ 5"))));
  assert.equal(codificarDocumentoV2(lerDocumento(v2).documento), v2);

  const antigo = lerDocumento("Custa R$ 5 e $$x^2$$");
  assert.equal(antigo.formato, "legado");
  assert.deepEqual(antigo.documento.content[0].content, [
    texto("Custa R$ 5 e $$x^2$$"),
  ]);
});

teste("Fórmula vazia, longa, com campo extra ou em excesso é recusada", () => {
  const { caracteres, quantidade, caracteresPorPagina } = LIMITES_FORMULA;

  assert.equal(
    validarConteudoSalvamento(bruto(doc(bloco("x".repeat(caracteres)))))
      .valido,
    true
  );
  recusa(doc(bloco("x".repeat(caracteres + 1))), /limite de caracteres/);
  recusa(doc(bloco(" \n ")), /vazia/);

  for (const invalida of [
    { type: "blockMath" },
    { type: "blockMath", attrs: { latex: 5 } },
    { type: "blockMath", attrs: { latex: "x", href: "https://exemplo.com" } },
    { ...bloco("x"), content: [paragrafo(texto("x"))] },
    { ...bloco("x"), html: "<b>x</b>" },
  ]) {
    recusa(doc(invalida), /Estrutura de formula/);
  }

  const muitas = Array.from({ length: quantidade }, () => linha("x"));
  assert.equal(
    validarConteudoSalvamento(bruto(doc(paragrafo(...muitas)))).valido,
    true
  );
  recusa(doc(paragrafo(...muitas, linha("x"))), /Limite de formulas/);

  const cheias = Array.from({ length: caracteresPorPagina / caracteres }, () =>
    bloco("x".repeat(caracteres))
  );
  assert.equal(
    validarConteudoSalvamento(bruto(doc(...cheias))).valido,
    true
  );
  recusa(doc(...cheias, bloco("x")), /Limite de formulas/);
});

teste("A busca encontra o texto da fórmula", () => {
  const extraido = extrairTexto(codificarDocumentoV2(comFormulas));
  assert.equal(extraido, "Área: \\pi r^2.\n\\frac{a}{b}\nx_1\n\\sqrt{2}\n");
  assert.equal(extrairTrecho(extraido, "\\frac{a}").termo, "\\frac{a}");
});

teste("Comandos de link, imagem e HTML não têm efeito", () => {
  for (const latex of [
    "\\href{javascript:alert(1)}{x}",
    "\\url{https://exemplo.com}",
    "\\includegraphics{https://exemplo.com/a.png}",
    "\\htmlStyle{position:fixed}{x}",
    "\\htmlId{alvo}{x}",
    "\\htmlData{a=b}{x}",
  ]) {
    const html = katex.renderToString(latex, OPCOES_KATEX);
    const visivel = html.replace(/<annotation.*?<\/annotation>/gs, "");
    assert.doesNotMatch(
      visivel,
      /<(a|img)\b|href=|src=|position:fixed|id="|data-a/
    );
  }

  assert.doesNotMatch(
    katex.renderToString("\\text{<img src=x onerror=alert(1)>}", OPCOES_KATEX),
    /<img/
  );
});

teste("Macro que se repete sem fim é interrompida", () => {
  assert.throws(
    () => katex.renderToString("\\def\\a{\\a\\a}\\a", OPCOES_KATEX),
    /Too many expansions/
  );
});

teste("Acentos são aceitos e tamanho exagerado é limitado", () => {
  assert.match(katex.renderToString("\\text{ação}", OPCOES_KATEX), /ação/);
  assert.doesNotMatch(
    katex.renderToString("\\rule{900em}{900em}", OPCOES_KATEX),
    /:900em/
  );
});

console.log(`\nFórmulas: ${aprovados} testes aprovados.`);
