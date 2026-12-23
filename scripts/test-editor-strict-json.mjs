import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (erro) {
      if (
        erro.code === "ERR_MODULE_NOT_FOUND" &&
        specifier.startsWith(".") &&
        !/\.[a-z]+$/i.test(specifier)
      ) {
        return nextResolve(specifier + ".ts", context);
      }
      throw erro;
    }
  }
});

const { lerJsonSeguro } =
  await import("../src/lib/editor/strict-json.ts");

const { lerDocumento, PREFIXO_V2 } =
  await import("../src/lib/editor/document-format.ts");

const { lerBackupDocumento } =
  await import("../src/lib/editor/document-recovery.ts");

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log("PASS - " + nome);
}

const validos = [
  ["Objeto vazio", "{}"],
  ["Lista vazia", "[]"],
  ["Objeto simples", '{"a":1,"b":2}'],
  ["Objetos independentes", '{"a":{"x":1},"b":{"x":2}}'],
  ["Lista de objetos", '[{"x":1},{"x":2}]'],
  ["Texto escapado", JSON.stringify({ texto: 'a"b\\c' })],
  ["Unicode", JSON.stringify({ texto: "Arcana \u{1F4DA}" })],
  ["Valores primitivos", '[true,false,null,1.5,-2,1e3]'],
  ["Espacos permitidos", ' { "a" : [ 1, 2 ] } '],
];

for (const [nome, texto] of validos) {
  teste(nome, () => {
    assert.deepEqual(
      lerJsonSeguro(texto),
      JSON.parse(texto)
    );
  });
}

const invalidos = [
  ["Chave duplicada", '{"a":1,"a":2}'],
  ["Chave duplicada aninhada", '{"x":{"a":1,"a":2}}'],
  ["Chave duplicada escapada", '{"a":1,"\\u0061":2}'],
  ["Duplicacao em lista", '[{"a":1,"a":2}]'],
  ["Proto proibido", '{"__proto__":{}}'],
  ["Constructor proibido", '{"constructor":{}}'],
  ["Prototype proibido", '{"prototype":{}}'],
  ["JSON corrompido", '{"a":}'],
  ["Profundidade excessiva", "[".repeat(82) + "0" + "]".repeat(82)],
  ["Quantidade excessiva", JSON.stringify(Array(100001).fill(0))],
];

for (const [nome, texto] of invalidos) {
  teste(nome, () => {
    assert.throws(() => lerJsonSeguro(texto));
  });
}

teste("Documento V2 ambiguo bloqueado", () => {
  const texto = PREFIXO_V2 +
    '{"formato":"arcana","versao":1,"versao":2,' +
    '"documento":{"type":"doc","content":[{"type":"paragraph"}]}}';

  assert.equal(lerDocumento(texto).valido, false);
});

teste("Backup ambiguo bloqueado", () => {
  const texto =
    '{"formato":"arcana-backup","versao":1,"versao":1,' +
    '"exportadoEm":"2026-12-22T00:00:00.000Z",' +
    '"pagina":{"id":"pagina-teste","titulo":"Teste",' +
    '"conteudo":"Anotacao",' +
    '"versaoOriginal":"2026-12-22T00:00:00.000Z"}}';

  assert.equal(
    lerBackupDocumento(texto, "pagina-teste").valido,
    false
  );
});

console.log("TESTES_STRICT_JSON=" + aprovados + "/21");