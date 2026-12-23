import assert from "node:assert/strict";

import { getSchema } from "@tiptap/core";

import {
  criarExtensoesArcana,
} from "../src/components/editor/editor-extensions.ts";

import {
  PREFIXO_V2,
  normalizarDocumento,
  codificarDocumentoV2,
  lerDocumento,
  documentosEquivalentes,
} from "../src/lib/editor/document-format.ts";

import {
  prepararConteudoVisual,
  podeEditarVisualmente,
  podeEditarTextualmente,
} from "../src/lib/editor/editor-document.ts";

import {
  validarConteudoSalvamento,
} from "../src/lib/editor/save-validation.ts";

import {
  serializarDocumento,
} from "../src/lib/editor/serialization.ts";

import {
  criarBackupDocumento,
} from "../src/lib/editor/document-backup.ts";

import {
  lerBackupDocumento,
} from "../src/lib/editor/document-recovery.ts";

const esquema = getSchema(
  criarExtensoesArcana()
);

const PAGINA_ID =
  "22222222-2222-4222-8222-222222222222";

const IMAGEM_ID =
  "11111111-1111-4111-8111-111111111111";

const VERSAO =
  "2026-12-23T12:00:00.000Z";

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function atributos(alteracoes = {}) {
  return {
    imageId: IMAGEM_ID,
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

function paragrafo(
  texto = "",
  alinhamento = null,
  marcas = []
) {
  return {
    type: "paragraph",
    attrs: {
      textAlign: alinhamento,
    },
    ...(texto
      ? {
          content: [
            {
              type: "text",
              text: texto,
              ...(marcas.length
                ? { marks: marcas }
                : {}),
            },
          ],
        }
      : {}),
  };
}

function documento(...elementos) {
  return {
    type: "doc",
    content: [
      paragrafo("Antes"),
      ...elementos,
      paragrafo("Depois"),
    ],
  };
}

function envelope(doc) {
  return PREFIXO_V2 +
    JSON.stringify({
      formato: "arcana",
      versao: 2,
      documento: doc,
    });
}

function verificar(doc) {
  const normalizado =
    normalizarDocumento(doc);

  const conteudo =
    codificarDocumentoV2(doc);

  assert.ok(
    conteudo.startsWith(PREFIXO_V2)
  );

  const resultado =
    lerDocumento(conteudo);

  assert.equal(
    resultado.valido,
    true
  );

  assert.equal(
    resultado.formato,
    "v2"
  );

  assert.deepEqual(
    resultado.documento,
    normalizado
  );

  assert.equal(
    validarConteudoSalvamento(
      conteudo
    ).valido,
    true
  );

  return conteudo;
}

function rejeitar(doc) {
  assert.throws(() =>
    normalizarDocumento(doc)
  );

  assert.throws(() =>
    codificarDocumentoV2(doc)
  );

  const conteudo = envelope(doc);

  assert.equal(
    lerDocumento(conteudo).valido,
    false
  );

  assert.equal(
    validarConteudoSalvamento(
      conteudo
    ).valido,
    false
  );
}

function backup(conteudo) {
  return criarBackupDocumento({
    titulo: "Caderno Arcano",
    conteudo,
    versao: VERSAO,
    paginaId: PAGINA_ID,
  });
}

function celula(texto) {
  return {
    type: "tableCell",
    attrs: {
      colspan: 1,
      rowspan: 1,
      colwidth: null,
      align: null,
    },
    content: [
      paragrafo(texto),
    ],
  };
}

function tabela() {
  return {
    type: "table",
    content: [
      {
        type: "tableRow",
        content: [
          celula("Materia"),
          celula("Conteudo"),
        ],
      },
      {
        type: "tableRow",
        content: [
          celula("Historia"),
          celula("Academia Arcana"),
        ],
      },
    ],
  };
}

teste("01 - Schema principal reconhece imagem", () => {
  assert.ok(esquema.nodes.image);

  assert.equal(
    esquema.nodes.image.isBlock,
    true
  );

  assert.equal(
    esquema.nodes.image.isLeaf,
    true
  );
});

teste("02 - Extensao de protecao integrada", () => {
  assert.ok(
    criarExtensoesArcana().some(
      extensao =>
        extensao.name ===
        "arcanaImageProtection"
    )
  );
});

teste("03 - Documento com imagem valida", () => {
  verificar(
    documento(imagem())
  );
});

teste("04 - Documento com varias imagens", () => {
  verificar(
    documento(
      imagem(),
      imagem({
        imageId:
          "33333333-3333-4333-8333-333333333333",
      })
    )
  );
});

teste("05 - Referencia repetida permitida", () => {
  verificar(
    documento(
      imagem(),
      imagem()
    )
  );
});

teste("06 - Limite de vinte imagens", () => {
  verificar(
    documento(
      ...Array.from(
        { length: 20 },
        () => imagem()
      )
    )
  );
});

teste("07 - Vinte e uma imagens rejeitadas", () => {
  rejeitar(
    documento(
      ...Array.from(
        { length: 21 },
        () => imagem()
      )
    )
  );
});

teste("08 - Alinhamento esquerdo preservado", () => {
  verificar(
    documento(
      imagem({
        alignment: "left",
      })
    )
  );
});

teste("09 - Alinhamento central preservado", () => {
  verificar(
    documento(
      imagem({
        alignment: "center",
      })
    )
  );
});

teste("10 - Alinhamento direito preservado", () => {
  verificar(
    documento(
      imagem({
        alignment: "right",
      })
    )
  );
});

teste("11 - Largura minima preservada", () => {
  verificar(
    documento(
      imagem({
        widthPercent: 10,
      })
    )
  );
});

teste("12 - Largura maxima preservada", () => {
  verificar(
    documento(
      imagem({
        widthPercent: 100,
      })
    )
  );
});

teste("13 - Legenda Unicode preservada", () => {
  verificar(
    documento(
      imagem({
        caption:
          "Ilustra\u00e7\u00e3o \u2728 \uD83D\uDCDA",
      })
    )
  );
});

teste("14 - Texto alternativo Unicode preservado", () => {
  verificar(
    documento(
      imagem({
        alt:
          "Grim\u00f3rio de Hist\u00f3ria",
      })
    )
  );
});

teste("15 - Dimensoes originais preservadas", () => {
  verificar(
    documento(
      imagem({
        originalWidth: 4096,
        originalHeight: 4096,
      })
    )
  );
});

teste("16 - Imagem e texto formatado", () => {
  const doc = documento(
    paragrafo(
      "Texto Arcano",
      "center",
      [
        {
          type: "bold",
        },
        {
          type: "italic",
        },
        {
          type: "textStyle",
          attrs: {
            color: "#49304f",
            fontFamily: "Georgia",
            fontSize: "24px",
          },
        },
        {
          type: "highlight",
          attrs: {
            color: "#f5dfa0",
          },
        },
      ]
    ),
    imagem()
  );

  const texto = doc.content[1].content[0];

  const ordemOriginal = texto.marks.map(
    marca => marca.type
  );

  texto.marks.sort(
    (a, b) =>
      esquema.marks[a.type].rank -
      esquema.marks[b.type].rank
  );

  const ordemCanonica = texto.marks.map(
    marca => marca.type
  );

  console.log(
    "MARK_ORDER_ORIGINAL=" +
    ordemOriginal.join(",")
  );

  console.log(
    "MARK_ORDER_CANONICAL=" +
    ordemCanonica.join(",")
  );

  assert.notDeepEqual(
    ordemOriginal,
    ordemCanonica,
    "A ordem das marcas nao explica a falha."
  );

  const conteudo = verificar(doc);

  const restaurado =
    lerDocumento(conteudo);

  assert.equal(
    restaurado.valido,
    true
  );

  const textoRestaurado =
    restaurado.documento.content[1].content[0];

  assert.equal(
    textoRestaurado.text,
    "Texto Arcano"
  );

  assert.deepEqual(
    JSON.parse(
      JSON.stringify(textoRestaurado.marks)
    ),
    texto.marks
  );

  assert.deepEqual(
    JSON.parse(
      JSON.stringify(
        restaurado.documento.content[2].attrs
      )
    ),
    atributos()
  );
});

teste("17 - Imagem e tabela no mesmo documento", () => {
  verificar(
    documento(
      tabela(),
      imagem()
    )
  );
});

teste("18 - Ordem dos elementos preservada", () => {
  const doc = documento(
    imagem(),
    tabela(),
    imagem()
  );

  const conteudo = verificar(doc);

  const restaurado =
    lerDocumento(conteudo).documento;

  assert.deepEqual(
    restaurado.content.map(
      no => no.type
    ),
    [
      "paragraph",
      "image",
      "table",
      "image",
      "paragraph",
    ]
  );
});

teste("19 - Atributo src rejeitado antes da normalizacao", () => {
  rejeitar(
    documento(
      imagem({
        src:
          "https://example.com/imagem.png",
      })
    )
  );
});

teste("20 - Atributo onerror rejeitado", () => {
  rejeitar(
    documento(
      imagem({
        onerror: "alert(1)",
      })
    )
  );
});

teste("21 - Atributo desconhecido rejeitado", () => {
  rejeitar(
    documento(
      imagem({
        atributoDesconhecido: true,
      })
    )
  );
});

teste("22 - Atributo obrigatorio ausente rejeitado", () => {
  const no = imagem();

  delete no.attrs.imageId;

  rejeitar(documento(no));
});

teste("23 - URL externa como identificador rejeitada", () => {
  rejeitar(
    documento(
      imagem({
        imageId:
          "https://example.com/imagem.png",
      })
    )
  );
});

teste("24 - Base64 como identificador rejeitado", () => {
  rejeitar(
    documento(
      imagem({
        imageId:
          "data:image/png;base64,AAAA",
      })
    )
  );
});

teste("25 - Blob URL como identificador rejeitada", () => {
  rejeitar(
    documento(
      imagem({
        imageId:
          "blob:https://example.com/123",
      })
    )
  );
});

teste("26 - Largura invalida rejeitada", () => {
  rejeitar(
    documento(
      imagem({
        widthPercent: 101,
      })
    )
  );
});

teste("27 - Alinhamento invalido rejeitado", () => {
  rejeitar(
    documento(
      imagem({
        alignment: "justify",
      })
    )
  );
});

teste("28 - Legenda excessiva rejeitada", () => {
  rejeitar(
    documento(
      imagem({
        caption: "a".repeat(501),
      })
    )
  );
});

teste("29 - Texto alternativo excessivo rejeitado", () => {
  rejeitar(
    documento(
      imagem({
        alt: "a".repeat(251),
      })
    )
  );
});

teste("30 - Dimensao original invalida rejeitada", () => {
  rejeitar(
    documento(
      imagem({
        originalHeight: 4097,
      })
    )
  );
});

teste("31 - Conteudo interno de imagem rejeitado", () => {
  const no = imagem();

  no.content = [
    paragrafo("Conteudo proibido"),
  ];

  rejeitar(documento(no));
});

teste("32 - Marca em imagem rejeitada", () => {
  const no = imagem();

  no.marks = [
    { type: "bold" },
  ];

  rejeitar(documento(no));
});

teste("33 - Texto interno de imagem rejeitado", () => {
  const no = imagem();

  no.text = "Conteudo proibido";

  rejeitar(documento(no));
});

teste("34 - Documento com imagem permite modo visual", () => {
  const conteudo =
    verificar(documento(imagem()));

  assert.equal(
    podeEditarVisualmente(conteudo),
    true
  );

  assert.equal(
    podeEditarTextualmente(conteudo),
    false
  );
});

teste("35 - Serializacao legada de imagem bloqueada", () => {
  assert.throws(() =>
    serializarDocumento(
      documento(imagem())
    )
  );
});

teste("36 - Documento inalterado preserva conteudo original", () => {
  const doc = documento(imagem());

  const original = verificar(doc);

  const resultado =
    prepararConteudoVisual(
      doc,
      original
    );

  assert.equal(
    resultado.valido,
    true
  );

  assert.equal(
    resultado.conteudo,
    original
  );

  assert.equal(
    documentosEquivalentes(
      doc,
      lerDocumento(original).documento
    ),
    true
  );
});

teste("37 - Alteracao de legenda preserva identificador", () => {
  const original =
    verificar(documento(imagem()));

  const alterado = documento(
    imagem({
      caption: "Nova legenda",
    })
  );

  const resultado =
    prepararConteudoVisual(
      alterado,
      original
    );

  assert.equal(
    resultado.valido,
    true
  );

  const restaurado =
    lerDocumento(
      resultado.conteudo
    );

  assert.equal(
    restaurado.valido,
    true
  );

  assert.equal(
    restaurado.documento.content[1]
      .attrs.imageId,
    IMAGEM_ID
  );

  assert.equal(
    restaurado.documento.content[1]
      .attrs.caption,
    "Nova legenda"
  );
});

teste("38 - Insercao em documento legado gera V2", () => {
  const resultado =
    prepararConteudoVisual(
      documento(imagem()),
      "Antes"
    );

  assert.equal(
    resultado.valido,
    true
  );

  assert.ok(
    resultado.conteudo.startsWith(
      PREFIXO_V2
    )
  );
});

teste("39 - Backup preserva referencias estruturadas", () => {
  const conteudo =
    verificar(documento(imagem()));

  const exportado = backup(conteudo);

  const dados =
    JSON.parse(exportado);

  assert.equal(
    dados.pagina.conteudo,
    conteudo
  );

  assert.equal(
    dados.pagina.id,
    PAGINA_ID
  );

  assert.equal(
    dados.pagina.versaoOriginal,
    VERSAO
  );

  assert.equal(
    lerBackupDocumento(
      exportado,
      PAGINA_ID
    ).valido,
    true
  );
});

teste("40 - Backup com referencia invalida rejeitado", () => {
  const conteudo =
    verificar(documento(imagem()));

  const dados =
    JSON.parse(backup(conteudo));

  dados.pagina.conteudo =
    envelope(
      documento(
        imagem({
          src: "data:image/png;base64,AAAA",
        })
      )
    );

  assert.equal(
    lerBackupDocumento(
      JSON.stringify(dados),
      PAGINA_ID
    ).valido,
    false
  );
});

assert.equal(aprovados, 40);

console.log(
  "TESTES_IMAGE_STORAGE=" +
  aprovados + "/40"
);