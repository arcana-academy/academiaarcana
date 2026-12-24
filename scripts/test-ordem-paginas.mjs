import assert from "node:assert/strict";
import { moverItem, montarOrdem, ordenarPelaLista } from "../src/lib/ordem-paginas.ts";

const itens = ["a", "b", "c", "d"].map((id) => ({ id }));
const ids = (lista) => lista.map(({ id }) => id).join("");

assert.equal(ids(ordenarPelaLista(itens, [])), "abcd");
assert.equal(ids(ordenarPelaLista(itens, ["d", "a", "c", "b"])), "dacb");
assert.equal(ids(ordenarPelaLista(itens, ["c"])), "cabd");
assert.equal(ids(ordenarPelaLista(itens, ["x", "d", "y"])), "dabc");
assert.equal(ids(ordenarPelaLista([], ["a"])), "");
assert.equal(ids(itens), "abcd");

const letras = ["a", "b", "c"];
assert.deepEqual(moverItem(letras, 0, 1), ["b", "a", "c"]);
assert.deepEqual(moverItem(letras, 2, 0), ["c", "a", "b"]);
assert.deepEqual(moverItem(letras, 0, -1), letras);
assert.deepEqual(moverItem(letras, 2, 9), letras);
assert.deepEqual(letras, ["a", "b", "c"]);

const antes = (texto) => [...texto].map((letra) => ({
  id: letra.toLowerCase(),
  archived_at: letra === letra.toUpperCase() ? "2026-12-24" : null,
}));
const ordem = (escolhida, anterior) =>
  montarOrdem([...escolhida], antes(anterior)).join("");
assert.equal(ordem("cab", "abc"), "cab");
assert.equal(ordem("ca", "aBc"), "cab");
assert.equal(ordem("cb", "Abc"), "acb");
assert.equal(ordem("da", "aBCd"), "dabc");
assert.equal(ordem("ab", "abC"), "abc");
assert.equal(ordem("axb", "ab"), "ab");
assert.equal(ordem("b", "abC"), "bc");

console.log("Ordem das páginas: PASS");
