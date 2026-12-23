import assert from "node:assert/strict";

import {
  PREFIXO_V2,
  normalizarDocumento,
  codificarDocumentoV2,
  lerDocumento,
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

let aprovados = 0;

const paginaId =
  "11111111-1111-4111-8111-111111111111";

const outraPagina =
  "22222222-2222-4222-8222-222222222222";

const versao = "2026-12-23T12:00:00.000Z";

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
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
          content: [{
            type: "text",
            text: texto,
            ...(marcas.length
              ? { marks: marcas }
              : {}),
          }],
        }
      : {}),
  };
}

function celula(
  texto,
  atributos = {},
  cabecalho = false
) {
  return {
    type: cabecalho
      ? "tableHeader"
      : "tableCell",
    attrs: {
      colspan: 1,
      rowspan: 1,
      colwidth: null,
      align: null,
      ...atributos,
    },
    content: [
      paragrafo(texto),
    ],
  };
}

function linha(...celulas) {
  return {
    type: "tableRow",
    content: celulas,
  };
}

function tabela() {
  return {
    type: "table",
    content: [
      linha(
        celula("Materia", {}, true),
        celula("Conteudo", {}, true)
      ),
      linha(
        celula("Historia"),
        celula("Academia Arcana")
      ),
    ],
  };
}

