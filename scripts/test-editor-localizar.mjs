import assert from "node:assert/strict";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { EditorState } from "@tiptap/pm/state";
import { Node } from "@tiptap/pm/model";
import {
  localizarTrechos,
  substituirTrechos,
} from "../src/lib/editor/localizar.ts";

const schema = getSchema([StarterKit]);
const texto = (text, ...marcas) => ({
  type: "text",
  text,
  ...(marcas.length && { marks: marcas.map((type) => ({ type })) }),
});
const paragrafo = (...content) => ({ type: "paragraph", content });
const documento = (...content) =>
  Node.fromJSON(schema, { type: "doc", content });
const achados = (doc, termo, diferenciar = false) =>
  localizarTrechos(doc, termo, diferenciar).map(({ from, to }) =>
    doc.textBetween(from, to, "|", "|")
  );
const trocar = (doc, termo, novo) => {
  const { tr } = EditorState.create({ schema, doc });
  substituirTrechos(tr, localizarTrechos(doc, termo, false), novo);
  tr.doc.check();
  return tr.doc;
};

const doc = documento(
  paragrafo(texto("A Lua e a "), texto("lu", "bold"), texto("a cheia")),
  { type: "blockquote", content: [paragrafo(texto("LUA\u00a0nova"))] },
  paragrafo(texto("lu"), { type: "hardBreak" }, texto("a 🌙 lua (a+b)")),
  paragrafo()
);

// Termo dividido por formatação, dentro de bloco e depois de quebra e emoji.
assert.deepEqual(achados(doc, "lua"), ["Lua", "lua", "LUA", "lua"]);
assert.deepEqual(achados(doc, "lua", true), ["lua", "lua"]);
assert.deepEqual(achados(doc, "lua nova"), ["LUA\u00a0nova"]);
assert.deepEqual(achados(doc, "(a+b)"), ["(a+b)"]);
assert.deepEqual(achados(doc, "🌙"), ["🌙"]);
assert.deepEqual(achados(doc, ".*"), []);
assert.deepEqual(achados(doc, ""), []);
assert.deepEqual(achados(doc, "  "), []);
assert.deepEqual(achados(doc, "cheiaLUA"), []);
assert.deepEqual(achados(documento(paragrafo(texto("aaaa"))), "aa"), ["aa", "aa"]);
assert.deepEqual(achados(documento(paragrafo(texto("Ação AÇÃO"))), "ação"), ["Ação", "AÇÃO"]);

// A troca mantém a formatação do início e a estrutura.
const trocado = trocar(doc, "lua", "estrela $& $1");
assert.equal(
  trocado.textBetween(0, trocado.content.size, "|", "/"),
  "A estrela $& $1 e a estrela $& $1 cheia|estrela $& $1\u00a0nova|lu/a 🌙 estrela $& $1 (a+b)|"
);
const negrito = [];
trocado.descendants((no) => {
  if (no.marks.length) negrito.push(no.text);
});
assert.deepEqual(negrito, ["estrela $& $1"]);

// Texto novo vazio apaga só o trecho e preserva o parágrafo.
const vazio = trocar(documento(paragrafo(texto("lua")), paragrafo(texto("sol"))), "LUA", "");
assert.equal(vazio.childCount, 2);
assert.equal(vazio.textContent, "sol");
