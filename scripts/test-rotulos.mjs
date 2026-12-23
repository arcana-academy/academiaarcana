import assert from "node:assert/strict";

import { rotularItens } from "../src/lib/rotulos.ts";

const rotulos = rotularItens([
  { id: "a", title: "Teste", created_at: "2026-12-23T18:00:00Z" },
  { id: "b", title: "Teste", created_at: "2026-12-23T19:30:00Z" },
  { id: "c", title: "Runas", created_at: "2026-12-23T18:00:00Z" },
]);

assert.equal(rotulos.get("c"), "Runas");
assert.match(rotulos.get("a"), /^Teste \(criado em 23\/12\/2026.*15:00\)$/);
assert.notEqual(rotulos.get("a"), rotulos.get("b"));

console.log("ROTULOS_TESTS=3/3");
