import type { JSONContent } from "@tiptap/core";

import {
  FORMATO_BACKUP_COMPLETO,
  VERSAO_BACKUP_COMPLETO,
  LIMITES_BACKUP_COMPLETO,
  type ManifestoBackupCompleto,
  type EntradaImagemBackup,
} from "./image-backup-format";

import {
  LIMITES_IMAGEM,
  FORMATOS_IMAGEM,
  verificarAtributosImagem,
  type AtributosImagemArcana,
} from "./image-security";

import { lerDocumento } from "./document-format";
import { validarConteudoSalvamento } from "./save-validation";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SHA256 = /^[0-9a-f]{64}$/;

function exigir(
  condicao: unknown,
  mensagem: string
): asserts condicao {
  if (!condicao) {
    throw new Error(mensagem);
  }
}

function objetoExato(
  valor: unknown,
  chaves: readonly string[]
): Record<string, unknown> {
  exigir(
    valor !== null &&
    typeof valor === "object" &&
    !Array.isArray(valor),
    "Objeto de manifesto invalido."
  );

  const objeto = valor as Record<string, unknown>;

  exigir(
    Object.keys(objeto).length === chaves.length &&
    chaves.every(chave =>
      Object.prototype.hasOwnProperty.call(
        objeto,
        chave
      )
    ),
    "Propriedades de manifesto invalidas."
  );

  return objeto;
}

function textoValido(
  valor: unknown,
  limite: number
): valor is string {
  if (
    typeof valor !== "string" ||
    valor.length < 1 ||
    valor.length > limite ||
    valor.includes("\u0000")
  ) {
    return false;
  }

  for (let i = 0; i < valor.length; i++) {
    const unidade = valor.charCodeAt(i);

    if (unidade >= 0xd800 && unidade <= 0xdbff) {
      const seguinte = valor.charCodeAt(++i);

      if (!(seguinte >= 0xdc00 && seguinte <= 0xdfff)) {
        return false;
      }
    } else if (
      unidade >= 0xdc00 &&
      unidade <= 0xdfff
    ) {
      return false;
    }
  }

  return true;
}

function dataValida(
  valor: unknown
): valor is string {
  return (
    textoValido(valor, 64) &&
    Number.isFinite(Date.parse(valor))
  );
}

function inteiroLimitado(
  valor: unknown,
  maximo: number
): valor is number {
  return (
    typeof valor === "number" &&
    Number.isSafeInteger(valor) &&
    valor >= 1 &&
    valor <= maximo
  );
}

export function coletarReferenciasImagensBackup(
  documento: JSONContent
): ReadonlyMap<string, AtributosImagemArcana> {
  const referencias =
    new Map<string, AtributosImagemArcana>();

  const pilha = [documento];

  let visitados = 0;
  let quantidadeImagens = 0;

  while (pilha.length) {
    const no = pilha.pop()!;

    exigir(
      ++visitados <= 100000,
      "Documento excede a complexidade permitida."
    );

    exigir(
      no !== null &&
      typeof no === "object" &&
      !Array.isArray(no),
      "No de documento invalido."
    );

    if (no.type === "image") {
      exigir(
        ++quantidadeImagens <=
          LIMITES_BACKUP_COMPLETO.imagens,
        "Quantidade de imagens excedida."
      );

      verificarAtributosImagem(no.attrs);

      const atributos =
        no.attrs as AtributosImagemArcana;

      const anterior =
        referencias.get(atributos.imageId);

      if (anterior) {
        exigir(
          anterior.originalWidth ===
            atributos.originalWidth &&
          anterior.originalHeight ===
            atributos.originalHeight,
          "Dimensoes inconsistentes para a mesma imagem."
        );
      } else {
        referencias.set(
          atributos.imageId,
          Object.freeze({ ...atributos })
        );
      }
    }

    const filhos = no.content ?? [];

    exigir(
      Array.isArray(filhos) &&
      filhos.length <=
        100000 - visitados - pilha.length,
      "Estrutura de documento invalida."
    );

    for (const filho of filhos) {
      pilha.push(filho);
    }
  }

  return referencias;
}

