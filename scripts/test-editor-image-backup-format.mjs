import assert from "node:assert/strict";

import {
  FORMATO_BACKUP_COMPLETO,
  VERSAO_BACKUP_COMPLETO,
  ASSINATURA_BACKUP_COMPLETO,
  LIMITES_BACKUP_COMPLETO,
  criarCabecalhoBackupCompleto,
  lerCabecalhoBackupCompleto,
  calcularSha256Backup,
} from "../src/lib/editor/image-backup-format.ts";

import {
  validarManifestoBackupCompleto,
  coletarReferenciasImagensBackup,
} from "../src/lib/editor/image-backup-manifest.ts";

import {
  codificarDocumentoV2,
} from "../src/lib/editor/document-format.ts";

const PAGINA =
  "22222222-2222-4222-8222-222222222222";

const IMAGEM =
  "11111111-1111-4111-8111-111111111111";

const OUTRA =
  "33333333-3333-4333-8333-333333333333";

const DATA = "2026-12-23T12:00:00.000Z";

const HASH = "a".repeat(64);

const MIB = 1024 * 1024;

let aprovados = 0;
let falhas = 0;

async function teste(nome, executar) {
  try {
    await executar();
    aprovados++;
    console.log("PASS - " + nome);
  } catch (erro) {
    falhas++;
    console.error("FAIL - " + nome);
    console.error(erro);
  }
}

function atributos(id = IMAGEM) {
  return {
    imageId: id,
    alt: "Imagem de teste",
    caption: "",
    widthPercent: 100,
    alignment: "center",
    originalWidth: 100,
    originalHeight: 200,
  };
}

function noImagem(id = IMAGEM) {
  return {
    type: "image",
    attrs: atributos(id),
  };
}

function documento(ids = [IMAGEM]) {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [
          { type: "text", text: "Academia Arcana" },
        ],
      },
      ...ids.map(noImagem),
    ],
  };
}

function entrada(id = IMAGEM) {
  return {
    id,
    formato: "image/png",
    largura: 100,
    altura: 200,
    bytes: 100,
    sha256: HASH,
  };
}

function manifesto(ids = [IMAGEM]) {
  return {
    formato: FORMATO_BACKUP_COMPLETO,
    versao: VERSAO_BACKUP_COMPLETO,
    exportadoEm: DATA,
    pagina: {
      id: PAGINA,
      titulo: "Anotacoes",
      conteudo: codificarDocumentoV2(documento(ids)),
      versaoOriginal: DATA,
    },
    imagens: [...new Set(ids)].map(entrada),
  };
}

function rejeitar(alterar) {
  const valor = manifesto();
  alterar(valor);

  assert.throws(() =>
    validarManifestoBackupCompleto(valor, PAGINA)
  );
}

await teste("01 - limites do formato", () => {
  assert.equal(LIMITES_BACKUP_COMPLETO.cabecalho, 12);
  assert.equal(LIMITES_BACKUP_COMPLETO.manifesto, 8 * MIB);
  assert.equal(LIMITES_BACKUP_COMPLETO.imagens, 20);
  assert.equal(LIMITES_BACKUP_COMPLETO.imagemIndividual, 5 * MIB);
  assert.equal(LIMITES_BACKUP_COMPLETO.imagensTotal, 50 * MIB);
  assert.equal(LIMITES_BACKUP_COMPLETO.total, 58 * MIB + 12);
});

await teste("02 - assinatura binaria", () => {
  const cabecalho = criarCabecalhoBackupCompleto(100);
  assert.equal(
    new TextDecoder().decode(cabecalho.slice(0, 8)),
    ASSINATURA_BACKUP_COMPLETO
  );
});

await teste("03 - tamanho exato do cabecalho", () => {
  assert.equal(
    criarCabecalhoBackupCompleto(100).byteLength,
    12
  );
});

await teste("04 - roundtrip minimo", () => {
  assert.equal(
    lerCabecalhoBackupCompleto(
      criarCabecalhoBackupCompleto(1)
    ),
    1
  );
});

await teste("05 - roundtrip maximo", () => {
  const maximo = LIMITES_BACKUP_COMPLETO.manifesto;

  assert.equal(
    lerCabecalhoBackupCompleto(
      criarCabecalhoBackupCompleto(maximo)
    ),
    maximo
  );
});

await teste("06 - ordem big endian", () => {
  const cabecalho = criarCabecalhoBackupCompleto(258);

  assert.deepEqual(
    Array.from(cabecalho.slice(8)),
    [0, 0, 1, 2]
  );
});

