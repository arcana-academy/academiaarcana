import assert from "node:assert/strict";
import {
  converterLegado,
  converterTrechos,
} from "../src/lib/editor/legacy-parser.ts";

let aprovados = 0;

function testar(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

testar("Documento vazio", () => {
  assert.equal(converterLegado("").type, "doc");
  assert.equal(converterLegado("").content[0].type, "paragraph");
});

testar("Texto simples", () => {
  const doc = converterLegado("Academia Arcana");
  assert.equal(doc.content[0].content[0].text, "Academia Arcana");
});

testar("Titulos", () => {
  const doc = converterLegado("# Titulo\n## Secao\n### Subtitulo");
  assert.equal(doc.content[0].attrs.level, 2);
  assert.equal(doc.content[1].attrs.level, 3);
  assert.equal(doc.content[2].attrs.level, 4);
});

testar("Negrito", () => {
  assert.equal(converterTrechos("**texto**")[0].marks[0].type, "bold");
});

testar("Italico", () => {
  assert.equal(converterTrechos("*texto*")[0].marks[0].type, "italic");
});

testar("Sublinhado", () => {
  assert.equal(converterTrechos("__texto__")[0].marks[0].type, "underline");
});

testar("Tachado", () => {
  assert.equal(converterTrechos("~~texto~~")[0].marks[0].type, "strike");
});

testar("Marca-texto", () => {
  assert.equal(converterTrechos("==texto==")[0].marks[0].type, "highlight");
});

testar("Lista simples", () => {
  const doc = converterLegado("- Primeiro\n- Segundo");
  assert.equal(doc.content[0].type, "bulletList");
  assert.equal(doc.content[0].content.length, 2);
});

testar("Lista numerada", () => {
  const doc = converterLegado("3. Primeiro\n4. Segundo");
  assert.equal(doc.content[0].type, "orderedList");
  assert.equal(doc.content[0].attrs.start, 3);
});

testar("Checklist", () => {
  const doc = converterLegado("- [ ] Pendente\n- [x] Concluida");
  assert.equal(doc.content[0].type, "taskList");
  assert.equal(doc.content[0].content[0].attrs.checked, false);
  assert.equal(doc.content[0].content[1].attrs.checked, true);
});

testar("Lista seguida de checklist", () => {
  const doc = converterLegado("- Item\n- [x] Tarefa");
  assert.equal(doc.content[0].type, "bulletList");
  assert.equal(doc.content[1].type, "taskList");
});

testar("Citacao", () => {
  assert.equal(converterLegado("> Citacao").content[0].type, "blockquote");
});

testar("Separador", () => {
  assert.equal(converterLegado("---").content[0].type, "horizontalRule");
});

testar("Bloco de codigo", () => {
  const doc = converterLegado("```\nconst x = 1;\n```");
  assert.equal(doc.content[0].type, "codeBlock");
  assert.equal(doc.content[0].content[0].text, "const x = 1;");
});

testar("Codigo sem fechamento preservado como texto", () => {
  const doc = converterLegado("```\ntexto");
  assert.equal(doc.content[0].content[0].text, "```");
  assert.equal(doc.content[1].content[0].text, "texto");
});

testar("HTML tratado como texto", () => {
  const texto = "<script>alert(1)</script>";
  const doc = converterLegado(texto);
  assert.equal(doc.content[0].content[0].text, texto);
});

testar("Linhas vazias preservadas", () => {
  const doc = converterLegado("Primeira\n\nSegunda");
  assert.equal(doc.content.length, 3);
  assert.equal(doc.content[1].content.length, 0);
});

testar("Quebras de linha Windows", () => {
  const doc = converterLegado("Primeira\r\nSegunda");
  assert.equal(doc.content.length, 2);
});

testar("Caracteres Unicode", () => {
  const texto = "Revis\u00e3o, mem\u00f3ria e aprendizagem";
  assert.equal(converterLegado(texto).content[0].content[0].text, texto);
});

console.log("\nTESTES_APROVADOS=" + aprovados + "/20");