import { lerJsonSeguro } from "./strict-json";
import { validarConteudoSalvamento } from "./save-validation";

export const LIMITE_BACKUP = 8 * 1024 * 1024;

type ResultadoRecuperacao =
  | {
      valido: true;
      titulo: string;
      conteudo: string;
      paginaId: string;
      versaoOriginal: string;
      exportadoEm: string;
    }
  | {
      valido: false;
      erro: string;
    };

function objeto(valor: unknown): valor is Record<string, unknown> {
  return (
    typeof valor === "object" &&
    valor !== null &&
    !Array.isArray(valor)
  );
}

function dataValida(valor: unknown): valor is string {
  return (
    typeof valor === "string" &&
    valor.length <= 64 &&
    Number.isFinite(Date.parse(valor))
  );
}

export function lerBackupDocumento(
  texto: string,
  paginaEsperada: string
): ResultadoRecuperacao {
  try {
    if (
      typeof texto !== "string" ||
      texto.length > LIMITE_BACKUP
    ) {
      throw new Error("Arquivo excede o limite permitido.");
    }

    const backup: unknown = lerJsonSeguro(texto);

    if (
      !objeto(backup) ||
      backup.formato !== "arcana-backup" ||
      backup.versao !== 1 ||
      Object.keys(backup).length !== 4 ||
      !dataValida(backup.exportadoEm) ||
      !objeto(backup.pagina)
    ) {
      throw new Error("Formato de backup invalido.");
    }

    const pagina = backup.pagina;

    if (
      Object.keys(pagina).length !== 4 ||
      typeof pagina.id !== "string" ||
      pagina.id !== paginaEsperada ||
      typeof pagina.titulo !== "string" ||
      pagina.titulo.length > 160 ||
      pagina.titulo.includes("\u0000") ||
      typeof pagina.conteudo !== "string" ||
      !dataValida(pagina.versaoOriginal)
    ) {
      throw new Error(
        "Backup invalido ou pertencente a outra pagina."
      );
    }

    const validacao =
      validarConteudoSalvamento(pagina.conteudo);

    if (validacao.valido === false) {
      throw new Error(validacao.erro);
    }

    return {
      valido: true,
      titulo: pagina.titulo,
      conteudo: pagina.conteudo,
      paginaId: pagina.id,
      versaoOriginal: pagina.versaoOriginal,
      exportadoEm: backup.exportadoEm,
    };
  } catch (erro) {
    return {
      valido: false,
      erro:
        erro instanceof Error
          ? erro.message
          : "Nao foi possivel ler o backup.",
    };
  }
}