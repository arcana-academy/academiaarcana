import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

import {
  LIMITES_IMAGEM,
  verificarAtributosImagem,
} from "../src/lib/editor/image-security.ts";

import {
  codificarDocumentoV2,
  lerDocumento,
} from "../src/lib/editor/document-format.ts";

const componente = fs.readFileSync(
  "src/components/editor/image-properties.tsx",
  "utf8"
);

const nodeView = fs.readFileSync(
  "src/components/editor/image-node-view.tsx",
  "utf8"
);

const css = fs.readFileSync(
  "src/app/globals.css",
  "utf8"
);

function atributos(alteracoes = {}) {
  return {
    imageId: "11111111-1111-4111-8111-111111111111",
    alt: "",
    caption: "",
    widthPercent: 100,
    alignment: "center",
    originalWidth: 1200,
    originalHeight: 800,
    ...alteracoes,
  };
}

function extrair(texto, nome) {
  const ast = ts.createSourceFile(
    "componente.tsx",
    texto,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );

  const resultados = [];

  function visitar(no) {
    if (
      ts.isFunctionDeclaration(no) &&
      no.name?.text === nome
    ) {
      resultados.push(no.getText(ast));
    }

    ts.forEachChild(no, visitar);
  }

  visitar(ast);

  assert.equal(
    resultados.length,
    1,
    "Funcao ausente ou duplicada: " + nome
  );

  return ts.transpileModule(
    resultados[0],
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.None,
      },
    }
  ).outputText;
}

const alterarJS = extrair(
  componente,
  "alterar"
);

const removerJS = extrair(
  componente,
  "remover"
);

const estiloJS = extrair(
  nodeView,
  "obterEstilo"
);

function ambiente(opcoes = {}) {
  const atualizacoes = [];

  let removidas = 0;
  let confirmacoes = 0;

  const contexto = {
    atributos: atributos(),

    editor: {
      isDestroyed: false,
      isEditable: true,
    },

    verificarAtributosImagem,

    updateAttributes(valor) {
      atualizacoes.push(
        JSON.parse(JSON.stringify(valor))
      );
    },

    deleteNode() {
      removidas++;
    },

    window: {
      confirm() {
        confirmacoes++;

        return opcoes.confirmado ?? true;
      },
    },
  };

  Object.assign(
    contexto.editor,
    opcoes.editor ?? {}
  );

  vm.createContext(contexto);

  vm.runInContext(
    alterarJS + "\n" + removerJS,
    contexto,
    { timeout: 1000 }
  );

  return {
    contexto,
    atualizacoes,

    alterar(valor) {
      contexto.alterar(valor);
    },

    remover() {
      contexto.remover();
    },

    get removidas() {
      return removidas;
    },

    get confirmacoes() {
      return confirmacoes;
    },
  };
}

function estilo(valor) {
  const contexto = {};

  vm.createContext(contexto);

  vm.runInContext(
    estiloJS,
    contexto,
    { timeout: 1000 }
  );

  return contexto.obterEstilo(valor);
}

function documento(valor) {
  return {
    type: "doc",
    content: [
      {
        type: "image",
        attrs: valor,
      },
      {
        type: "paragraph",
      },
    ],
  };
}

function roundtrip(valor) {
  const serializado =
    codificarDocumentoV2(documento(valor));

  const resultado =
    lerDocumento(serializado);

  assert.equal(resultado.valido, true);
  assert.equal(resultado.formato, "v2");

  return resultado.documento.content[0].attrs;
}

let total = 0;

function teste(nome, executar) {
  executar();

  total++;

  console.log("PASS - " + nome);
}

teste("01 - largura minima permitida", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({ widthPercent: 10 })
    )
  );
});

teste("02 - largura maxima permitida", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({ widthPercent: 100 })
    )
  );
});

teste("03 - largura intermediaria permitida", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({ widthPercent: 75 })
    )
  );
});

teste("04 - rejeita largura inferior ao minimo", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({ widthPercent: 9 })
    )
  );
});

teste("05 - rejeita largura superior ao maximo", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({ widthPercent: 101 })
    )
  );
});

