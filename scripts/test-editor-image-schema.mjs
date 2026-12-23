import assert from "node:assert/strict";

import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";

import {
  ArcanaImage,
} from "../src/components/editor/image-extension.ts";

import {
  LIMITES_IMAGEM,
  identificadorImagemPermitido,
  formatoImagemPermitido,
  verificarAtributosImagem,
  verificarImagensDocumento,
} from "../src/lib/editor/image-security.ts";

const esquema = getSchema([
  StarterKit,
  ArcanaImage,
]);

const tipo = esquema.nodes.image;

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function atributos(alteracoes = {}) {
  return {
    imageId: "11111111-1111-4111-8111-111111111111",
    alt: "Ilustracao Arcana",
    caption: "Figura 01",
    widthPercent: 75,
    alignment: "center",
    originalWidth: 1200,
    originalHeight: 800,
    ...alteracoes,
  };
}

function imagem(alteracoes = {}) {
  return {
    type: "image",
    attrs: atributos(alteracoes),
  };
}

function documento(...imagens) {
  return {
    type: "doc",
    content: [
      { type: "paragraph" },
      ...imagens,
      { type: "paragraph" },
    ],
  };
}

function aceitar(alteracoes = {}) {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos(alteracoes)
    )
  );
}

function rejeitar(alteracoes = {}) {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos(alteracoes)
    )
  );
}

teste("01 - Schema de imagem existente", () => {
  assert.ok(tipo);
});

teste("02 - Imagem como bloco", () => {
  assert.equal(tipo.isBlock, true);
  assert.equal(tipo.isInline, false);
});

teste("03 - Imagem atomica", () => {
  assert.equal(tipo.isAtom, true);
  assert.equal(tipo.isLeaf, true);
});

teste("04 - Imagem selecionavel", () => {
  assert.equal(tipo.spec.selectable, true);
});

teste("05 - Imagem arrastavel", () => {
  assert.equal(tipo.spec.draggable, true);
});

teste("06 - Apenas atributos autorizados", () => {
  assert.deepEqual(
    Object.keys(tipo.spec.attrs).sort(),
    Object.keys(atributos()).sort()
  );
});

teste("07 - Atributo src ausente", () => {
  assert.equal(
    Object.hasOwn(tipo.spec.attrs, "src"),
    false
  );
});

teste("08 - Atributo title ausente", () => {
  assert.equal(
    Object.hasOwn(tipo.spec.attrs, "title"),
    false
  );
});

teste("09 - Base64 desativado", () => {
  assert.equal(
    ArcanaImage.options.allowBase64,
    false
  );
});

teste("10 - Redimensionamento nativo desativado", () => {
  assert.equal(
    ArcanaImage.options.resize,
    false
  );
});

teste("11 - Atributos validos", () => {
  aceitar();
});

teste("12 - UUID v4 valido", () => {
  assert.equal(
    identificadorImagemPermitido(
      atributos().imageId
    ),
    true
  );
});

teste("13 - Identificador vazio rejeitado", () => {
  rejeitar({ imageId: "" });
});

teste("14 - UUID invalido rejeitado", () => {
  rejeitar({ imageId: "imagem-01" });
});

teste("15 - UUID de versao incorreta rejeitado", () => {
  rejeitar({
    imageId: "11111111-1111-1111-8111-111111111111",
  });
});

teste("16 - URL externa como identificador rejeitada", () => {
  rejeitar({
    imageId: "https://example.com/imagem.png",
  });
});

teste("17 - Data URL rejeitada", () => {
  rejeitar({
    imageId: "data:image/png;base64,AAAA",
  });
});

teste("18 - Blob URL rejeitada", () => {
  rejeitar({
    imageId: "blob:https://example.com/123",
  });
});

teste("19 - Caminho relativo rejeitado", () => {
  rejeitar({
    imageId: "../../imagem.png",
  });
});

teste("20 - Atributo src adicional rejeitado", () => {
  rejeitar({
    src: "https://example.com/imagem.png",
  });
});

teste("21 - Atributo onerror rejeitado", () => {
  rejeitar({
    onerror: "codigo-nao-permitido",
  });
});

teste("22 - Atributo obrigatorio ausente rejeitado", () => {
  const attrs = atributos();
  delete attrs.imageId;

  assert.throws(() =>
    verificarAtributosImagem(attrs)
  );
});

teste("23 - Texto alternativo vazio permitido", () => {
  aceitar({ alt: "" });
});

teste("24 - Texto alternativo no limite", () => {
  aceitar({
    alt: "a".repeat(250),
  });
});

teste("25 - Texto alternativo excessivo rejeitado", () => {
  rejeitar({
    alt: "a".repeat(251),
  });
});

