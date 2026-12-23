import assert from "node:assert/strict";

import { getSchema } from "@tiptap/core";

import {
  EditorState,
  TextSelection,
} from "@tiptap/pm/state";

import {
  CellSelection,
  TableMap,
  tableEditing,
  addRowBefore,
  addRowAfter,
  addColumnBefore,
  addColumnAfter,
  deleteRow,
  deleteColumn,
  mergeCells,
  splitCell,
  toggleHeader,
  toggleHeaderCell,
  goToNextCell,
  deleteTable,
} from "@tiptap/pm/tables";

import {
  criarExtensoesArcana,
} from "../src/components/editor/editor-extensions.ts";

import {
  ArcanaTableProtection,
} from "../src/components/editor/table-protection-extension.ts";

import {
  verificarTabelasDocumento,
} from "../src/lib/editor/table-security.ts";

import {
  codificarDocumentoV2,
  lerDocumento,
} from "../src/lib/editor/document-format.ts";

const esquema = getSchema(criarExtensoesArcana());

const protecao =
  ArcanaTableProtection.config.addProseMirrorPlugins.call(
    ArcanaTableProtection
  );

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function paragrafo(texto = "") {
  return {
    type: "paragraph",
    attrs: { textAlign: null },
    ...(texto
      ? { content: [{ type: "text", text: texto }] }
      : {}),
  };
}

function criarEstado(linhas = 3, colunas = 3) {
  const documento = esquema.nodeFromJSON({
    type: "doc",
    content: [
      paragrafo("Antes da tabela"),
      {
        type: "table",
        content: Array.from(
          { length: linhas },
          (_, y) => ({
            type: "tableRow",
            content: Array.from(
              { length: colunas },
              (_, x) => ({
                type: y === 0
                  ? "tableHeader"
                  : "tableCell",
                attrs: {
                  colspan: 1,
                  rowspan: 1,
                  colwidth: null,
                  align: null,
                },
                content: [
                  paragrafo(`L${y + 1}C${x + 1}`),
                ],
              })
            ),
          })
        ),
      },
      paragrafo("Depois da tabela"),
    ],
  });

  return EditorState.create({
    schema: esquema,
    doc: documento,
    plugins: [
      ...protecao,
      tableEditing(),
    ],
  });
}

function localizarTabela(estado) {
  let resultado = null;

  estado.doc.descendants((no, pos) => {
    if (no.type.name === "table") {
      resultado = {
        no,
        pos,
        mapa: TableMap.get(no),
      };

      return false;
    }
  });

  assert.ok(resultado, "Tabela nao localizada");

  return resultado;
}

function dimensoes(estado) {
  const { mapa } = localizarTabela(estado);

  return [mapa.height, mapa.width];
}

function posicaoCelula(estado, linha, coluna) {
  const { pos, mapa } = localizarTabela(estado);

  return pos + 1 +
    mapa.map[linha * mapa.width + coluna];
}

function selecionar(estado, linha, coluna) {
  const pos = posicaoCelula(
    estado,
    linha,
    coluna
  );

  return estado.apply(
    estado.tr.setSelection(
      TextSelection.create(
        estado.doc,
        pos + 2
      )
    )
  );
}

function selecionarIntervalo(
  estado,
  linhaInicial,
  colunaInicial,
  linhaFinal,
  colunaFinal
) {
  const inicio = posicaoCelula(
    estado,
    linhaInicial,
    colunaInicial
  );

  const fim = posicaoCelula(
    estado,
    linhaFinal,
    colunaFinal
  );

  return estado.apply(
    estado.tr.setSelection(
      CellSelection.create(
        estado.doc,
        inicio,
        fim
      )
    )
  );
}

function executarComando(estado, comando) {
  let resultado = estado;

  const aceito = comando(
    estado,
    (transacao) => {
      resultado =
        estado.applyTransaction(transacao).state;
    }
  );

  assert.equal(
    aceito,
    true,
    "Comando indisponivel"
  );

  return resultado;
}

function verificar(estado) {
  estado.doc.check();

  verificarTabelasDocumento(
    estado.doc.toJSON()
  );

  const codificado = codificarDocumentoV2(
    estado.doc.toJSON()
  );

  const leitura = lerDocumento(codificado);

  assert.equal(leitura.valido, true);

  assert.deepEqual(
    leitura.documento,
    estado.doc.toJSON()
  );
}

const casos = [
  {
    nome: "Adicionar linha acima",
    comando: addRowBefore,
    esperado: [4, 3],
  },
  {
    nome: "Adicionar linha abaixo",
    comando: addRowAfter,
    esperado: [4, 3],
  },
  {
    nome: "Adicionar coluna esquerda",
    comando: addColumnBefore,
    esperado: [3, 4],
  },
  {
    nome: "Adicionar coluna direita",
    comando: addColumnAfter,
    esperado: [3, 4],
  },
  {
    nome: "Excluir linha",
    comando: deleteRow,
    esperado: [2, 3],
  },
  {
    nome: "Excluir coluna",
    comando: deleteColumn,
    esperado: [3, 2],
  },
];

