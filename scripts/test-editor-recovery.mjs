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
  },
});

const {
  criarBackupDocumento,
} = await import("../src/lib/editor/document-backup.ts");

const {
  lerBackupDocumento,
  LIMITE_BACKUP,
} = await import("../src/lib/editor/document-recovery.ts");

const {
  codificarDocumentoV2,
  normalizarDocumento,
} = await import("../src/lib/editor/document-format.ts");

const dados = {
  titulo: "Academia Arcana",
  conteudo: "Minhas anotacoes",
  versao: "2026-12-22T10:00:00.000Z",
  paginaId: "pagina-teste",
};

const original = criarBackupDocumento(dados);

function ler(texto) {
  return lerBackupDocumento(texto, dados.paginaId);
}

function modificar(alterar) {
  const backup = JSON.parse(original);
  alterar(backup);
  return JSON.stringify(backup);
}

const documentoV2 = codificarDocumentoV2(
  normalizarDocumento({
    type: "doc",
    content: [{
      type: "paragraph",
      content: [{
        type: "text",
        text: "Academia Arcana",
        marks: [
          { type: "bold" },
          { type: "italic" },
          { type: "underline" },
        ],
      }],
    }],
  })
);

const testes = [
  ["Backup legado valido", () =>
    assert.equal(ler(original).valido, true)],

  ["Titulo recuperado", () =>
    assert.equal(ler(original).titulo, dados.titulo)],

  ["Conteudo recuperado", () =>
    assert.equal(ler(original).conteudo, dados.conteudo)],

  ["Versao original preservada", () =>
    assert.equal(ler(original).versaoOriginal, dados.versao)],

  ["Documento V2 preservado", () => {
    const backup = criarBackupDocumento({
      ...dados,
      conteudo: documentoV2,
    });

    const resultado = ler(backup);

    assert.equal(resultado.valido, true);
    assert.equal(resultado.conteudo, documentoV2);
  }],

  ["Unicode e quebras preservados", () => {
    const conteudo = "Estudo 🦉\r\nAnotacoes";

    assert.equal(
      ler(criarBackupDocumento({ ...dados, conteudo })).conteudo,
      conteudo
    );
  }],

  ["Documento vazio permitido", () =>
    assert.equal(
      ler(criarBackupDocumento({ ...dados, conteudo: "" })).valido,
      true
    )],

  ["JSON corrompido bloqueado", () =>
    assert.equal(ler("{").valido, false)],

  ["Formato desconhecido bloqueado", () =>
    assert.equal(
      ler(modificar(b => b.formato = "outro")).valido,
      false
    )],

  ["Versao desconhecida bloqueada", () =>
    assert.equal(
      ler(modificar(b => b.versao = 99)).valido,
      false
    )],

  ["Outra pagina bloqueada", () =>
    assert.equal(
      lerBackupDocumento(original, "outra-pagina").valido,
      false
    )],

  ["Titulo excessivo bloqueado", () =>
    assert.equal(
      ler(modificar(b => b.pagina.titulo = "a".repeat(161))).valido,
      false
    )],

  ["Conteudo excessivo bloqueado", () =>
    assert.equal(
      ler(modificar(b => b.pagina.conteudo = "a".repeat(1000001))).valido,
      false
    )],

  ["V2 corrompido bloqueado", () =>
    assert.equal(
      ler(modificar(b => b.pagina.conteudo = "ARCANA_DOCUMENT:2:{")).valido,
      false
    )],

  ["Data invalida bloqueada", () =>
    assert.equal(
      ler(modificar(b => b.exportadoEm = "invalida")).valido,
      false
    )],

  ["Versao original invalida bloqueada", () =>
    assert.equal(
      ler(modificar(b => b.pagina.versaoOriginal = "")).valido,
      false
    )],

  ["Arquivo excessivo bloqueado", () =>
    assert.equal(
      ler("a".repeat(LIMITE_BACKUP + 1)).valido,
      false
    )],

  ["Campos extras bloqueados", () =>
    assert.equal(
      ler(modificar(b => b.extra = true)).valido,
      false
    )],

  ["Conteudo nao textual bloqueado", () =>
    assert.equal(
      ler(modificar(b => b.pagina.conteudo = {})).valido,
      false
    )],

  ["Caractere nulo bloqueado", () =>
    assert.equal(
      ler(modificar(b => b.pagina.conteudo = "a\u0000b")).valido,
      false
    )],
];

for (const [nome, executar] of testes) {
  executar();
  console.log(`PASS - ${nome}`);
}

console.log(`TESTES_RECOVERY=${testes.length}/${testes.length}`);