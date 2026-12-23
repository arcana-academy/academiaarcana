import assert from "node:assert/strict";

import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";

import {
  EditorState,
  TextSelection,
  NodeSelection,
} from "@tiptap/pm/state";

import {
  history,
  undo,
  redo,
} from "@tiptap/pm/history";

import {
  ArcanaImage,
} from "../src/components/editor/image-extension.ts";

import {
  ArcanaImageProtection,
  CHAVE_PROTECAO_IMAGEM,
} from "../src/components/editor/image-protection-extension.ts";

import {
  verificarImagensDocumento,
} from "../src/lib/editor/image-security.ts";

const esquema = getSchema([
  StarterKit,
  ArcanaImage,
]);

const protecao =
  ArcanaImageProtection.config
    .addProseMirrorPlugins
    .call(ArcanaImageProtection);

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
  return esquema.nodes.image.create(
    atributos(alteracoes)
  );
}

function paragrafo(texto) {
  return esquema.nodes.paragraph.create(
    null,
    texto
      ? esquema.text(texto)
      : null
  );
}

function estado(quantidade = 1) {
  const doc = esquema.nodes.doc.create(
    null,
    [
      paragrafo("Antes"),
      ...Array.from(
        { length: quantidade },
        () => imagem()
      ),
      paragrafo("Depois"),
    ]
  );

  doc.check();

  verificarImagensDocumento(
    doc.toJSON()
  );

  return EditorState.create({
    schema: esquema,
    doc,
    plugins: [
      ...protecao,
      history(),
    ],
  });
}

function localizar(estadoAtual) {
  const imagens = [];

  estadoAtual.doc.descendants(
    (no, pos) => {
      if (no.type.name === "image") {
        imagens.push({ no, pos });
      }
    }
  );

  return imagens;
}

function inserir(
  anterior,
  alteracoes = {}
) {
  return anterior.tr.insert(
    anterior.doc.firstChild.nodeSize,
    imagem(alteracoes)
  );
}

function alterar(
  anterior,
  alteracoes
) {
  const { no, pos } =
    localizar(anterior)[0];

  return anterior.tr.setNodeMarkup(
    pos,
    undefined,
    {
      ...no.attrs,
      ...alteracoes,
    }
  );
}

function aceitar(anterior, transacao) {
  const resultado =
    anterior.applyTransaction(transacao);

  assert.ok(
    resultado.transactions.includes(
      transacao
    )
  );

  resultado.state.doc.check();

  verificarImagensDocumento(
    resultado.state.doc.toJSON()
  );

  return resultado.state;
}

function rejeitar(anterior, transacao) {
  const resultado =
    anterior.applyTransaction(transacao);

  assert.equal(
    resultado.transactions.length,
    0
  );

  assert.equal(
    resultado.state,
    anterior
  );

  assert.ok(
    resultado.state.doc.eq(
      anterior.doc
    )
  );
}

function aceitarAtributo(chave, valor) {
  const anterior = estado();

  const novo = aceitar(
    anterior,
    alterar(
      anterior,
      { [chave]: valor }
    )
  );

  assert.equal(
    localizar(novo)[0].no.attrs[chave],
    valor
  );
}

function rejeitarAtributo(chave, valor) {
  const anterior = estado();

  rejeitar(
    anterior,
    alterar(
      anterior,
      { [chave]: valor }
    )
  );
}

teste("01 - Plugin de protecao registrado", () => {
  const atual = estado();

  assert.ok(
    CHAVE_PROTECAO_IMAGEM.get(atual)
  );
});

teste("02 - Insercao valida aceita", () => {
  const anterior = estado(0);

  const novo = aceitar(
    anterior,
    inserir(anterior)
  );

  assert.equal(
    localizar(novo).length,
    1
  );
});

teste("03 - Insercao sem identificador rejeitada", () => {
  const anterior = estado(0);

  rejeitar(
    anterior,
    inserir(
      anterior,
      { imageId: null }
    )
  );
});

