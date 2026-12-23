import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (erro) {
      if (
        erro.code === "ERR_MODULE_NOT_FOUND" &&
        specifier.startsWith(".") &&
        !/\.[a-z]+$/i.test(specifier)
      ) {
        return nextResolve(specifier + ".ts", context);
      }
      throw erro;
    }
  }
});

const {
  codificarDocumentoV2,
  lerDocumento,
  normalizarDocumento,
  PREFIXO_V2,
} = await import("../src/lib/editor/document-format.ts");

const {
  verificarCaracteres,
} = await import("../src/lib/editor/document-security.ts");

const {
  prepararConteudoVisual,
} = await import("../src/lib/editor/editor-document.ts");

const {
  validarConteudoSalvamento,
} = await import("../src/lib/editor/save-validation.ts");

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function doc(no) {
  return { type: "doc", content: [no] };
}

function paragrafo(texto = "Arcana") {
  return {
    type: "paragraph",
    content: [{ type: "text", text: texto }],
  };
}

function titulo(level) {
  return doc({
    type: "heading",
    attrs: { level },
    content: [{ type: "text", text: "Titulo" }],
  });
}

function lista(start, type = null) {
  return doc({
    type: "orderedList",
    attrs: { start, type },
    content: [{
      type: "listItem",
      content: [paragrafo()],
    }],
  });
}

function tarefa(checked) {
  return doc({
    type: "taskList",
    content: [{
      type: "taskItem",
      attrs: { checked },
      content: [paragrafo()],
    }],
  });
}

function blocoCodigo(language) {
  return doc({
    type: "codeBlock",
    attrs: { language },
    content: [{ type: "text", text: "codigo" }],
  });
}

function envelope(documento) {
  return PREFIXO_V2 + JSON.stringify({
    formato: "arcana",
    versao: 2,
    documento,
  });
}

teste("Titulo nivel 2", () => {
  assert.doesNotThrow(() => codificarDocumentoV2(titulo(2)));
});

teste("Titulo nivel 3", () => {
  assert.doesNotThrow(() => codificarDocumentoV2(titulo(3)));
});

teste("Titulo nivel 4", () => {
  assert.doesNotThrow(() => codificarDocumentoV2(titulo(4)));
});

teste("Titulo nivel 1 rejeitado", () => {
  assert.throws(() => normalizarDocumento(titulo(1)));
});

teste("Titulo nivel 6 rejeitado", () => {
  assert.throws(() => normalizarDocumento(titulo(6)));
});

teste("Titulo textual rejeitado", () => {
  assert.throws(() => normalizarDocumento(titulo("2")));
});

teste("Lista numerada valida", () => {
  assert.doesNotThrow(() => codificarDocumentoV2(lista(1)));
});

teste("Lista negativa rejeitada", () => {
  assert.throws(() => normalizarDocumento(lista(-1)));
});

teste("Lista fracionaria rejeitada", () => {
  assert.throws(() => normalizarDocumento(lista(1.5)));
});

teste("Lista acima do inteiro seguro rejeitada", () => {
  assert.throws(() =>
    normalizarDocumento(lista(Number.MAX_SAFE_INTEGER + 1))
  );
});

teste("Tipo de lista nao suportado", () => {
  assert.throws(() => normalizarDocumento(lista(1, "A")));
});

teste("Tarefa concluida valida", () => {
  assert.doesNotThrow(() => codificarDocumentoV2(tarefa(true)));
});

teste("Tarefa pendente valida", () => {
  assert.doesNotThrow(() => codificarDocumentoV2(tarefa(false)));
});

teste("Estado textual de tarefa rejeitado", () => {
  assert.throws(() => normalizarDocumento(tarefa("false")));
});

teste("Bloco de codigo valido", () => {
  assert.doesNotThrow(() =>
    codificarDocumentoV2(blocoCodigo(null))
  );
});

teste("Linguagem nao suportada rejeitada", () => {
  assert.throws(() => normalizarDocumento(blocoCodigo("html")));
});

teste("Unicode valido preservado", () => {
  assert.doesNotThrow(() => verificarCaracteres("Arcana \u{1F4DA}"));
});

teste("NUL rejeitado", () => {
  assert.throws(() => verificarCaracteres("a\u0000b"));
});

teste("Substituto Unicode alto isolado", () => {
  assert.throws(() => verificarCaracteres("\uD800"));
});

teste("Substituto Unicode baixo isolado", () => {
  assert.throws(() => verificarCaracteres("\uDC00"));
});

teste("NUL escapado dentro do V2 rejeitado", () => {
  const valor = envelope(doc(paragrafo("a\u0000b")));
  assert.equal(lerDocumento(valor).valido, false);
});

teste("Unicode invalido dentro do V2 rejeitado", () => {
  const valor = envelope(doc(paragrafo("\uD800")));
  assert.equal(lerDocumento(valor).valido, false);
});

teste("Salvamento legado com Unicode invalido rejeitado", () => {
  assert.equal(
    validarConteudoSalvamento("\uDC00").valido,
    false
  );
});

teste("Documento legado grande sem alteracao preservado", () => {
  const original = "a".repeat(999950);
  const leitura = lerDocumento(original);

  assert.equal(leitura.valido, true);

  const resultado = prepararConteudoVisual(
    leitura.documento,
    original
  );

  assert.equal(resultado.valido, true);
  assert.equal(resultado.conteudo, original);
});

teste("Documento alterado acima do limite rejeitado", () => {
  const resultado = prepararConteudoVisual(
    doc(paragrafo("a".repeat(999950))),
    "Original"
  );

  assert.equal(resultado.valido, false);
});

console.log("TESTES_SECURITY=" + aprovados + "/25");