for (const caso of casos) {
  teste(caso.nome, () => {
    const estado = selecionar(
      criarEstado(),
      1,
      1
    );

    const resultado = executarComando(
      estado,
      caso.comando
    );

    assert.deepEqual(
      dimensoes(resultado),
      caso.esperado
    );

    verificar(resultado);
  });
}

teste("Mesclar duas celulas horizontalmente", () => {
  const estado = selecionarIntervalo(
    criarEstado(),
    1, 0,
    1, 1
  );

  const resultado = executarComando(
    estado,
    mergeCells
  );

  const pos = posicaoCelula(resultado, 1, 0);
  const celula = resultado.doc.nodeAt(pos);

  assert.equal(celula.attrs.colspan, 2);
  assert.ok(celula.textContent.includes("L2C1"));
  assert.ok(celula.textContent.includes("L2C2"));

  verificar(resultado);
});

teste("Mesclar duas celulas verticalmente", () => {
  const estado = selecionarIntervalo(
    criarEstado(),
    1, 0,
    2, 0
  );

  const resultado = executarComando(
    estado,
    mergeCells
  );

  const pos = posicaoCelula(resultado, 1, 0);
  const celula = resultado.doc.nodeAt(pos);

  assert.equal(celula.attrs.rowspan, 2);
  assert.ok(celula.textContent.includes("L2C1"));
  assert.ok(celula.textContent.includes("L3C1"));

  verificar(resultado);
});

teste("Mesclar quatro celulas", () => {
  const estado = selecionarIntervalo(
    criarEstado(),
    1, 0,
    2, 1
  );

  const resultado = executarComando(
    estado,
    mergeCells
  );

  const pos = posicaoCelula(resultado, 1, 0);
  const celula = resultado.doc.nodeAt(pos);

  assert.equal(celula.attrs.colspan, 2);
  assert.equal(celula.attrs.rowspan, 2);

  for (const texto of [
    "L2C1", "L2C2", "L3C1", "L3C2",
  ]) {
    assert.ok(celula.textContent.includes(texto));
  }

  verificar(resultado);
});

teste("Separar celula mesclada", () => {
  let estado = selecionarIntervalo(
    criarEstado(),
    1, 0,
    1, 1
  );

  estado = executarComando(
    estado,
    mergeCells
  );

  estado = selecionar(estado, 1, 0);

  const resultado = executarComando(
    estado,
    splitCell
  );

  const pos = posicaoCelula(resultado, 1, 0);

  assert.equal(
    resultado.doc.nodeAt(pos).attrs.colspan,
    1
  );

  assert.deepEqual(
    dimensoes(resultado),
    [3, 3]
  );

  verificar(resultado);
});

teste("Alternar linha de cabecalho", () => {
  const estado = selecionar(
    criarEstado(),
    0,
    0
  );

  const resultado = executarComando(
    estado,
    toggleHeader("row")
  );

  for (let x = 0; x < 3; x++) {
    const pos = posicaoCelula(resultado, 0, x);

    assert.equal(
      resultado.doc.nodeAt(pos).type.name,
      "tableCell"
    );
  }

  verificar(resultado);
});

teste("Alternar coluna de cabecalho", () => {
  const estado = selecionar(
    criarEstado(),
    1,
    0
  );

  const resultado = executarComando(
    estado,
    toggleHeader("column")
  );

  for (let y = 0; y < 3; y++) {
    const pos = posicaoCelula(resultado, y, 0);

    assert.equal(
      resultado.doc.nodeAt(pos).type.name,
      "tableHeader"
    );
  }

  verificar(resultado);
});

teste("Alternar celula de cabecalho", () => {
  const estado = selecionar(
    criarEstado(),
    1,
    1
  );

  const resultado = executarComando(
    estado,
    toggleHeaderCell
  );

  const pos = posicaoCelula(resultado, 1, 1);

  assert.equal(
    resultado.doc.nodeAt(pos).type.name,
    "tableHeader"
  );

  verificar(resultado);
});

teste("Navegar para a proxima celula", () => {
  const estado = selecionar(
    criarEstado(),
    1,
    0
  );

  const resultado = executarComando(
    estado,
    goToNextCell(1)
  );

  const pos = posicaoCelula(resultado, 1, 1);
  const celula = resultado.doc.nodeAt(pos);

  assert.ok(resultado.selection.from > pos);

  assert.ok(
    resultado.selection.from <
      pos + celula.nodeSize
  );

  verificar(resultado);
});

teste("Navegar para a celula anterior", () => {
  const estado = selecionar(
    criarEstado(),
    1,
    1
  );

  const resultado = executarComando(
    estado,
    goToNextCell(-1)
  );

  const pos = posicaoCelula(resultado, 1, 0);
  const celula = resultado.doc.nodeAt(pos);

  assert.ok(resultado.selection.from > pos);

  assert.ok(
    resultado.selection.from <
      pos + celula.nodeSize
  );

  verificar(resultado);
});

