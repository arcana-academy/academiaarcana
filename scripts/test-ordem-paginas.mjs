import assert from "node:assert/strict";
import { moverItem, ordenarPelaLista } from "../src/lib/ordem-paginas.ts";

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

console.log("Ordem das páginas: PASS");
