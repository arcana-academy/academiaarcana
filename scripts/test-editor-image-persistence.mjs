import assert from "node:assert/strict";

import {
  verificarPersistenciaImagens,
  possuiImagensDocumento,
} from "../src/lib/editor/image-persistence-guard.ts";

import {
  codificarDocumentoV2,
  LIMITE_DOCUMENTO,
  PREFIXO_V2,
} from "../src/lib/editor/document-format.ts";

let aprovados = 0;

function teste(nome, executar) {
  executar();
  aprovados++;
  console.log(`PASS - ${nome}`);
}

function paragrafo(texto = "Academia Arcana") {
  return {
    type: "paragraph",
    content: [{ type: "text", text: texto }],
  };
}

function imagem(alteracoes = {}) {
  return {
    type: "image",
    attrs: {
      imageId: "11111111-1111-4111-8111-111111111111",
      alt: "Imagem de estudo",
      caption: "Academia Arcana",
      widthPercent: 100,
      alignment: "center",
      originalWidth: 800,
      originalHeight: 600,
      ...alteracoes,
    },
  };
}

function documento(...content) {
  return { type: "doc", content };
}

function v2(...content) {
  return codificarDocumentoV2(documento(...content));
}

function bruto(...content) {
  return PREFIXO_V2 + JSON.stringify({
    formato: "arcana",
    versao: 2,
    documento: documento(...content),
  });
}

function permitir(conteudo) {
  assert.deepEqual(
    verificarPersistenciaImagens(conteudo),
    { permitido: true }
  );
}

function bloquear(conteudo, motivo) {
  assert.deepEqual(
    verificarPersistenciaImagens(conteudo),
    { permitido: false, motivo }
  );
}

const INVALIDO = "documento-invalido";
const PENDENTE = "imagens-pendentes";

teste("01 - Permitir legado vazio", () => {
  permitir("");
});

teste("02 - Permitir legado simples", () => {
  permitir("Academia Arcana");
});

teste("03 - Permitir legado com formatacao", () => {
  permitir("## Estudos\n\n**Anotacoes**");
});

teste("04 - Permitir Unicode valido", () => {
  permitir("Estudos \u00e1 \u2728 \u{1F4DA}");
});

teste("05 - Permitir legado no limite", () => {
  permitir("a".repeat(LIMITE_DOCUMENTO));
});

teste("06 - Rejeitar legado acima do limite", () => {
  bloquear("a".repeat(LIMITE_DOCUMENTO + 1), INVALIDO);
});

teste("07 - Rejeitar caractere NUL", () => {
  bloquear("texto\u0000invalido", INVALIDO);
});

teste("08 - Rejeitar surrogate superior isolado", () => {
  bloquear("\uD800", INVALIDO);
});

teste("09 - Rejeitar surrogate inferior isolado", () => {
  bloquear("\uDC00", INVALIDO);
});

teste("10 - Rejeitar null", () => {
  bloquear(null, INVALIDO);
});

teste("11 - Rejeitar undefined", () => {
  bloquear(undefined, INVALIDO);
});

teste("12 - Rejeitar numero", () => {
  bloquear(123, INVALIDO);
});

teste("13 - Rejeitar objeto", () => {
  bloquear({}, INVALIDO);
});

teste("14 - Rejeitar array", () => {
  bloquear([], INVALIDO);
});

teste("15 - Permitir V2 sem imagens", () => {
  permitir(v2(paragrafo()));
});

teste("16 - Permitir V2 com varios paragrafos", () => {
  permitir(v2(
    paragrafo("Primeiro"),
    paragrafo("Segundo")
  ));
});

teste("17 - Bloquear uma imagem pendente", () => {
  bloquear(v2(imagem()), PENDENTE);
});

teste("18 - Bloquear texto com imagem", () => {
  bloquear(v2(paragrafo(), imagem()), PENDENTE);
});

teste("19 - Bloquear varias imagens", () => {
  bloquear(v2(imagem(), imagem()), PENDENTE);
});

teste("20 - Bloquear vinte imagens", () => {
  bloquear(
    v2(...Array.from({ length: 20 }, () => imagem())),
    PENDENTE
  );
});

teste("21 - Rejeitar V2 com JSON invalido", () => {
  bloquear(PREFIXO_V2 + "{", INVALIDO);
});

teste("22 - Rejeitar versao desconhecida", () => {
  bloquear("ARCANA_DOCUMENT:999:{}", INVALIDO);
});

teste("23 - Rejeitar identificador de imagem invalido", () => {
  bloquear(
    bruto(imagem({ imageId: "invalido" })),
    INVALIDO
  );
});

teste("24 - Rejeitar URL externa em imagem", () => {
  bloquear(
    bruto(imagem({
      src: "https://example.invalid/image.png",
    })),
    INVALIDO
  );
});

teste("25 - Rejeitar vinte e uma imagens", () => {
  bloquear(
    bruto(...Array.from({ length: 21 }, () => imagem())),
    INVALIDO
  );
});

teste("26 - Detectar ausencia de imagens", () => {
  assert.equal(
    possuiImagensDocumento(documento(paragrafo())),
    false
  );
});

teste("27 - Detectar imagem direta", () => {
  assert.equal(
    possuiImagensDocumento(documento(imagem())),
    true
  );
});

teste("28 - Detectar imagem em estrutura aninhada", () => {
  const doc = documento({
    type: "blockquote",
    content: [paragrafo(), imagem()],
  });

  assert.equal(possuiImagensDocumento(doc), true);
});

teste("29 - Permitir documento apos remover referencia", () => {
  bloquear(v2(paragrafo(), imagem()), PENDENTE);
  permitir(v2(paragrafo()));
});

teste("30 - Verificacao nao modifica conteudo", () => {
  const doc = documento(paragrafo(), imagem());
  const original = JSON.stringify(doc);

  assert.equal(possuiImagensDocumento(doc), true);
  assert.equal(JSON.stringify(doc), original);

  const conteudo = codificarDocumentoV2(doc);
  const copia = conteudo;

  bloquear(conteudo, PENDENTE);
  assert.equal(conteudo, copia);
});

assert.equal(aprovados, 30);

console.log(`IMAGE_PERSISTENCE_TESTS=${aprovados}/30`);