teste("26 - Legenda no limite", () => {
  aceitar({
    caption: "a".repeat(500),
  });
});

teste("27 - Legenda excessiva rejeitada", () => {
  rejeitar({
    caption: "a".repeat(501),
  });
});

teste("28 - Unicode valido preservado", () => {
  aceitar({
    alt: "Ilustracao \u2728",
    caption: "Revis\u00e3o Arcana",
  });
});

teste("29 - Caractere NUL rejeitado", () => {
  rejeitar({
    caption: "Arcana\u0000",
  });
});

teste("30 - Unicode incompleto rejeitado", () => {
  rejeitar({
    alt: "\uD800",
  });
});

teste("31 - Largura minima permitida", () => {
  aceitar({ widthPercent: 10 });
});

teste("32 - Largura maxima permitida", () => {
  aceitar({ widthPercent: 100 });
});

teste("33 - Largura abaixo do limite rejeitada", () => {
  rejeitar({ widthPercent: 9 });
});

teste("34 - Largura acima do limite rejeitada", () => {
  rejeitar({ widthPercent: 101 });
});

teste("35 - Largura fracionaria rejeitada", () => {
  rejeitar({ widthPercent: 50.5 });
});

teste("36 - Largura textual rejeitada", () => {
  rejeitar({ widthPercent: "75%" });
});

teste("37 - Alinhamentos autorizados", () => {
  for (const alignment of [
    "left",
    "center",
    "right",
  ]) {
    aceitar({ alignment });
  }
});

teste("38 - Alinhamento desconhecido rejeitado", () => {
  rejeitar({ alignment: "justify" });
});

teste("39 - Dimensoes minimas permitidas", () => {
  aceitar({
    originalWidth: 1,
    originalHeight: 1,
  });
});

teste("40 - Dimensoes maximas permitidas", () => {
  aceitar({
    originalWidth: 4096,
    originalHeight: 4096,
  });
});

teste("41 - Dimensao excessiva rejeitada", () => {
  rejeitar({
    originalWidth: 4097,
  });

  rejeitar({
    originalHeight: 4097,
  });
});

teste("42 - Dimensao zero rejeitada", () => {
  rejeitar({
    originalWidth: 0,
  });
});

teste("43 - Formatos autorizados", () => {
  for (const formato of [
    "image/png",
    "image/jpeg",
    "image/webp",
  ]) {
    assert.equal(
      formatoImagemPermitido(formato),
      true
    );
  }
});

teste("44 - Formatos proibidos rejeitados", () => {
  for (const formato of [
    "image/svg+xml",
    "image/gif",
    "text/html",
    "application/pdf",
    "",
    null,
  ]) {
    assert.equal(
      formatoImagemPermitido(formato),
      false
    );
  }
});

teste("45 - Limite de arquivo declarado", () => {
  assert.equal(
    LIMITES_IMAGEM.bytes,
    5242880
  );
});

teste("46 - Documento com imagem valido", () => {
  const doc = documento(imagem());

  verificarImagensDocumento(doc);

  const no = esquema.nodeFromJSON(doc);

  no.check();

  const serializado = JSON.parse(
    JSON.stringify(no.toJSON())
  );

  assert.deepEqual(
    serializado,
    doc
  );

  verificarImagensDocumento(serializado);

  const restaurado =
    esquema.nodeFromJSON(serializado);

  restaurado.check();

  assert.equal(
    no.eq(restaurado),
    true
  );
});

teste("47 - Vinte imagens permitidas", () => {
  const doc = documento(
    ...Array.from(
      { length: 20 },
      () => imagem()
    )
  );

  assert.doesNotThrow(() =>
    verificarImagensDocumento(doc)
  );
});

teste("48 - Vinte e uma imagens rejeitadas", () => {
  const doc = documento(
    ...Array.from(
      { length: 21 },
      () => imagem()
    )
  );

  assert.throws(() =>
    verificarImagensDocumento(doc)
  );
});

teste("49 - Imagem com conteudo interno rejeitada", () => {
  const no = imagem();

  no.content = [{
    type: "paragraph",
  }];

  assert.throws(() =>
    verificarImagensDocumento(
      documento(no)
    )
  );
});

teste("50 - Imagem com marcas ou texto rejeitada", () => {
  const comMarca = imagem();

  comMarca.marks = [{
    type: "bold",
  }];

  assert.throws(() =>
    verificarImagensDocumento(
      documento(comMarca)
    )
  );

  const comTexto = imagem();

  comTexto.text = "Conteudo indevido";

  assert.throws(() =>
    verificarImagensDocumento(
      documento(comTexto)
    )
  );
});

assert.equal(aprovados, 50);

console.log(
  "TESTES_IMAGE_SCHEMA=" +
  aprovados + "/50"
);