teste("06 - rejeita largura fracionaria", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({ widthPercent: 50.5 })
    )
  );
});

teste("07 - rejeita largura textual", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({ widthPercent: "75" })
    )
  );
});

teste("08 - alinhamento esquerdo permitido", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({ alignment: "left" })
    )
  );
});

teste("09 - alinhamento central permitido", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({ alignment: "center" })
    )
  );
});

teste("10 - alinhamento direito permitido", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({ alignment: "right" })
    )
  );
});

teste("11 - rejeita alinhamento desconhecido", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({ alignment: "justify" })
    )
  );
});

teste("12 - aceita limite do texto alternativo", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({
        alt: "a".repeat(
          LIMITES_IMAGEM.textoAlternativo
        ),
      })
    )
  );
});

teste("13 - rejeita texto alternativo excessivo", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({
        alt: "a".repeat(
          LIMITES_IMAGEM.textoAlternativo + 1
        ),
      })
    )
  );
});

teste("14 - aceita limite da legenda", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({
        caption: "a".repeat(
          LIMITES_IMAGEM.legenda
        ),
      })
    )
  );
});

teste("15 - rejeita legenda excessiva", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({
        caption: "a".repeat(
          LIMITES_IMAGEM.legenda + 1
        ),
      })
    )
  );
});

teste("16 - rejeita caractere NUL", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({ caption: "a\u0000b" })
    )
  );
});

teste("17 - rejeita surrogate isolado", () => {
  assert.throws(() =>
    verificarAtributosImagem(
      atributos({ alt: "\uD800" })
    )
  );
});

teste("18 - aceita caracteres Unicode validos", () => {
  assert.doesNotThrow(() =>
    verificarAtributosImagem(
      atributos({
        alt: "Grim\u00f3rio \u2728",
        caption: "Anota\u00e7\u00f5es",
      })
    )
  );
});

teste("19 - controle encaminha largura valida", () => {
  const a = ambiente();

  a.alterar({ widthPercent: 65 });

  assert.deepEqual(
    a.atualizacoes,
    [{ widthPercent: 65 }]
  );
});

teste("20 - controle rejeita largura invalida", () => {
  const a = ambiente();

  a.alterar({ widthPercent: 0 });

  assert.equal(a.atualizacoes.length, 0);
});

teste("21 - controle encaminha alinhamento", () => {
  const a = ambiente();

  a.alterar({ alignment: "right" });

  assert.deepEqual(
    a.atualizacoes,
    [{ alignment: "right" }]
  );
});

teste("22 - controle rejeita alinhamento invalido", () => {
  const a = ambiente();

  a.alterar({ alignment: "invalid" });

  assert.equal(a.atualizacoes.length, 0);
});

teste("23 - controle encaminha texto alternativo", () => {
  const a = ambiente();

  a.alterar({ alt: "Ilustracao" });

  assert.deepEqual(
    a.atualizacoes,
    [{ alt: "Ilustracao" }]
  );
});

teste("24 - controle encaminha legenda", () => {
  const a = ambiente();

  a.alterar({ caption: "Estudo" });

  assert.deepEqual(
    a.atualizacoes,
    [{ caption: "Estudo" }]
  );
});

teste("25 - controle bloqueia editor somente leitura", () => {
  const a = ambiente({
    editor: { isEditable: false },
  });

  a.alterar({ widthPercent: 50 });

  assert.equal(a.atualizacoes.length, 0);
});

teste("26 - controle bloqueia editor destruido", () => {
  const a = ambiente({
    editor: { isDestroyed: true },
  });

  a.alterar({ widthPercent: 50 });

  assert.equal(a.atualizacoes.length, 0);
});

teste("27 - restauracao altera somente tamanho e alinhamento", () => {
  const a = ambiente();

  a.alterar({
    widthPercent: 100,
    alignment: "center",
  });

  assert.deepEqual(
    a.atualizacoes,
    [{
      widthPercent: 100,
      alignment: "center",
    }]
  );
});

teste("28 - rejeita atributo externo desconhecido", () => {
  const a = ambiente();

  a.alterar({
    src: "https://example.invalid/image.png",
  });

  assert.equal(a.atualizacoes.length, 0);
});

