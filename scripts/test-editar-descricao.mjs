import assert from "node:assert/strict";

import { limparDescricao } from "../src/lib/descricao.ts";

const linhas = Array(1000).fill("a").join("\r\n");

assert.equal(limparDescricao("  um\r\ndois  "), "um\ndois");
assert.equal(limparDescricao("   \r\n "), "");
assert.equal(limparDescricao(linhas).length, 1999);

console.log("DESCRICAO_TESTS=3/3");
