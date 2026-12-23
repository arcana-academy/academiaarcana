import assert from "node:assert/strict";
import "./editor-test-resolver.mjs";

const { extrairTexto, extrairTrecho, partesDaBusca } = await import(
  "../src/app/(portal)/grimorios/busca-conteudo.ts"
);
const { codificarDocumentoV2, normalizarDocumento, PREFIXO_V2 } =
  await import("../src/lib/editor/document-format.ts");

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

const paragrafo = (...content) => ({ type: "paragraph", content });
const texto = (text, ...marcas) => ({
  type: "text",
  text,
  ...(marcas.length ? { marks: marcas.map((type) => ({ type })) } : {}),
});

const v2 = codificarDocumentoV2(
  normalizarDocumento({
    type: "doc",
    content: [
      paragrafo(
        texto("Raiz de "),
        texto("mandrágora", "bold", "italic"),
        texto(' com "aspas" e C:\\poções')
      ),
      paragrafo(texto("Segunda linha")),
    ],
  })
);

const buscar = (conteudo, termo) =>
  extrairTrecho(extrairTexto(conteudo), termo);

teste("Documento V2: texto formatado e trecho sem JSON", () => {
  assert.deepEqual(buscar(v2, "DE MANDRÁGORA com"), {
    antes: "Raiz ",
    termo: "de mandrágora com",
    depois: ' "aspas" e C:\\poções Segunda linha',
  });
});

teste("Documento V2: nomes internos não são resultados", () => {
  for (const termo of ["paragraph", "bold", "arcana", "ARCANA_DOCUMENT"]) {
    assert.equal(buscar(v2, termo), null);
  }
});

teste("Documento V2: aspas e barra invertida", () => {
  assert.equal(buscar(v2, '"aspas"').termo, '"aspas"');
  assert.equal(buscar(v2, "C:\\poções").termo, "C:\\poções");
});

teste("Documento V2: blocos vizinhos não se juntam", () => {
  assert.equal(buscar(v2, "poçõesSegunda"), null);
});

teste("Documento V2 inválido não aparece", () => {
  assert.equal(extrairTexto(PREFIXO_V2 + "{erro"), "");
  assert.equal(extrairTexto("ARCANA_DOCUMENT:99:{}"), "");
});

teste("Texto simples com marcadores", () => {
  assert.equal(
    buscar("- [x] lua **cheia** hoje", "lua cheia").termo,
    "lua cheia"
  );
});

teste("Símbolos são tratados como texto", () => {
  for (const termo of ["100%", "a_b", "a.b(c)", "x-y", "[z]", "$1", "^|?"]) {
    assert.equal(buscar("início " + termo + " fim", termo).termo, termo);
  }
});

teste("Texto longo é cortado sem quebrar emoji", () => {
  const { antes, depois } = buscar(
    "😀".repeat(200) + "alvo" + "é".repeat(300),
    "ALVO"
  );
  assert.equal(antes, "…" + "😀".repeat(60));
  assert.equal(depois, "é".repeat(60) + "…");
});

teste("Busca vazia ou ausente", () => {
  assert.equal(buscar(v2, "  "), null);
  assert.equal(buscar(v2, "inexistente"), null);
  assert.deepEqual(partesDaBusca('  "lua"\\ cheia '), ["lua", "cheia"]);
});

console.log("\nTESTES_BUSCA=" + aprovados + "/9");