teste("29 - remocao confirmada encaminha deleteNode", () => {
  const a = ambiente();

  a.remover();

  assert.equal(a.confirmacoes, 1);
  assert.equal(a.removidas, 1);
});

teste("30 - remocao cancelada preserva imagem", () => {
  const a = ambiente({
    confirmado: false,
  });

  a.remover();

  assert.equal(a.confirmacoes, 1);
  assert.equal(a.removidas, 0);
});

teste("31 - remocao bloqueada em modo leitura", () => {
  const a = ambiente({
    editor: { isEditable: false },
  });

  a.remover();

  assert.equal(a.confirmacoes, 0);
  assert.equal(a.removidas, 0);
});

teste("32 - remocao bloqueada em editor destruido", () => {
  const a = ambiente({
    editor: { isDestroyed: true },
  });

  a.remover();

  assert.equal(a.removidas, 0);
});

teste("33 - estilo respeita largura percentual", () => {
  const resultado = estilo(
    atributos({ widthPercent: 65 })
  );

  assert.equal(resultado.width, "65%");
  assert.equal(resultado.maxWidth, "100%");
});

teste("34 - estilo alinha imagem a esquerda", () => {
  const resultado = estilo(
    atributos({ alignment: "left" })
  );

  assert.equal(resultado.marginLeft, 0);
  assert.equal(resultado.marginRight, "auto");
});

teste("35 - estilo centraliza imagem", () => {
  const resultado = estilo(
    atributos({ alignment: "center" })
  );

  assert.equal(resultado.marginLeft, "auto");
  assert.equal(resultado.marginRight, "auto");
});

teste("36 - estilo alinha imagem a direita", () => {
  const resultado = estilo(
    atributos({ alignment: "right" })
  );

  assert.equal(resultado.marginLeft, "auto");
  assert.equal(resultado.marginRight, 0);
});

teste("37 - V2 preserva propriedades editadas", () => {
  const valor = atributos({
    widthPercent: 65,
    alignment: "right",
    alt: "Grimorio",
    caption: "Anotacoes",
  });

  assert.deepEqual(
    { ...roundtrip(valor) },
    valor
  );
});

teste("38 - V2 preserva dimensoes originais", () => {
  const valor = atributos({
    widthPercent: 10,
    originalWidth: 4096,
    originalHeight: 2048,
  });

  const resultado = roundtrip(valor);

  assert.equal(resultado.originalWidth, 4096);
  assert.equal(resultado.originalHeight, 2048);
  assert.equal(resultado.widthPercent, 10);
});

teste("39 - estrutura integra painel selecionado", () => {
  assert.match(
    nodeView,
    /\{selected\s*&&\s*\(\s*<EditorImageProperties/
  );

  assert.match(
    nodeView,
    /updateAttributes=\{updateAttributes\}/
  );

  assert.match(
    nodeView,
    /deleteNode=\{deleteNode\}/
  );

  assert.doesNotMatch(
    componente,
    /liberarImagemNaoInserida|revokeObjectURL/
  );
});

teste("40 - estrutura CSS de acessibilidade e proporcao", () => {
  assert.match(
    css,
    /AA-ET17\.12D\.6B/
  );

  assert.match(
    css,
    /\.arcana-image-properties button:focus-visible/
  );

  assert.match(
    css,
    /prefers-reduced-motion:\s*reduce/
  );

  assert.match(
    css,
    /\.arcana-image-preview\s*\{[^}]*height:\s*auto/
  );

  assert.match(
    css,
    /@media\s*\(max-width:\s*600px\)/
  );
});

assert.equal(total, 40);

console.log("IMAGE_PROPERTY_VALIDATION_TESTS=18/18");
console.log("IMAGE_CONTROL_FUNCTION_TESTS=14/14");
console.log("IMAGE_STYLE_FUNCTION_TESTS=4/4");
console.log("IMAGE_PROPERTY_V2_TESTS=2/2");
console.log("IMAGE_INTEGRATION_STRUCTURE_TESTS=2/2");
console.log("IMAGE_PROPERTIES_TESTS=40/40");