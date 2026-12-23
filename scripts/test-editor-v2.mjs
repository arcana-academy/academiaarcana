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
  },
});

const {
  PREFIXO_V2,
  normalizarDocumento,
  codificarDocumentoV2,
  lerDocumento,
  possuiFormatoArcana,
} = await import("../src/lib/editor/document-format.ts");

const {
  converterLegado,
} = await import("../src/lib/editor/legacy-parser.ts");

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

function documentoTexto(texto, marcas = []) {
  return normalizarDocumento({
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: texto,
            marks: marcas.map(type => ({ type })),
          },
        ],
      },
    ],
  });
}

function roundtrip(documento) {
  const normalizado = normalizarDocumento(documento);
  const gravado = codificarDocumentoV2(normalizado);
  const recuperado = lerDocumento(gravado);

  assert.equal(recuperado.valido, true);
  assert.equal(recuperado.formato, "v2");
  assert.deepEqual(recuperado.documento, normalizado);

  return recuperado.documento;
}

const legados = [
  "",
  "Academia Arcana",
  "# Titulo",
  "## Secao",
  "### Subtitulo",
  "**Negrito**",
  "*Italico*",
  "__Sublinhado__",
  "~~Tachado~~",
  "==Destaque==",
  "- Primeiro\n- Segundo",
  "3. Primeiro\n4. Segundo",
  "- [ ] Pendente\n- [x] Concluido",
  "> Citacao",
  "---",
  "```\nconst x = 1;\n```",
  "Primeira\n\nSegunda",
  "<script>alert(1)</script>",
  "Revisão e memória",
  "Primeira\r\nSegunda",
];

for (const [indice, texto] of legados.entries()) {
  teste("Compatibilidade legada " + (indice + 1), () => {
    const resultado = lerDocumento(texto);

    assert.equal(resultado.valido, true);
    assert.equal(resultado.formato, "legado");

    roundtrip(converterLegado(texto));
  });
}

teste("Negrito e italico combinados", () => {
  const documento = roundtrip(
    documentoTexto("Texto combinado", ["bold", "italic"])
  );

  assert.equal(
    documento.content[0].content[0].marks.length,
    2
  );
});

teste("Negrito e sublinhado combinados", () => {
  roundtrip(
    documentoTexto("Anotacao", ["bold", "underline"])
  );
});

teste("Cinco formatacoes simultaneas", () => {
  const documento = roundtrip(
    documentoTexto("Academia Arcana", [
      "bold",
      "italic",
      "underline",
      "strike",
      "highlight",
    ])
  );

  assert.equal(
    documento.content[0].content[0].marks.length,
    5
  );
});

teste("Quebra de linha dentro do paragrafo", () => {
  roundtrip({
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Primeira linha" },
          { type: "hardBreak" },
          { type: "text", text: "Segunda linha" },
        ],
      },
    ],
  });
});

teste("Marcadores literais preservados", () => {
  roundtrip(
    documentoTexto("**texto** __texto__ ==texto==")
  );
});

teste("Unicode e emojis preservados", () => {
  roundtrip(documentoTexto("Revisão 📚 memória"));
});

teste("Identificacao do formato V2", () => {
  const gravado = codificarDocumentoV2(
    documentoTexto("Teste")
  );

  assert.equal(possuiFormatoArcana(gravado), true);
  assert.ok(gravado.startsWith(PREFIXO_V2));
});

teste("Versao desconhecida bloqueada", () => {
  assert.equal(
    lerDocumento("ARCANA_DOCUMENT:99:{}").valido,
    false
  );
});

teste("JSON corrompido bloqueado", () => {
  assert.equal(
    lerDocumento(PREFIXO_V2 + "{invalido").valido,
    false
  );
});

teste("Envelope invalido bloqueado", () => {
  assert.equal(
    lerDocumento(PREFIXO_V2 + "{}").valido,
    false
  );
});

teste("Elemento desconhecido bloqueado", () => {
  assert.throws(() =>
    codificarDocumentoV2({
      type: "doc",
      content: [{ type: "elementoDesconhecido" }],
    })
  );
});

teste("Documento sem raiz valida bloqueado", () => {
  assert.throws(() =>
    codificarDocumentoV2({
      type: "paragraph",
    })
  );
});

teste("Atributo desconhecido bloqueado", () => {
  const documento = documentoTexto("Teste");

  documento.content[0].attrs = {
    atributoDesconhecido: "valor",
  };

  assert.throws(() => codificarDocumentoV2(documento));
});

teste("Conteudo excessivo bloqueado", () => {
  assert.throws(() =>
    codificarDocumentoV2(
      documentoTexto("a".repeat(1000001))
    )
  );
});

teste("Propriedade perigosa bloqueada", () => {
  const conteudo = PREFIXO_V2 +
    '{"formato":"arcana","versao":2,"documento":{"type":"doc","__proto__":{}}}';

  assert.equal(lerDocumento(conteudo).valido, false);
});

teste("Envelope com campos extras bloqueado", () => {
  const conteudo = PREFIXO_V2 + JSON.stringify({
    formato: "arcana",
    versao: 2,
    documento: documentoTexto("Teste"),
    extra: true,
  });

  assert.equal(lerDocumento(conteudo).valido, false);
});

console.log("\nTESTES_V2=" + aprovados + "/36");