import assert from "node:assert/strict";

import {
  verificarImagensDocumento,
} from "../src/lib/editor/image-security.ts";

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log(`PASS - ${nome}`);
}

function imagem(alteracoes = {}) {
  return {
    type: "image",
    attrs: {
      imageId: "11111111-1111-4111-8111-111111111111",
      alt: "Imagem de estudo",
      caption: "Academia Arcana",
      widthPercent: 100,
      alignment: "center",
      originalWidth: 800,
      originalHeight: 600,
    },
    ...alteracoes,
  };
}

function documento(...content) {
  return { type: "doc", content };
}

function aceitar(valor) {
  assert.doesNotThrow(() =>
    verificarImagensDocumento(valor)
  );
}

function rejeitar(valor, motivo) {
  assert.throws(
    () => verificarImagensDocumento(valor),
    motivo
  );
}

teste("01 - Documento vazio", () => {
  aceitar(documento());
});

teste("02 - Paragrafo sem imagens", () => {
  aceitar(documento({ type: "paragraph" }));
});

teste("03 - Imagem valida", () => {
  aceitar(documento(imagem()));
});

teste("04 - Varias imagens validas", () => {
  aceitar(documento(imagem(), imagem(), imagem()));
});

teste("05 - Limite de 20 imagens", () => {
  aceitar(documento(
    ...Array.from({ length: 20 }, () => imagem())
  ));
});

teste("06 - Rejeitar 21 imagens", () => {
  rejeitar(
    documento(
      ...Array.from({ length: 21 }, () => imagem())
    ),
    /Limite de imagens/
  );
});

teste("07 - Rejeitar raiz nula", () => {
  rejeitar(null, /No de documento invalido/);
});

teste("08 - Rejeitar raiz indefinida", () => {
  rejeitar(undefined, /No de documento invalido/);
});

teste("09 - Rejeitar raiz numerica", () => {
  rejeitar(42, /No de documento invalido/);
});

teste("10 - Rejeitar raiz textual", () => {
  rejeitar("documento", /No de documento invalido/);
});

teste("11 - Rejeitar raiz array", () => {
  rejeitar([], /No de documento invalido/);
});

teste("12 - Rejeitar no sem tipo", () => {
  rejeitar(documento({}), /Tipo de no invalido/);
});

teste("13 - Rejeitar tipo vazio", () => {
  rejeitar(
    documento({ type: "" }),
    /Tipo de no invalido/
  );
});

teste("14 - Rejeitar tipo numerico", () => {
  rejeitar(
    documento({ type: 123 }),
    /Tipo de no invalido/
  );
});

teste("15 - Rejeitar filho nulo", () => {
  rejeitar(documento(null), /No de documento invalido/);
});

teste("16 - Rejeitar filho array", () => {
  rejeitar(documento([]), /No de documento invalido/);
});

teste("17 - Rejeitar content textual", () => {
  rejeitar(
    { type: "doc", content: "texto" },
    /Conteudo de no invalido/
  );
});

teste("18 - Rejeitar content objeto", () => {
  rejeitar(
    { type: "doc", content: {} },
    /Conteudo de no invalido/
  );
});

teste("19 - Rejeitar content nulo", () => {
  rejeitar(
    { type: "doc", content: null },
    /Conteudo de no invalido/
  );
});

teste("20 - Rejeitar marks malformado", () => {
  rejeitar(
    documento({ type: "paragraph", marks: {} }),
    /Marcacoes de no invalidas/
  );
});

teste("21 - Rejeitar src no no de imagem", () => {
  rejeitar(
    documento(imagem({ src: "https://example.invalid/a.png" })),
    /Estrutura de imagem invalida/
  );
});

teste("22 - Rejeitar propriedade desconhecida", () => {
  rejeitar(
    documento(imagem({ propriedade: true })),
    /Estrutura de imagem invalida/
  );
});

teste("23 - Rejeitar content vazio na imagem", () => {
  rejeitar(
    documento(imagem({ content: [] })),
    /Estrutura de imagem invalida/
  );
});

teste("24 - Rejeitar content interno na imagem", () => {
  rejeitar(
    documento(imagem({
      content: [{ type: "paragraph" }],
    })),
    /Estrutura de imagem invalida/
  );
});

teste("25 - Rejeitar marks vazio na imagem", () => {
  rejeitar(
    documento(imagem({ marks: [] })),
    /Estrutura de imagem invalida/
  );
});

teste("26 - Rejeitar texto dentro da imagem", () => {
  rejeitar(
    documento(imagem({ text: "texto" })),
    /Estrutura de imagem invalida/
  );
});

teste("27 - Interromper referencia circular", () => {
  const doc = documento();
  doc.content.push(doc);

  rejeitar(doc, /Complexidade do documento excedida/);
});

function documentoProfundo(profundidade) {
  const raiz = documento();
  let atual = raiz;

  for (let i = 0; i < profundidade; i++) {
    const filho = { type: "paragraph", content: [] };
    atual.content.push(filho);
    atual = filho;
  }

  return raiz;
}

teste("28 - Aceitar profundidade estrutural 80", () => {
  aceitar(documentoProfundo(80));
});

teste("29 - Rejeitar profundidade estrutural 81", () => {
  rejeitar(
    documentoProfundo(81),
    /Complexidade do documento excedida/
  );
});

teste("30 - Rejeitar mais de 100000 nos", () => {
  const doc = {
    type: "doc",
    content: Array.from(
      { length: 100000 },
      () => ({ type: "paragraph" })
    ),
  };

  rejeitar(doc, /Complexidade do documento excedida/);
});

assert.equal(aprovados, 30);

console.log(`IMAGE_STRUCTURE_TESTS=${aprovados}/30`);