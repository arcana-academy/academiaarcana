import assert from "node:assert/strict";

import {
  converterLegado,
} from "../src/lib/editor/legacy-parser.ts";

import {
  serializarDocumento,
} from "../src/lib/editor/serialization.ts";

let aprovados = 0;

function testar(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

const casos = [
  ["Documento vazio", ""],
  ["Texto simples", "Academia Arcana"],
  ["Titulo principal", "# Biologia"],
  ["Secao", "## Anatomia"],
  ["Subtitulo", "### Celulas"],
  ["Negrito", "**Importante**"],
  ["Italico", "*Conceito*"],
  ["Sublinhado", "__Revisar__"],
  ["Tachado", "~~Concluido~~"],
  ["Destaque", "==Memorizar=="],
  ["Lista simples", "- Primeiro\n- Segundo"],
  ["Lista numerada", "3. Primeiro\n4. Segundo"],
  ["Checklist", "- [ ] Pendente\n- [x] Concluido"],
  ["Citacao", "> Conhecimento"],
  ["Separador", "---"],
  ["Codigo", "```\nconst x = 1;\n```"],
  ["Linhas vazias", "Primeira\n\nSegunda"],
  ["HTML literal", "<script>alert(1)</script>"],
  ["Unicode", "Revis\u00e3o e mem\u00f3ria"],
  ["Documento completo", "# Estudos\n\n**Resumo**\n\n- [x] Leitura\n- [ ] Revisao"],
];

for (const [nome, texto] of casos) {
  testar(nome, () => {
    assert.equal(
      serializarDocumento(converterLegado(texto)),
      texto
    );
  });
}

testar("Bloqueio de formatacoes combinadas", () => {
  assert.throws(() =>
    serializarDocumento({
      type: "doc",
      content: [{
        type: "paragraph",
        content: [{
          type: "text",
          text: "Texto",
          marks: [
            { type: "bold" },
            { type: "italic" },
          ],
        }],
      }],
    })
  );
});

testar("Bloqueio de elemento desconhecido", () => {
  assert.throws(() =>
    serializarDocumento({
      type: "doc",
      content: [{ type: "elementoDesconhecido" }],
    })
  );
});

testar("Bloqueio de conteudo excessivo", () => {
  assert.throws(() =>
    serializarDocumento({
      type: "doc",
      content: [{
        type: "paragraph",
        content: [{
          type: "text",
          text: "a".repeat(1000001),
        }],
      }],
    })
  );
});

testar("Bloqueio de documento invalido", () => {
  assert.throws(() =>
    serializarDocumento({
      type: "paragraph",
    })
  );
});

console.log("\nTESTES_SERIALIZACAO=" + aprovados + "/24");