teste("04 - UUID invalido rejeitado", () => {
  rejeitarAtributo(
    "imageId",
    "imagem-01"
  );
});

teste("05 - URL externa rejeitada", () => {
  rejeitarAtributo(
    "imageId",
    "https://example.com/imagem.png"
  );
});

teste("06 - Base64 rejeitado", () => {
  rejeitarAtributo(
    "imageId",
    "data:image/png;base64,AAAA"
  );
});

teste("07 - Blob URL rejeitada", () => {
  rejeitarAtributo(
    "imageId",
    "blob:https://example.com/123"
  );
});

teste("08 - Caminho relativo rejeitado", () => {
  rejeitarAtributo(
    "imageId",
    "../../imagem.png"
  );
});

teste("09 - Vigesima imagem aceita", () => {
  const anterior = estado(19);

  const novo = aceitar(
    anterior,
    inserir(anterior)
  );

  assert.equal(
    localizar(novo).length,
    20
  );
});

teste("10 - Vigesima primeira imagem rejeitada", () => {
  const anterior = estado(20);

  rejeitar(
    anterior,
    inserir(anterior)
  );
});

teste("11 - Largura minima aceita", () => {
  aceitarAtributo(
    "widthPercent",
    10
  );
});

teste("12 - Largura maxima aceita", () => {
  aceitarAtributo(
    "widthPercent",
    100
  );
});

teste("13 - Largura abaixo do limite rejeitada", () => {
  rejeitarAtributo(
    "widthPercent",
    9
  );
});

teste("14 - Largura acima do limite rejeitada", () => {
  rejeitarAtributo(
    "widthPercent",
    101
  );
});

teste("15 - Largura fracionaria rejeitada", () => {
  rejeitarAtributo(
    "widthPercent",
    50.5
  );
});

teste("16 - Largura textual rejeitada", () => {
  rejeitarAtributo(
    "widthPercent",
    "75%"
  );
});

teste("17 - Alinhamento esquerdo aceito", () => {
  aceitarAtributo(
    "alignment",
    "left"
  );
});

teste("18 - Alinhamento central aceito", () => {
  aceitarAtributo(
    "alignment",
    "center"
  );
});

teste("19 - Alinhamento direito aceito", () => {
  aceitarAtributo(
    "alignment",
    "right"
  );
});

teste("20 - Alinhamento invalido rejeitado", () => {
  rejeitarAtributo(
    "alignment",
    "justify"
  );
});

teste("21 - Legenda valida aceita", () => {
  aceitarAtributo(
    "caption",
    "Nova legenda Arcana"
  );
});

teste("22 - Legenda no limite aceita", () => {
  aceitarAtributo(
    "caption",
    "a".repeat(500)
  );
});

teste("23 - Legenda excessiva rejeitada", () => {
  rejeitarAtributo(
    "caption",
    "a".repeat(501)
  );
});

teste("24 - Legenda vazia aceita", () => {
  aceitarAtributo(
    "caption",
    ""
  );
});

teste("25 - Texto alternativo valido aceito", () => {
  aceitarAtributo(
    "alt",
    "Grimorio aberto sobre a mesa"
  );
});

teste("26 - Texto alternativo no limite aceito", () => {
  aceitarAtributo(
    "alt",
    "a".repeat(250)
  );
});

teste("27 - Texto alternativo excessivo rejeitado", () => {
  rejeitarAtributo(
    "alt",
    "a".repeat(251)
  );
});

teste("28 - Caractere NUL rejeitado", () => {
  rejeitarAtributo(
    "caption",
    "Arcana\u0000"
  );
});

teste("29 - Unicode incompleto rejeitado", () => {
  rejeitarAtributo(
    "alt",
    "\uD800"
  );
});

teste("30 - Dimensao original maxima aceita", () => {
  aceitarAtributo(
    "originalWidth",
    4096
  );
});

teste("31 - Dimensao original excessiva rejeitada", () => {
  rejeitarAtributo(
    "originalHeight",
    4097
  );
});