await teste("07 - rejeita tamanho zero", () => {
  assert.throws(() => criarCabecalhoBackupCompleto(0));
});

await teste("08 - rejeita tamanho negativo", () => {
  assert.throws(() => criarCabecalhoBackupCompleto(-1));
});

await teste("09 - rejeita tamanho fracionario", () => {
  assert.throws(() => criarCabecalhoBackupCompleto(1.5));
});

await teste("10 - rejeita tamanho excessivo", () => {
  assert.throws(() =>
    criarCabecalhoBackupCompleto(8 * MIB + 1)
  );
});

await teste("11 - rejeita NaN e infinito", () => {
  assert.throws(() => criarCabecalhoBackupCompleto(NaN));
  assert.throws(() => criarCabecalhoBackupCompleto(Infinity));
});

await teste("12 - rejeita assinatura adulterada", () => {
  const cabecalho = criarCabecalhoBackupCompleto(10);
  cabecalho[0] = 0;

  assert.throws(() =>
    lerCabecalhoBackupCompleto(cabecalho)
  );
});

await teste("13 - rejeita cabecalho truncado", () => {
  assert.throws(() =>
    lerCabecalhoBackupCompleto(new Uint8Array(11))
  );
});

await teste("14 - rejeita cabecalho excedente", () => {
  assert.throws(() =>
    lerCabecalhoBackupCompleto(new Uint8Array(13))
  );
});

await teste("15 - rejeita tamanho adulterado", () => {
  const cabecalho = criarCabecalhoBackupCompleto(1);

  new DataView(cabecalho.buffer).setUint32(
    8, 8 * MIB + 1, false
  );

  assert.throws(() =>
    lerCabecalhoBackupCompleto(cabecalho)
  );
});

await teste("16 - leitura com byteOffset", () => {
  const dados = new Uint8Array(24);

  dados.set(
    criarCabecalhoBackupCompleto(100),
    5
  );

  assert.equal(
    lerCabecalhoBackupCompleto(dados.subarray(5, 17)),
    100
  );
});

