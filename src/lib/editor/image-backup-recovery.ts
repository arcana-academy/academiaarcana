import {
  ASSINATURA_BACKUP_COMPLETO,
  LIMITES_BACKUP_COMPLETO,
  calcularSha256Backup,
  lerCabecalhoBackupCompleto,
  type BackupCompletoValidado,
  type ImagemRecuperadaBackup,
} from "./image-backup-format";
import { validarManifestoBackupCompleto } from "./image-backup-manifest";
import type { RegistroLocalImagens } from "./image-local-registry";
import { lerJsonSeguro } from "./strict-json";

/** Reconhece a cópia com imagens pelo conteúdo, não pelo nome do arquivo. */
export async function ehBackupCompleto(arquivo: Blob): Promise<boolean> {
  const inicio = await arquivo
    .slice(0, ASSINATURA_BACKUP_COMPLETO.length)
    .text();

  return inicio === ASSINATURA_BACKUP_COMPLETO;
}

/**
 * Lê uma cópia com imagens. O arquivo não é confiável: tamanho, assinatura,
 * estrutura e SHA-256 são conferidos antes de qualquer uso.
 */
export async function lerBackupCompleto(
  arquivo: Blob,
  paginaEsperada: string
): Promise<BackupCompletoValidado> {
  if (arquivo.size > LIMITES_BACKUP_COMPLETO.total) {
    throw new Error("O arquivo passa do tamanho permitido.");
  }

  const inicioManifesto = LIMITES_BACKUP_COMPLETO.cabecalho;
  const tamanhoManifesto = lerCabecalhoBackupCompleto(
    new Uint8Array(await arquivo.slice(0, inicioManifesto).arrayBuffer())
  );
  let posicao = inicioManifesto + tamanhoManifesto;

  if (posicao > arquivo.size) {
    throw new Error("O arquivo da cópia está incompleto.");
  }

  let dados: unknown;

  try {
    dados = lerJsonSeguro(
      new TextDecoder("utf-8", { fatal: true }).decode(
        await arquivo.slice(inicioManifesto, posicao).arrayBuffer()
      )
    );
  } catch {
    throw new Error("O arquivo da cópia está danificado.");
  }

  const manifesto = validarManifestoBackupCompleto(dados, paginaEsperada);
  const totalImagens = manifesto.imagens.reduce(
    (total, { bytes }) => total + bytes,
    0
  );

  // Nem faltando, nem sobrando.
  if (posicao + totalImagens !== arquivo.size) {
    throw new Error("O arquivo da cópia está incompleto ou foi alterado.");
  }

  const imagens: ImagemRecuperadaBackup[] = [];

  for (const entrada of manifesto.imagens) {
    const fim = posicao + entrada.bytes;
    const imagem = arquivo.slice(posicao, fim, entrada.formato);

    if ((await calcularSha256Backup(imagem)) !== entrada.sha256) {
      throw new Error("Uma imagem da cópia está danificada ou foi alterada.");
    }

    imagens.push(Object.freeze({ entrada, arquivo: imagem }));
    posicao = fim;
  }

  return Object.freeze({ manifesto, imagens: Object.freeze(imagens) });
}

/**
 * Coloca na sessão as imagens que a página ainda não tem.
 * Devolve como desfazer, para quando a pessoa desistir.
 */
export async function restaurarImagensBackup(
  imagens: readonly ImagemRecuperadaBackup[],
  registro: RegistroLocalImagens,
  armazenadas: ReadonlySet<string>
): Promise<() => void> {
  const novas: string[] = [];

  const desfazer = () => {
    for (const id of novas.splice(0)) registro.liberarImagemNaoInserida(id);
  };

  try {
    for (const { entrada, arquivo } of imagens) {
      // A já guardada continua valendo: a cópia nunca a substitui.
      if (armazenadas.has(entrada.id) || registro.possui(entrada.id)) continue;

      const { metadados } = await registro.registrar(arquivo, entrada.id);
      novas.push(entrada.id);

      if (
        metadados.largura !== entrada.largura ||
        metadados.altura !== entrada.altura
      ) {
        throw new Error("Uma imagem da cópia não corresponde à página.");
      }
    }
  } catch (erro) {
    desfazer();
    throw erro;
  }

  return desfazer;
}
