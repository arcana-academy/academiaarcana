import assert from "node:assert/strict";

import { getSchema } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";

import {
  criarExtensoesArcana,
} from "../src/components/editor/editor-extensions.ts";

import {
  ArcanaTableProtection,
} from "../src/components/editor/table-protection-extension.ts";

import {
  verificarTabelasDocumento,
} from "../src/lib/editor/table-security.ts";

const esquema = getSchema(criarExtensoesArcana());

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function celula(atributos = {}, tipo = "tableCell") {
  return {
    type: tipo,
    attrs: {
      colspan: 1,
      rowspan: 1,
      colwidth: null,
      align: null,
      ...atributos,
    },
    content: [
      {
        type: "paragraph",
        attrs: { textAlign: null },
      },
    ],
  };
}

function linha(celulas) {
  return {
    type: "tableRow",
    content: celulas,
  };
}

function documento(linhas) {
  return {
    type: "doc",
    content: [
      {
        type: "table",
        content: linhas,
      },
    ],
  };
}

function tabela(linhas, colunas) {
  return documento(
    Array.from(
      { length: linhas },
      () => linha(
        Array.from(
          { length: colunas },
          () => celula()
        )
      )
    )
  );
}

function aceitar(doc) {
  assert.doesNotThrow(
    () => verificarTabelasDocumento(doc)
  );
}

function rejeitar(doc) {
  assert.throws(
    () => verificarTabelasDocumento(doc)
  );
}

teste("Tabela inicial 3x3", () => {
  aceitar(tabela(3, 3));
});

teste("Tabela minima 1x1", () => {
  aceitar(tabela(1, 1));
});

teste("Limite de 100 linhas", () => {
  aceitar(tabela(100, 1));
});

teste("Limite de 30 colunas", () => {
  aceitar(tabela(1, 30));
});

teste("101 linhas rejeitadas", () => {
  rejeitar(tabela(101, 1));
});

teste("31 colunas rejeitadas", () => {
  rejeitar(tabela(1, 31));
});

teste("Tabela vazia rejeitada", () => {
  rejeitar(documento([]));
});

teste("Celulas ausentes rejeitadas", () => {
  rejeitar(documento([
    linha([celula(), celula()]),
    linha([celula()]),
  ]));
});

teste("Mesclagem horizontal valida", () => {
  aceitar(documento([
    linha([celula({ colspan: 2 })]),
    linha([celula(), celula()]),
  ]));
});

teste("Mesclagem vertical valida", () => {
  aceitar(documento([
    linha([celula({ rowspan: 2 }), celula()]),
    linha([celula()]),
  ]));
});

teste("Mesclagem fora da tabela rejeitada", () => {
  rejeitar(documento([
    linha([celula({ rowspan: 2 })]),
  ]));
});

teste("Sobreposicao de celulas rejeitada", () => {
  rejeitar(documento([
    linha([celula(), celula({ rowspan: 2 })]),
    linha([celula({ colspan: 2 })]),
  ]));
});

for (const valor of [0, -1, 1.5, 31, "2", true]) {
  teste("Colspan invalido: " + JSON.stringify(valor), () => {
    rejeitar(documento([
      linha([celula({ colspan: valor })]),
    ]));
  });
}

for (const valor of [0, -1, 1.5, 101, "2", true]) {
  teste("Rowspan invalido: " + JSON.stringify(valor), () => {
    rejeitar(documento([
      linha([celula({ rowspan: valor })]),
    ]));
  });
}

for (const valor of [80, 120, 500, 2000]) {
  teste("Largura permitida: " + valor, () => {
    aceitar(documento([
      linha([celula({ colwidth: [valor] })]),
    ]));
  });
}

for (const valor of [79, 2001, -1, 100.5, "120", true]) {
  teste("Largura invalida: " + JSON.stringify(valor), () => {
    rejeitar(documento([
      linha([celula({ colwidth: [valor] })]),
    ]));
  });
}

teste("Quantidade de larguras incorreta", () => {
  rejeitar(documento([
    linha([celula({ colwidth: [100, 120] })]),
  ]));
});

teste("Larguras conflitantes rejeitadas", () => {
  rejeitar(documento([
    linha([celula({ colwidth: [100] })]),
    linha([celula({ colwidth: [200] })]),
  ]));
});

teste("Larguras consistentes permitidas", () => {
  aceitar(documento([
    linha([celula({ colwidth: [120] })]),
    linha([celula({ colwidth: [120] })]),
  ]));
});

teste("Largura zero como valor nao definido", () => {
  aceitar(documento([
    linha([celula({ colwidth: [0] })]),
    linha([celula({ colwidth: [120] })]),
  ]));
});

teste("Cabecalho permitido", () => {
  aceitar(documento([
    linha([celula({}, "tableHeader")]),
    linha([celula()]),
  ]));
});

teste("Alinhamento de celula invalido", () => {
  rejeitar(documento([
    linha([celula({ align: "center; display:none" })]),
  ]));
});

teste("Tabela aninhada rejeitada", () => {
  const externa = tabela(1, 1);

  externa.content[0].content[0].content[0].content.push(
    tabela(1, 1).content[0]
  );

  rejeitar(externa);
});

const plugins =
  ArcanaTableProtection.config.addProseMirrorPlugins.call(
    ArcanaTableProtection
  );

function estadoInicial() {
  return EditorState.create({
    schema: esquema,
    doc: esquema.nodeFromJSON({
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: null },
        },
      ],
    }),
    plugins,
  });
}

function inserir(doc) {
  const estado = estadoInicial();
  const novo = esquema.nodeFromJSON(doc);

  const transacao = estado.tr.replaceWith(
    0,
    estado.doc.content.size,
    novo.content
  );

  return {
    estado,
    resultado: estado.applyTransaction(transacao),
  };
}

teste("Transacao aceita tabela valida", () => {
  const { resultado } = inserir(tabela(3, 3));

  assert.equal(resultado.transactions.length, 1);
  assert.equal(resultado.state.doc.firstChild.type.name, "table");
});

teste("Transacao bloqueia excesso de linhas", () => {
  const { estado, resultado } = inserir(tabela(101, 1));

  assert.equal(resultado.transactions.length, 0);
  assert.ok(resultado.state.doc.eq(estado.doc));
});

teste("Transacao bloqueia excesso de colunas", () => {
  const { estado, resultado } = inserir(tabela(1, 31));

  assert.equal(resultado.transactions.length, 0);
  assert.ok(resultado.state.doc.eq(estado.doc));
});

teste("Transacao bloqueia mesclagem invalida", () => {
  const { estado, resultado } = inserir(documento([
    linha([celula({ rowspan: 2 })]),
  ]));

  assert.equal(resultado.transactions.length, 0);
  assert.ok(resultado.state.doc.eq(estado.doc));
});

teste("Transacao sem alteracao de documento permitida", () => {
  const estado = estadoInicial();

  const resultado = estado.applyTransaction(
    estado.tr.setMeta("arcana-test", true)
  );

  assert.equal(resultado.transactions.length, 1);
});

teste("Edicao textual comum continua permitida", () => {
  const estado = estadoInicial();

  const resultado = estado.applyTransaction(
    estado.tr.insertText("Academia Arcana", 1)
  );

  assert.equal(resultado.transactions.length, 1);
  assert.equal(resultado.state.doc.textContent, "Academia Arcana");
});

assert.equal(aprovados, 47);

console.log(
  "TESTES_TABLE_PROTECTION=" + aprovados + "/47"
);