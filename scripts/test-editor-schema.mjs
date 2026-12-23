import "./editor-test-resolver.mjs";

import assert from "node:assert/strict";
import { getSchema } from "@tiptap/core";

import {
  criarExtensoesArcana
} from "../src/components/editor/editor-extensions.ts";

import {
  converterLegado
} from "../src/lib/editor/legacy-parser.ts";

import {
  serializarDocumento
} from "../src/lib/editor/serialization.ts";

const esquema = getSchema(criarExtensoesArcana());

const casos = [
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
  "Revis\u00e3o e mem\u00f3ria",
  "# Estudos\n\n**Resumo**\n\n- [x] Leitura\n- [ ] Revisao"
];

let aprovados = 0;

for (const texto of casos) {
  const original = esquema.nodeFromJSON(
    converterLegado(texto)
  );

  original.check();

  const serializado = serializarDocumento(
    original.toJSON()
  );

  const restaurado = esquema.nodeFromJSON(
    converterLegado(serializado)
  );

  restaurado.check();

  assert.equal(serializado, texto);
  assert.ok(original.eq(restaurado));

  aprovados++;

  console.log(
    "PASS - Caso " + aprovados
  );
}

console.log(
  "SCHEMA_TESTS=" + aprovados + "/" + casos.length
);