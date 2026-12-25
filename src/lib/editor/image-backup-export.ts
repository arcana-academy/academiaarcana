import {
  FORMATO_BACKUP_COMPLETO,
  VERSAO_BACKUP_COMPLETO,
  MIME_BACKUP_COMPLETO,
  EXTENSAO_BACKUP_COMPLETO,
  LIMITES_BACKUP_COMPLETO,
  criarCabecalhoBackupCompleto,
  calcularSha256Backup,
  type EntradaImagemBackup,
  type ManifestoBackupCompleto,
} from "./image-backup-format";

import {
  coletarReferenciasImagensBackup,
  validarManifestoBackupCompleto,
} from "./image-backup-manifest";

import type {
  FonteImagensBackup,
} from "./image-backup-collect";

import { lerDocumento } from "./document-format";
import { validarConteudoSalvamento } from "./save-validation";

export type DadosExportacaoBackupCompleto =
  Readonly<{
    paginaId: string;
    titulo: string;
    conteudo: string;
    versao: string;
  }>;

export type ResultadoExportacaoBackupCompleto =
  Readonly<{
    arquivo: Blob;
    nome: string;
    manifesto: ManifestoBackupCompleto;
  }>;

/** Título reduzido a letras sem acento, números e hífens. */
export function simplificarNome(
  titulo: string,
  reserva: string
): string {
  return titulo
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "")
    .toLowerCase() || reserva;
}

export function nomeArquivoBackupCompleto(
  titulo: string
): string {
  return (
    "arcana-" +
    simplificarNome(titulo, "pagina") +
    "-backup" +
    EXTENSAO_BACKUP_COMPLETO
  );
}

export async function criarBackupCompleto(
  dados: DadosExportacaoBackupCompleto,
  registro: FonteImagensBackup
): Promise<ResultadoExportacaoBackupCompleto> {
  const pagina = Object.freeze({
    id: dados.paginaId,
    titulo: dados.titulo,
    conteudo: dados.conteudo,
    versaoOriginal: dados.versao,
  });

  if (
    typeof pagina.id !== "string" ||
    typeof pagina.titulo !== "string" ||
    typeof pagina.versaoOriginal !== "string" ||
    typeof pagina.conteudo !== "string"
  ) {
    throw new Error("Dados de exportacao invalidos.");
  }

  const validacao =
    validarConteudoSalvamento(pagina.conteudo);

  if (validacao.valido === false) {
    throw new Error("Documento invalido para exportacao.");
  }

  const documento = lerDocumento(pagina.conteudo);

  if (documento.valido === false) {
    throw new Error("Documento nao pode ser interpretado.");
  }

  if (!registro.ativo) {
    throw new Error("Registro local indisponivel.");
  }

  const referencias =
    coletarReferenciasImagensBackup(
      documento.documento
    );

  const imagens: EntradaImagemBackup[] = [];
  const arquivos: Blob[] = [];

  let totalBytes = 0;

  // Captura todos os arquivos antes da primeira
  // operacao assincrona de integridade.
  const capturados = Array.from(
    referencias.entries()
  ).map(([id, atributos]) => {
    const imagem = registro.obter(id);

    if (!imagem) {
      throw new Error(
        "Imagem referenciada indisponivel. " +
        "Backup completo nao pode ser criado."
      );
    }

    if (
      imagem.id !== id ||
      imagem.metadados.largura !==
        atributos.originalWidth ||
      imagem.metadados.altura !==
        atributos.originalHeight
    ) {
      throw new Error(
        "Metadados da imagem inconsistentes."
      );
    }

    if (
      !(imagem.arquivo instanceof Blob) ||
      imagem.arquivo.size < 1 ||
      imagem.arquivo.size >
        LIMITES_BACKUP_COMPLETO.imagemIndividual ||
      imagem.arquivo.size !==
        imagem.metadados.bytes ||
      imagem.arquivo.type !==
        imagem.metadados.formato
    ) {
      throw new Error(
        "Arquivo local de imagem invalido."
      );
    }

    totalBytes += imagem.arquivo.size;

    if (
      totalBytes >
        LIMITES_BACKUP_COMPLETO.imagensTotal
    ) {
      throw new Error(
        "Limite total de imagens excedido."
      );
    }

    return Object.freeze({
      id,
      imagem,
    });
  });

  for (const item of capturados) {
    if (!registro.ativo) {
      throw new Error(
        "Registro encerrado durante exportacao."
      );
    }

    const arquivo = item.imagem.arquivo;
    const metadados = item.imagem.metadados;

    const sha256 =
      await calcularSha256Backup(arquivo);

    imagens.push(Object.freeze({
      id: item.id,
      formato: metadados.formato,
      largura: metadados.largura,
      altura: metadados.altura,
      bytes: arquivo.size,
      sha256,
    }));

    arquivos.push(arquivo);
  }

  if (!registro.ativo) {
    throw new Error(
      "Registro encerrado durante exportacao."
    );
  }

  for (const item of capturados) {
    if (registro.obter(item.id) !== item.imagem) {
      throw new Error(
        "Registro alterado durante exportacao."
      );
    }
  }

  const manifesto =
    validarManifestoBackupCompleto({
      formato: FORMATO_BACKUP_COMPLETO,
      versao: VERSAO_BACKUP_COMPLETO,
      exportadoEm: new Date().toISOString(),
      pagina,
      imagens,
    }, pagina.id);

  const manifestoBinario =
    new TextEncoder().encode(
      JSON.stringify(manifesto)
    );

  if (
    manifestoBinario.byteLength < 1 ||
    manifestoBinario.byteLength >
      LIMITES_BACKUP_COMPLETO.manifesto
  ) {
    throw new Error(
      "Manifesto excede os limites permitidos."
    );
  }

  const cabecalho =
    criarCabecalhoBackupCompleto(
      manifestoBinario.byteLength
    );

  const arquivo = new Blob([
    new Uint8Array(cabecalho),
    new Uint8Array(manifestoBinario),
    ...arquivos,
  ], {
    type: MIME_BACKUP_COMPLETO,
  });

  const tamanhoEsperado =
    LIMITES_BACKUP_COMPLETO.cabecalho +
    manifestoBinario.byteLength +
    totalBytes;

  if (
    arquivo.size !== tamanhoEsperado ||
    arquivo.size >
      LIMITES_BACKUP_COMPLETO.total
  ) {
    throw new Error(
      "Tamanho final do backup inconsistente."
    );
  }

  return Object.freeze({
    arquivo,
    nome: nomeArquivoBackupCompleto(
      manifesto.pagina.titulo
    ),
    manifesto,
  });
}