function documento(...tabelas) {
  return {
    type: "doc",
    content: [
      paragrafo("Inicio do caderno"),
      ...tabelas,
      paragrafo("Fim do caderno"),
    ],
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
  const normalizado =
    normalizarDocumento(doc);

  const conteudo =
    codificarDocumentoV2(doc);

  assert.ok(
    conteudo.startsWith(PREFIXO_V2)
  );

  const leitura = lerDocumento(conteudo);

  assert.equal(leitura.valido, true);

  assert.deepEqual(
    leitura.documento,
    normalizado
  );

  assert.equal(
    validarConteudoSalvamento(conteudo).valido,
    true
  );

  return conteudo;
}

function rejeitar(doc) {
  assert.equal(
    lerDocumento(envelope(doc)).valido,
    false
  );

  assert.equal(
    validarConteudoSalvamento(
      envelope(doc)
    ).valido,
    false
  );

  assert.throws(
    () => codificarDocumentoV2(doc)
  );
}

function backup(conteudo) {
  return criarBackupDocumento({
    titulo: "Caderno Arcano",
    conteudo,
    versao,
    paginaId,
  });
}

teste("Tabela simples preservada no V2", () => {
  verificar(documento(tabela()));
});

teste("Multiplas tabelas preservadas", () => {
  verificar(
    documento(tabela(), tabela())
  );
});

teste("Tabela com celulas vazias", () => {
  const t = tabela();

  t.content[1].content[1] = celula("");

  verificar(documento(t));
});

teste("Cabecalhos de linha e coluna", () => {
  const t = tabela();

  t.content[1].content[0].type =
    "tableHeader";

  verificar(documento(t));
});

teste("Mesclagem horizontal preservada", () => {
  const t = {
    type: "table",
    content: [
      linha(
        celula(
          "Cabecalho mesclado",
          { colspan: 2 },
          true
        )
      ),
      linha(
        celula("A"),
        celula("B")
      ),
    ],
  };

  verificar(documento(t));
});

teste("Mesclagem vertical preservada", () => {
  const t = {
    type: "table",
    content: [
      linha(
        celula("A", { rowspan: 2 }),
        celula("B")
      ),
      linha(
        celula("C")
      ),
    ],
  };

  verificar(documento(t));
});

teste("Mesclagem horizontal e vertical", () => {
  const t = {
    type: "table",
    content: [
      linha(
        celula("A", {
          colspan: 2,
          rowspan: 2,
        }),
        celula("B")
      ),
      linha(
        celula("C")
      ),
    ],
  };

  verificar(documento(t));
});

teste("Larguras de colunas preservadas", () => {
  const t = tabela();

  for (const row of t.content) {
    row.content[0].attrs.colwidth = [180];
    row.content[1].attrs.colwidth = [320];
  }

  verificar(documento(t));
});

teste("Larguras de celula mesclada", () => {
  const t = {
    type: "table",
    content: [
      linha(
        celula("A", {
          colspan: 2,
          colwidth: [180, 320],
        })
      ),
      linha(
        celula("B", { colwidth: [180] }),
        celula("C", { colwidth: [320] })
      ),
    ],
  };

  verificar(documento(t));
});

teste("Alinhamento dentro da celula", () => {
  const t = tabela();

  t.content[1].content[0].content = [
    paragrafo("Centralizado", "center"),
    paragrafo("Direita", "right"),
    paragrafo("Justificado", "justify"),
  ];

  verificar(documento(t));
});

teste("Tipografia dentro da celula", () => {
  const t = tabela();

  t.content[1].content[0].content = [
    paragrafo("Texto formatado", null, [
      {
        type: "textStyle",
        attrs: {
          color: "#49304f",
          fontFamily: "Georgia",
          fontSize: "24px",
        },
      },
    ]),
  ];

  verificar(documento(t));
});

teste("Destaque colorido dentro da celula", () => {
  const t = tabela();

  t.content[1].content[0].content = [
    paragrafo("Destaque", null, [
      {
        type: "highlight",
        attrs: {
          color: "#f5dfa0",
        },
      },
    ]),
  ];

  verificar(documento(t));
});

teste("Negrito e italico dentro da celula", () => {
  const t = tabela();

  t.content[1].content[0].content = [
    paragrafo("Arcana", null, [
      { type: "bold" },
      { type: "italic" },
    ]),
  ];

  verificar(documento(t));
});

teste("Unicode dentro da tabela", () => {
  const t = tabela();

  t.content[1].content[0].content = [
    paragrafo("Magia, revisão, ação, ✨ 📚"),
  ];

  verificar(documento(t));
});

teste("Multiplos paragrafos na celula", () => {
  const t = tabela();

  t.content[1].content[0].content = [
    paragrafo("Primeiro"),
    paragrafo("Segundo"),
    paragrafo("Terceiro"),
  ];

  verificar(documento(t));
});

teste("Tabela pode ser reaberta visualmente", () => {
  const conteudo =
    verificar(documento(tabela()));

  assert.equal(
    podeEditarVisualmente(conteudo),
    true
  );
});

teste("Modo textual bloqueado para tabela V2", () => {
  const conteudo =
    verificar(documento(tabela()));

  assert.equal(
    podeEditarTextualmente(conteudo),
    false
  );
});

teste("Tabela nao pode ser descartada pelo legado", () => {
  assert.throws(() =>
    serializarDocumento(
      normalizarDocumento(
        documento(tabela())
      )
    )
  );
});

teste("Documento com tabela sem alteracao", () => {
  const doc =
    normalizarDocumento(
      documento(tabela())
    );

  const original =
    codificarDocumentoV2(doc);

  const resultado =
    prepararConteudoVisual(
      doc,
      original
    );

  assert.equal(resultado.valido, true);

  assert.equal(
    resultado.conteudo,
    original
  );
});

teste("Inserir tabela em documento legado gera V2", () => {
  const doc =
    normalizarDocumento(
      documento(tabela())
    );

  const resultado =
    prepararConteudoVisual(
      doc,
      "Inicio do caderno"
    );

  assert.equal(resultado.valido, true);

  assert.ok(
    resultado.conteudo.startsWith(PREFIXO_V2)
  );

  assert.equal(
    lerDocumento(resultado.conteudo).valido,
    true
  );
});

teste("Backup preserva tabela integralmente", () => {
  const conteudo =
    verificar(documento(tabela()));

  const exportado =
    JSON.parse(backup(conteudo));

  assert.equal(
    exportado.pagina.conteudo,
    conteudo
  );

  assert.equal(
    exportado.pagina.id,
    paginaId
  );

  assert.equal(
    exportado.pagina.versaoOriginal,
    versao
  );
});

teste("Backup com tabela pode ser recuperado", () => {
  const conteudo =
    verificar(documento(tabela()));

  const resultado =
    lerBackupDocumento(
      backup(conteudo),
      paginaId
    );

  assert.equal(resultado.valido, true);
});

teste("Backup de outra pagina bloqueado", () => {
  const conteudo =
    verificar(documento(tabela()));

  const resultado =
    lerBackupDocumento(
      backup(conteudo),
      outraPagina
    );

  assert.equal(resultado.valido, false);
});

teste("Backup com tabela corrompida bloqueado", () => {
  const t = tabela();

  t.content[1].content.pop();

  const resultado =
    lerBackupDocumento(
      backup(envelope(documento(t))),
      paginaId
    );

  assert.equal(resultado.valido, false);
});

teste("Tabela irregular bloqueada no armazenamento", () => {
  const t = tabela();

  t.content[1].content.pop();

  rejeitar(documento(t));
});

teste("Mesclagem invalida bloqueada no armazenamento", () => {
  const t = tabela();

  t.content[0].content[0].attrs.rowspan = 99;

  rejeitar(documento(t));
});

teste("Largura excessiva bloqueada no armazenamento", () => {
  const t = tabela();

  t.content[0].content[0].attrs.colwidth =
    [99999];

  rejeitar(documento(t));
});

teste("Larguras conflitantes bloqueadas", () => {
  const t = tabela();

  t.content[0].content[0].attrs.colwidth =
    [180];

  t.content[1].content[0].attrs.colwidth =
    [320];

  rejeitar(documento(t));
});

teste("Tabela aninhada bloqueada no armazenamento", () => {
  const t = tabela();

  t.content[1].content[0].content.push(
    tabela()
  );

  rejeitar(documento(t));
});

teste("Atributo desconhecido de celula bloqueado", () => {
  const t = tabela();

  t.content[1].content[0].attrs.invalido =
    "nao permitido";

  rejeitar(documento(t));
});

assert.equal(aprovados, 30);

console.log(
  "TESTES_TABLE_STORAGE=" +
  aprovados + "/30"
);