teste("32 - Dimensao original zero rejeitada", () => {
  rejeitarAtributo(
    "originalWidth",
    0
  );
});

teste("33 - Remocao de imagem aceita", () => {
  const anterior = estado();

  const { no, pos } =
    localizar(anterior)[0];

  const novo = aceitar(
    anterior,
    anterior.tr.delete(
      pos,
      pos + no.nodeSize
    )
  );

  assert.equal(
    localizar(novo).length,
    0
  );

  assert.equal(
    novo.doc.textContent,
    anterior.doc.textContent
  );
});

teste("34 - Movimentacao de imagem aceita", () => {
  const anterior = estado();

  const { no, pos } =
    localizar(anterior)[0];

  const tr = anterior.tr.delete(
    pos,
    pos + no.nodeSize
  );

  tr.insert(
    tr.doc.content.size,
    no
  );

  const novo = aceitar(
    anterior,
    tr
  );

  assert.equal(
    localizar(novo).length,
    1
  );

  assert.equal(
    novo.doc.lastChild.type.name,
    "image"
  );

  assert.ok(
    novo.doc.lastChild.eq(no)
  );
});

teste("35 - Movimentacao do cursor aceita", () => {
  const anterior = estado();

  const tr = anterior.tr.setSelection(
    TextSelection.create(
      anterior.doc,
      2
    )
  );

  const novo = aceitar(
    anterior,
    tr
  );

  assert.equal(
    novo.selection.from,
    2
  );

  assert.ok(
    novo.doc.eq(anterior.doc)
  );
});

teste("36 - Selecao da imagem aceita", () => {
  const anterior = estado();

  const { pos } =
    localizar(anterior)[0];

  const novo = aceitar(
    anterior,
    anterior.tr.setSelection(
      NodeSelection.create(
        anterior.doc,
        pos
      )
    )
  );

  assert.ok(
    novo.selection instanceof
      NodeSelection
  );

  assert.ok(
    novo.doc.eq(anterior.doc)
  );
});

teste("37 - Edicao textual preserva imagem", () => {
  const anterior = estado();

  const novo = aceitar(
    anterior,
    anterior.tr.insertText(
      "Arcana ",
      1
    )
  );

  assert.equal(
    novo.doc.firstChild.textContent,
    "Arcana Antes"
  );

  assert.ok(
    localizar(novo)[0].no.eq(
      localizar(anterior)[0].no
    )
  );
});

teste("38 - Transacao mista invalida rejeitada integralmente", () => {
  const anterior = estado();

  const tr = alterar(
    anterior,
    { widthPercent: 999 }
  );

  tr.insertText(
    "Texto adicional",
    1
  );

  rejeitar(
    anterior,
    tr
  );

  assert.equal(
    anterior.doc.firstChild.textContent,
    "Antes"
  );
});

teste("39 - Desfazer insercao de imagem", () => {
  const anterior = estado(0);

  let atual = aceitar(
    anterior,
    inserir(anterior)
  );

  const executado = undo(
    atual,
    tr => {
      atual = aceitar(
        atual,
        tr
      );
    }
  );

  assert.equal(executado, true);

  assert.equal(
    localizar(atual).length,
    0
  );

  assert.ok(
    atual.doc.eq(anterior.doc)
  );
});

teste("40 - Refazer insercao de imagem", () => {
  const anterior = estado(0);

  let atual = aceitar(
    anterior,
    inserir(anterior)
  );

  const inserido = atual.doc;

  assert.equal(
    undo(
      atual,
      tr => {
        atual = aceitar(
          atual,
          tr
        );
      }
    ),
    true
  );

  assert.equal(
    redo(
      atual,
      tr => {
        atual = aceitar(
          atual,
          tr
        );
      }
    ),
    true
  );

  assert.equal(
    localizar(atual).length,
    1
  );

  assert.ok(
    atual.doc.eq(inserido)
  );
});

assert.equal(aprovados, 40);

console.log(
  "TESTES_IMAGE_PROTECTION=" +
  aprovados + "/40"
);