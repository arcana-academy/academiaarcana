import { criarZip, type EntradaZip } from "../zip";
import { reunirImagensBackup } from "./image-backup-collect";
import { criarBackupCompleto, simplificarNome } from "./image-backup-export";
import { EXTENSAO_BACKUP_COMPLETO } from "./image-backup-format";
import type { DecodificadorImagem } from "./image-decoding";

/** Tudo o que existe no caderno, na ordem da pessoa, com os arquivados. */
export type IndiceCaderno = Readonly<{
  id: string;
  titulo: string;
  descricao: string;
  capitulos: readonly Readonly<{
    id: string;
    titulo: string;
    arquivado: boolean;
    paginas: readonly Readonly<{
      id: string;
      titulo: string;
      arquivada: boolean;
    }>[];
  }>[];
}>;

export type PaginaCaderno = Readonly<{
  titulo: string;
  conteudo: string;
  versao: string;
}>;

export const FORMATO_COPIA_CADERNO = "arcana-caderno";
export const VERSAO_COPIA_CADERNO = 1;

/** O arquivo inteiro fica na memória do navegador até ser baixado. */
export const LIMITE_COPIA_CADERNO = 300 * 1024 * 1024;

const numerar = (indice: number, total: number) =>
  String(indice + 1).padStart(Math.max(2, String(total).length), "0");

/**
 * Cria um ZIP com uma pasta por capítulo e uma cópia .arcana por página, a
 * mesma que o editor recupera. Se uma página ou imagem faltar, falha, para
 * não gerar uma cópia que pareça completa.
 */
export async function criarCopiaCaderno(
  caderno: IndiceCaderno,
  lerPagina: (paginaId: string) => Promise<PaginaCaderno>,
  aoAvancar: (feitas: number, total: number) => void = () => {},
  opcoes: { decodificador?: DecodificadorImagem; limite?: number } = {}
): Promise<{ arquivo: Blob; nome: string; paginas: number; imagens: number }> {
  const { decodificador, limite = LIMITE_COPIA_CADERNO } = opcoes;
  const total = caderno.capitulos.reduce(
    (soma, capitulo) => soma + capitulo.paginas.length,
    0
  );

  if (!total) throw new Error("Este caderno ainda não tem páginas.");

  const agora = new Date();
  const entradas: EntradaZip[] = [];
  const capitulos = [];
  const lista: string[] = [];
  let feitas = 0;
  let imagens = 0;
  let bytes = 0;

  for (const [i, capitulo] of caderno.capitulos.entries()) {
    const pasta =
      `${numerar(i, caderno.capitulos.length)}-` +
      simplificarNome(capitulo.titulo, "capitulo");
    const paginas = [];

    lista.push("", capitulo.titulo + (capitulo.arquivado ? " (arquivado)" : ""));

    for (const [j, { id, titulo, arquivada }] of capitulo.paginas.entries()) {
      aoAvancar(feitas, total);

      try {
        const pagina = await lerPagina(id);
        const fonte = await reunirImagensBackup(
          id,
          pagina.conteudo,
          null,
          decodificador
        );
        const copia = await criarBackupCompleto(
          { paginaId: id, ...pagina },
          fonte
        ).catch(() => {
          throw new Error("O conteúdo não pôde ser conferido.");
        });
        const nome =
          `${pasta}/${numerar(j, capitulo.paginas.length)}-` +
          simplificarNome(pagina.titulo, "pagina") +
          EXTENSAO_BACKUP_COMPLETO;

        entradas.push({ nome, arquivo: copia.arquivo });
        paginas.push({ id, titulo: pagina.titulo, arquivada, arquivo: nome });
        lista.push(
          `  ${nome}: ${pagina.titulo}` + (arquivada ? " (arquivada)" : "")
        );
        imagens += copia.manifesto.imagens.length;
        bytes += copia.arquivo.size;
      } catch (erro) {
        throw new Error(
          `Página "${titulo}", do capítulo "${capitulo.titulo}": ` +
            (erro instanceof Error ? erro.message : "ocorreu um erro.")
        );
      }

      if (bytes > limite) {
        throw new Error(
          `O caderno passa de ${Math.floor(limite / 1024 / 1024)} MB. ` +
            "Baixe a cópia de cada página, dentro do editor."
        );
      }

      feitas++;
    }

    capitulos.push({
      id: capitulo.id,
      titulo: capitulo.titulo,
      arquivado: capitulo.arquivado,
      paginas,
    });
  }

  aoAvancar(feitas, total);

  const indice = {
    formato: FORMATO_COPIA_CADERNO,
    versao: VERSAO_COPIA_CADERNO,
    exportadoEm: agora.toISOString(),
    caderno: {
      id: caderno.id,
      titulo: caderno.titulo,
      descricao: caderno.descricao,
    },
    capitulos,
  };

  const leiaMe = [
    `Cópia do caderno "${caderno.titulo}", da Academia Arcana`,
    `Criada em ${agora.toLocaleString("pt-BR")}`,
    "",
    "Cada pasta é um capítulo e cada arquivo .arcana é uma página, com o texto",
    "e as imagens. Os arquivos .arcana só abrem na Academia Arcana.",
    "",
    "Para recuperar o caderno inteiro, abra um grimório e escolha \"Recuperar",
    "caderno\". Use este arquivo ZIP como foi baixado, sem descompactar nem",
    "alterar. A recuperação cria um caderno novo e não muda os que já existem.",
    "",
    "Para recuperar só uma página, abra a mesma página no editor, escolha",
    "\"Recuperar cópia de segurança\" e use o arquivo .arcana dela. Se a página",
    "mudou depois desta cópia, o editor recusa o arquivo para proteger o texto.",
    ...lista,
    "",
  ].join("\r\n");

  return {
    arquivo: await criarZip(
      [
        { nome: "leia-me.txt", arquivo: new Blob(["\uFEFF" + leiaMe]) },
        {
          nome: "caderno.json",
          arquivo: new Blob([JSON.stringify(indice, null, 2)]),
        },
        ...entradas,
      ],
      agora
    ),
    nome: `arcana-${simplificarNome(caderno.titulo, "caderno")}-caderno.zip`,
    paginas: total,
    imagens,
  };
}