export function validarManifestoBackupCompleto(
  valor: unknown,
  paginaEsperada: string
): ManifestoBackupCompleto {
  exigir(
    typeof paginaEsperada === "string" &&
    UUID.test(paginaEsperada),
    "Identificador da pagina invalido."
  );

  const raiz = objetoExato(valor, [
    "formato",
    "versao",
    "exportadoEm",
    "pagina",
    "imagens",
  ]);

  exigir(
    raiz.formato === FORMATO_BACKUP_COMPLETO &&
    raiz.versao === VERSAO_BACKUP_COMPLETO,
    "Formato ou versao de backup desconhecido."
  );

  exigir(
    dataValida(raiz.exportadoEm),
    "Data de exportacao invalida."
  );

  const pagina = objetoExato(raiz.pagina, [
    "id",
    "titulo",
    "conteudo",
    "versaoOriginal",
  ]);

  exigir(
    pagina.id === paginaEsperada,
    "Backup pertence a outra pagina."
  );

  exigir(
    textoValido(pagina.titulo, 160) &&
    pagina.titulo.trim().length > 0,
    "Titulo de backup invalido."
  );

  exigir(
    dataValida(pagina.versaoOriginal),
    "Revisao de backup invalida."
  );

  exigir(
    typeof pagina.conteudo === "string",
    "Conteudo de backup invalido."
  );

  const validacao =
    validarConteudoSalvamento(pagina.conteudo);

  exigir(
    validacao.valido === true,
    "Documento de backup invalido."
  );

  const documento = lerDocumento(pagina.conteudo);

  exigir(
    documento.valido === true,
    "Nao foi possivel interpretar o documento."
  );

  const referencias =
    coletarReferenciasImagensBackup(
      documento.documento
    );

  exigir(
    Array.isArray(raiz.imagens) &&
    raiz.imagens.length <=
      LIMITES_BACKUP_COMPLETO.imagens &&
    raiz.imagens.length === referencias.size,
    "Quantidade de arquivos de imagem inconsistente."
  );

  const ids = new Set<string>();
  const imagens: EntradaImagemBackup[] = [];

  let totalBytes = 0;

  for (const valorImagem of raiz.imagens) {
    const imagem = objetoExato(valorImagem, [
      "id",
      "formato",
      "largura",
      "altura",
      "bytes",
      "sha256",
    ]);

    exigir(
      typeof imagem.id === "string" &&
      UUID_V4.test(imagem.id) &&
      !ids.has(imagem.id),
      "Identificador de imagem invalido ou duplicado."
    );

    exigir(
      typeof imagem.formato === "string" &&
      (FORMATOS_IMAGEM as readonly string[])
        .includes(imagem.formato),
      "Formato de imagem nao permitido."
    );

    exigir(
      inteiroLimitado(
        imagem.largura,
        LIMITES_IMAGEM.dimensao
      ) &&
      inteiroLimitado(
        imagem.altura,
        LIMITES_IMAGEM.dimensao
      ),
      "Dimensoes de imagem invalidas."
    );

    exigir(
      inteiroLimitado(
        imagem.bytes,
        LIMITES_BACKUP_COMPLETO.imagemIndividual
      ),
      "Tamanho de imagem invalido."
    );

    exigir(
      typeof imagem.sha256 === "string" &&
      SHA256.test(imagem.sha256),
      "Hash de imagem invalido."
    );

    const referencia =
      referencias.get(imagem.id);

    exigir(
      referencia !== undefined &&
      referencia.originalWidth === imagem.largura &&
      referencia.originalHeight === imagem.altura,
      "Arquivo de imagem nao corresponde ao documento."
    );

    totalBytes += imagem.bytes;

    exigir(
      totalBytes <=
        LIMITES_BACKUP_COMPLETO.imagensTotal,
      "Limite total de imagens excedido."
    );

    ids.add(imagem.id);

    imagens.push(Object.freeze({
      id: imagem.id,
      formato:
        imagem.formato as EntradaImagemBackup["formato"],
      largura: imagem.largura,
      altura: imagem.altura,
      bytes: imagem.bytes,
      sha256: imagem.sha256,
    }));
  }

  for (const id of referencias.keys()) {
    exigir(
      ids.has(id),
      "Imagem referenciada ausente do backup."
    );
  }

  return Object.freeze({
    formato: FORMATO_BACKUP_COMPLETO,
    versao: VERSAO_BACKUP_COMPLETO,
    exportadoEm: raiz.exportadoEm,
    pagina: Object.freeze({
      id: paginaEsperada,
      titulo: pagina.titulo,
      conteudo: pagina.conteudo,
      versaoOriginal: pagina.versaoOriginal,
    }),
    imagens: Object.freeze(imagens),
  });
}
