import assert from "node:assert/strict";

import {
  criarBackupDocumento,
  nomeArquivoBackup,
} from "../src/lib/editor/document-backup.ts";

const dados = {
  titulo: "Academia Arcana",
  conteudo: "ARCANA_DOCUMENT:2:{\"exemplo\":true}",
  versao: "2026-12-22T10:00:00.000Z",
  paginaId: "pagina-teste",
};

const backup = JSON.parse(criarBackupDocumento(dados));

const testes = [
  ["Formato identificado", () =>
    assert.equal(backup.formato, "arcana-backup")],

  ["Versao identificada", () =>
    assert.equal(backup.versao, 1)],

  ["Titulo preservado", () =>
    assert.equal(backup.pagina.titulo, dados.titulo)],

  ["Conteudo preservado integralmente", () =>
    assert.equal(backup.pagina.conteudo, dados.conteudo)],

  ["Versao original preservada", () =>
    assert.equal(backup.pagina.versaoOriginal, dados.versao)],

  ["Identificador preservado", () =>
    assert.equal(backup.pagina.id, dados.paginaId)],

  ["Data de exportacao valida", () =>
    assert.ok(Number.isFinite(Date.parse(backup.exportadoEm)))],

  ["Nome seguro", () =>
    assert.equal(
      nomeArquivoBackup("Academia Arcana"),
      "arcana-academia-arcana-backup.json"
    )],

  ["Titulo vazio", () =>
    assert.equal(
      nomeArquivoBackup(""),
      "arcana-pagina-backup.json"
    )],

  ["Caracteres de caminho removidos", () =>
    assert.ok(!/[\\/]/.test(nomeArquivoBackup("../../teste")))],

  ["Unicode e quebras preservados", () => {
    const conteudo = "Anotações 🦉\r\nSegunda linha";
    const resultado = JSON.parse(
      criarBackupDocumento({ ...dados, conteudo })
    );

    assert.equal(resultado.pagina.conteudo, conteudo);
  }],

  ["Documento vazio preservado", () => {
    const resultado = JSON.parse(
      criarBackupDocumento({ ...dados, conteudo: "" })
    );

    assert.equal(resultado.pagina.conteudo, "");
  }],
];

for (const [nome, executar] of testes) {
  executar();
  console.log(`PASS - ${nome}`);
}

console.log(`TESTES_BACKUP=${testes.length}/${testes.length}`);