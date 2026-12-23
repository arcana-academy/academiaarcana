import assert from "node:assert/strict";

import { rotularItens } from "../src/lib/rotulos.ts";

const rotulos = rotularItens([
  { id: "a", title: "Teste", created_at: "2026-12-22T13:19:05+00:00" },
  { id: "b", title: "Teste", created_at: "2026-12-22T13:19:41+00:00" },
  { id: "c", title: "Runas", created_at: "2026-12-22T14:00:00+00:00" },
]);

assert.equal(rotulos.get("c"), "Runas");
assert.equal(rotulos.get("b"), "Teste (2º da lista)");
assert.equal(rotulos.get("a"), "Teste (3º da lista)");

console.log("ROTULOS_TESTS=3/3");
