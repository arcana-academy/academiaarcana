import { LIMITES_IMAGEM } from "./image-security";
import { LIMITES_REGISTRO_LOCAL } from "./image-local-registry";

export const FORMATO_BACKUP_COMPLETO =
  "arcana-backup-completo" as const;

export const VERSAO_BACKUP_COMPLETO = 1 as const;

export const EXTENSAO_BACKUP_COMPLETO = ".arcana";

export const MIME_BACKUP_COMPLETO =
  "application/octet-stream";

export const ASSINATURA_BACKUP_COMPLETO = "ARCANAB1";

export const LIMITES_BACKUP_COMPLETO = Object.freeze({
  cabecalho: 12,
  manifesto: 8 * 1024 * 1024,
  imagens: LIMITES_IMAGEM.quantidade,
  imagemIndividual: LIMITES_IMAGEM.bytes,
  imagensTotal: LIMITES_REGISTRO_LOCAL.bytes,
  total:
    12 +
    8 * 1024 * 1024 +
    LIMITES_REGISTRO_LOCAL.bytes,
});

export type FormatoImagemBackup =
  | "image/png"
  | "image/jpeg"
  | "image/webp";

export type EntradaImagemBackup = Readonly<{
  id: string;
  formato: FormatoImagemBackup;
  largura: number;
  altura: number;
  bytes: number;
  sha256: string;
}>;

export type PaginaBackupCompleto = Readonly<{
  id: string;
  titulo: string;
  conteudo: string;
  versaoOriginal: string;
}>;

export type ManifestoBackupCompleto = Readonly<{
  formato: typeof FORMATO_BACKUP_COMPLETO;
  versao: typeof VERSAO_BACKUP_COMPLETO;
  exportadoEm: string;
  pagina: PaginaBackupCompleto;
  imagens: readonly EntradaImagemBackup[];
}>;

export type ImagemRecuperadaBackup = Readonly<{
  entrada: EntradaImagemBackup;
  arquivo: Blob;
}>;

export type BackupCompletoValidado = Readonly<{
  manifesto: ManifestoBackupCompleto;
  imagens: readonly ImagemRecuperadaBackup[];
}>;

export function criarCabecalhoBackupCompleto(
  tamanhoManifesto: number
): Uint8Array {
  if (
    !Number.isSafeInteger(tamanhoManifesto) ||
    tamanhoManifesto < 1 ||
    tamanhoManifesto > LIMITES_BACKUP_COMPLETO.manifesto
  ) {
    throw new Error("Tamanho de manifesto invalido.");
  }

  const cabecalho = new Uint8Array(
    LIMITES_BACKUP_COMPLETO.cabecalho
  );

  cabecalho.set(
    new TextEncoder().encode(
      ASSINATURA_BACKUP_COMPLETO
    ),
    0
  );

  new DataView(cabecalho.buffer).setUint32(
    8,
    tamanhoManifesto,
    false
  );

  return cabecalho;
}

export function lerCabecalhoBackupCompleto(
  cabecalho: Uint8Array
): number {
  if (
    !(cabecalho instanceof Uint8Array) ||
    cabecalho.byteLength !==
      LIMITES_BACKUP_COMPLETO.cabecalho
  ) {
    throw new Error("Cabecalho de backup invalido.");
  }

  const assinatura = new TextDecoder(
    "utf-8",
    { fatal: true }
  ).decode(cabecalho.subarray(0, 8));

  if (assinatura !== ASSINATURA_BACKUP_COMPLETO) {
    throw new Error("Formato de backup desconhecido.");
  }

  const tamanho = new DataView(
    cabecalho.buffer,
    cabecalho.byteOffset,
    cabecalho.byteLength
  ).getUint32(8, false);

  if (
    tamanho < 1 ||
    tamanho > LIMITES_BACKUP_COMPLETO.manifesto
  ) {
    throw new Error("Tamanho de manifesto invalido.");
  }

  return tamanho;
}

export async function calcularSha256Backup(
  arquivo: Blob,
  limiteBytes: number =
    LIMITES_BACKUP_COMPLETO.imagemIndividual
): Promise<string> {
  if (
    !Number.isSafeInteger(limiteBytes) ||
    limiteBytes < 1 ||
    limiteBytes > LIMITES_BACKUP_COMPLETO.manifesto ||
    !(arquivo instanceof Blob) ||
    arquivo.size < 1 ||
    arquivo.size > limiteBytes
  ) {
    throw new Error("Arquivo fora dos limites de integridade.");
  }

  if (!globalThis.crypto?.subtle) {
    throw new Error("Verificacao de integridade indisponivel.");
  }

  const dados = await arquivo.arrayBuffer();

  if (dados.byteLength !== arquivo.size) {
    throw new Error("Tamanho do arquivo inconsistente.");
  }

  const hash = await globalThis.crypto.subtle.digest(
    "SHA-256",
    dados
  );

  return Array.from(new Uint8Array(hash))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}