await teste("17 - SHA256 conhecido", async () => {
  assert.equal(
    await calcularSha256Backup(new Blob(["abc"])),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

await teste("18 - SHA256 distingue conteudos", async () => {
  assert.notEqual(
    await calcularSha256Backup(new Blob(["abc"])),
    await calcularSha256Backup(new Blob(["abd"]))
  );
});

await teste("19 - rejeita Blob vazio", async () => {
  await assert.rejects(() =>
    calcularSha256Backup(new Blob([]))
  );
});

await teste("20 - rejeita Blob acima do limite", async () => {
  await assert.rejects(() =>
    calcularSha256Backup(new Blob(["abc"]), 2)
  );
});

await teste("21 - rejeita limite invalido", async () => {
  for (const limite of [0, -1, NaN, 1.5, 8 * MIB + 1]) {
    await assert.rejects(() =>
      calcularSha256Backup(new Blob(["a"]), limite)
    );
  }
});

await teste("22 - manifesto valido", () => {
  const valor = manifesto();
  const resultado =
    validarManifestoBackupCompleto(valor, PAGINA);

  assert.equal(resultado.pagina.id, PAGINA);
  assert.equal(resultado.imagens.length, 1);
  assert.equal(resultado.imagens[0].id, IMAGEM);
});

await teste("23 - manifesto sem imagens", () => {
  const resultado =
    validarManifestoBackupCompleto(
      manifesto([]), PAGINA
    );

  assert.equal(resultado.imagens.length, 0);
});

await teste("24 - documento legado sem imagens", () => {
  const valor = manifesto([]);
  valor.pagina.conteudo = "Anotacao legada";

  assert.equal(
    validarManifestoBackupCompleto(valor, PAGINA)
      .pagina.conteudo,
    "Anotacao legada"
  );
});

await teste("25 - imagem repetida sem duplicar arquivo", () => {
  const resultado =
    validarManifestoBackupCompleto(
      manifesto([IMAGEM, IMAGEM]), PAGINA
    );

  assert.equal(resultado.imagens.length, 1);
});

await teste("26 - duas imagens distintas", () => {
  assert.equal(
    validarManifestoBackupCompleto(
      manifesto([IMAGEM, OUTRA]), PAGINA
    ).imagens.length,
    2
  );
});

await teste("27 - rejeita outra pagina", () => {
  assert.throws(() =>
    validarManifestoBackupCompleto(
      manifesto(), OUTRA
    )
  );
});

await teste("28 - rejeita identificador de pagina invalido", () => {
  assert.throws(() =>
    validarManifestoBackupCompleto(
      manifesto(), "invalido"
    )
  );
});

await teste("29 - rejeita formato desconhecido", () => {
  rejeitar(m => { m.formato = "desconhecido"; });
});

await teste("30 - rejeita versao desconhecida", () => {
  rejeitar(m => { m.versao = 999; });
});

await teste("31 - rejeita propriedade extra na raiz", () => {
  rejeitar(m => { m.extra = true; });
});

await teste("32 - rejeita propriedade extra na pagina", () => {
  rejeitar(m => { m.pagina.extra = true; });
});

await teste("33 - rejeita propriedade extra na imagem", () => {
  rejeitar(m => { m.imagens[0].url = "blob:teste"; });
});

await teste("34 - rejeita data invalida", () => {
  rejeitar(m => { m.exportadoEm = "invalida"; });
});

await teste("35 - rejeita revisao invalida", () => {
  rejeitar(m => { m.pagina.versaoOriginal = "invalida"; });
});

await teste("36 - rejeita titulo vazio", () => {
  rejeitar(m => { m.pagina.titulo = "   "; });
});

await teste("37 - rejeita titulo excessivo", () => {
  rejeitar(m => { m.pagina.titulo = "a".repeat(161); });
});

await teste("38 - rejeita Unicode invalido", () => {
  rejeitar(m => { m.pagina.titulo = "\ud800"; });
  rejeitar(m => { m.pagina.titulo = "\u0000"; });
});

await teste("39 - rejeita documento invalido", () => {
  rejeitar(m => {
    m.pagina.conteudo = "ARCANA_DOCUMENT:999:{}";
  });
});

await teste("40 - rejeita imagem ausente", () => {
  rejeitar(m => { m.imagens = []; });
});

await teste("41 - rejeita imagem excedente", () => {
  rejeitar(m => { m.imagens.push(entrada(OUTRA)); });
});

await teste("42 - rejeita identificador duplicado", () => {
  const valor = manifesto([IMAGEM, OUTRA]);
  valor.imagens[1].id = IMAGEM;

  assert.throws(() =>
    validarManifestoBackupCompleto(valor, PAGINA)
  );
});

await teste("43 - rejeita identificador nao referenciado", () => {
  rejeitar(m => { m.imagens[0].id = OUTRA; });
});

await teste("44 - rejeita formato de imagem proibido", () => {
  rejeitar(m => {
    m.imagens[0].formato = "image/svg+xml";
  });
});

await teste("45 - rejeita dimensoes invalidas", () => {
  rejeitar(m => { m.imagens[0].largura = 4097; });
  rejeitar(m => { m.imagens[0].altura = 0; });
});

await teste("46 - rejeita dimensoes divergentes", () => {
  rejeitar(m => { m.imagens[0].largura = 101; });
});

await teste("47 - rejeita tamanho individual invalido", () => {
  rejeitar(m => { m.imagens[0].bytes = 0; });
  rejeitar(m => { m.imagens[0].bytes = 5 * MIB + 1; });
});

await teste("48 - rejeita hash invalido", () => {
  rejeitar(m => { m.imagens[0].sha256 = "a".repeat(63); });
  rejeitar(m => { m.imagens[0].sha256 = "z".repeat(64); });
});

await teste("49 - rejeita limite total excedido", () => {
  const ids = Array.from(
    { length: 11 },
    (_, i) =>
      "11111111-1111-4111-8111-" +
      String(i + 1).padStart(12, "0")
  );

  const valor = manifesto(ids);

  for (const imagem of valor.imagens) {
    imagem.bytes = 5 * MIB;
  }

  assert.throws(() =>
    validarManifestoBackupCompleto(valor, PAGINA)
  );
});

await teste("50 - rejeita referencias com dimensoes conflitantes", () => {
  const valor = documento([IMAGEM, IMAGEM]);

  valor.content[2].attrs.originalWidth = 101;

  assert.throws(() =>
    coletarReferenciasImagensBackup(valor)
  );
});

console.log("\nTOTAL=" + (aprovados + falhas));
console.log("PASS=" + aprovados);
console.log("FAIL=" + falhas);

if (falhas !== 0 || aprovados !== 50) {
  process.exitCode = 1;
}