teste("Excluir tabela preserva texto externo", () => {
  const estado = selecionar(
    criarEstado(),
    1,
    1
  );

  const resultado = executarComando(
    estado,
    deleteTable
  );

  assert.equal(resultado.doc.childCount, 2);

  assert.equal(
    resultado.doc.firstChild.textContent,
    "Antes da tabela"
  );

  assert.equal(
    resultado.doc.lastChild.textContent,
    "Depois da tabela"
  );

  verificar(resultado);
});

teste("Bloquear linha acima do limite", () => {
  const estado = selecionar(
    criarEstado(100, 1),
    50,
    0
  );

  const resultado = executarComando(
    estado,
    addRowAfter
  );

  assert.ok(resultado.doc.eq(estado.doc));

  assert.deepEqual(
    dimensoes(resultado),
    [100, 1]
  );
});

teste("Bloquear coluna acima do limite", () => {
  const estado = selecionar(
    criarEstado(1, 30),
    0,
    15
  );

  const resultado = executarComando(
    estado,
    addColumnAfter
  );

  assert.ok(resultado.doc.eq(estado.doc));

  assert.deepEqual(
    dimensoes(resultado),
    [1, 30]
  );
});

teste("Editar texto dentro da celula", () => {
  const estado = selecionar(
    criarEstado(),
    1,
    1
  );

  const resultado = estado.applyTransaction(
    estado.tr.insertText("Arcana ")
  ).state;

  assert.ok(
    resultado.doc.textContent.includes(
      "Arcana L2C2"
    )
  );

  verificar(resultado);
});

teste("Alterar largura de coluna inteira", () => {
  const estado = criarEstado();

  const transacao = estado.tr;

  for (let y = 0; y < 3; y++) {
    const pos = posicaoCelula(estado, y, 1);
    const celula = estado.doc.nodeAt(pos);

    transacao.setNodeMarkup(
      pos,
      undefined,
      {
        ...celula.attrs,
        colwidth: [180],
      }
    );
  }

  const resultado = estado.applyTransaction(
    transacao
  ).state;

  for (let y = 0; y < 3; y++) {
    const pos = posicaoCelula(resultado, y, 1);

    assert.deepEqual(
      resultado.doc.nodeAt(pos).attrs.colwidth,
      [180]
    );
  }

  verificar(resultado);
});

function tipoCelula(estado, linha, coluna) {
  return estado.doc.nodeAt(
    posicaoCelula(estado, linha, coluna)
  ).type.name;
}

function ativarCabecalhos() {
  const estado = selecionar(
    criarEstado(),
    1,
    0
  );

  return executarComando(
    estado,
    toggleHeader("column")
  );
}

teste("Cabecalhos de linha e coluna coexistem", () => {
  const estado = ativarCabecalhos();

  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      assert.equal(
        tipoCelula(estado, y, x),
        y === 0 || x === 0
          ? "tableHeader"
          : "tableCell"
      );
    }
  }

  verificar(estado);
});

teste("Desativar coluna preserva cabecalho de linha", () => {
  let estado = ativarCabecalhos();

  estado = selecionar(estado, 1, 0);

  estado = executarComando(
    estado,
    toggleHeader("column")
  );

  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      assert.equal(
        tipoCelula(estado, y, x),
        y === 0
          ? "tableHeader"
          : "tableCell"
      );
    }
  }

  verificar(estado);
});

teste("Desativar linha preserva cabecalho de coluna", () => {
  let estado = ativarCabecalhos();

  estado = selecionar(estado, 0, 1);

  estado = executarComando(
    estado,
    toggleHeader("row")
  );

  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      assert.equal(
        tipoCelula(estado, y, x),
        x === 0
          ? "tableHeader"
          : "tableCell"
      );
    }
  }

  verificar(estado);
});

teste("Alternancia preserva conteudo integral", () => {
  const original = criarEstado();

  let estado = ativarCabecalhos();

  estado = selecionar(estado, 0, 1);

  estado = executarComando(
    estado,
    toggleHeader("row")
  );

  estado = selecionar(estado, 1, 0);

  estado = executarComando(
    estado,
    toggleHeader("column")
  );

  assert.equal(
    estado.doc.textContent,
    original.doc.textContent
  );

  assert.deepEqual(
    dimensoes(estado),
    [3, 3]
  );

  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 3; x++) {
      assert.equal(
        tipoCelula(estado, y, x),
        "tableCell"
      );

      const pos = posicaoCelula(
        estado,
        y,
        x
      );

      assert.equal(
        estado.doc.nodeAt(pos).textContent,
        `L${y + 1}C${x + 1}`
      );
    }
  }

  verificar(estado);
});

assert.equal(aprovados, 24);

console.log(
  "TESTES_TABLE_OPERATIONS=" +
  aprovados + "/24"
);