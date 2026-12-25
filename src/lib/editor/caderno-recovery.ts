import { LIMITE_ORDEM } from "../ordem-paginas";
import { lerZip } from "../zip";
import {
  FORMATO_COPIA_CADERNO,
  LIMITE_COPIA_CADERNO,
  VERSAO_COPIA_CADERNO,
} from "./caderno-backup";
import type { BackupCompletoValidado } from "./image-backup-format";
import { lerBackupCompleto } from "./image-backup-recovery";
import { lerJsonSeguro } from "./strict-json";

const LIMITE_INDICE = 8 * 1024 * 1024;
const LIMITE_PAGINAS = 10_000;

type PaginaCopia = Readonly<{
  titulo: string;
  arquivada: boolean;
  /** Lê e confere a página de novo a cada uso, para não ocupar a memória. */
  abrir: () => Promise<BackupCompletoValidado>;
}>;

export type CopiaCaderno = Readonly<{
  titulo: string;
  descricao: string;
  exportadoEm: string;
  paginas: number;
  imagens: number;
  capitulos: readonly Readonly<{
    titulo: string;
    arquivado: boolean;
    paginas: readonly PaginaCopia[];
  }>[];
}>;

function objeto(valor: unknown): Record<string, unknown> {
  if (valor === null || typeof valor !== "object" || Array.isArray(valor)) {
    throw new Error("Objeto invalido.");
  }

  return valor as Record<string, unknown>;
}

function lista(valor: unknown, limite: number): unknown[] {
  if (!Array.isArray(valor) || valor.length > limite) {
    throw new Error("Lista invalida.");
  }

  return valor;
}

function texto(valor: unknown, minimo: number, maximo: number): string {
  if (
    typeof valor !== "string" ||
    valor.trim().length < minimo ||
    valor.length > maximo
  ) {
    throw new Error("Texto invalido.");
  }

  return valor;
}

function logico(valor: unknown): boolean {
  if (typeof valor !== "boolean") throw new Error("Valor invalido.");
  return valor;
}

/**
 * Lê a cópia de um caderno e confere todas as páginas e imagens antes de
 * devolver. O arquivo não é confiável: nada é gravado aqui.
 */
export async function lerCopiaCaderno(
  arquivo: Blob,
  aoAvancar: (feitas: number, total: number) => void = () => {}
): Promise<CopiaCaderno> {
  if (arquivo.size > LIMITE_COPIA_CADERNO + 2 * LIMITE_INDICE) {
    throw new Error("O arquivo passa do tamanho permitido.");
  }

  const entradas = await lerZip(arquivo);
  const abrirIndice = entradas.get("caderno.json");

  if (!abrirIndice) {
    throw new Error("Este arquivo não é a cópia de um caderno.");
  }

  const dadosIndice = await abrirIndice();

  if (dadosIndice.size > LIMITE_INDICE) {
    throw new Error("O arquivo passa do tamanho permitido.");
  }

  let copia: Omit<CopiaCaderno, "paginas" | "imagens">;

  try {
    const raiz = objeto(lerJsonSeguro(await dadosIndice.text()));

    if (
      raiz.formato !== FORMATO_COPIA_CADERNO ||
      raiz.versao !== VERSAO_COPIA_CADERNO
    ) {
      throw new Error("Versao desconhecida.");
    }

    const caderno = objeto(raiz.caderno);
    const usados = new Set<string>();
    const exportadoEm = texto(raiz.exportadoEm, 1, 64);

    if (!Number.isFinite(Date.parse(exportadoEm))) {
      throw new Error("Data invalida.");
    }

    copia = {
      titulo: texto(caderno.titulo, 2, 120),
      descricao: texto(caderno.descricao, 0, 2000),
      exportadoEm,
      capitulos: lista(raiz.capitulos, LIMITE_ORDEM).map((item) => {
        const capitulo = objeto(item);

        return {
          titulo: texto(capitulo.titulo, 2, 120),
          arquivado: logico(capitulo.arquivado),
          paginas: lista(capitulo.paginas, LIMITE_PAGINAS).map((valor) => {
            const pagina = objeto(valor);
            const id = texto(pagina.id, 36, 36);
            const abrirArquivo = entradas.get(texto(pagina.arquivo, 1, 400));

            if (!abrirArquivo || usados.has(id) || usados.size >= LIMITE_PAGINAS) {
              throw new Error("Pagina ausente ou repetida.");
            }

            usados.add(id);

            return {
              titulo: texto(pagina.titulo, 1, 160),
              arquivada: logico(pagina.arquivada),
              abrir: async () => lerBackupCompleto(await abrirArquivo(), id),
            };
          }),
        };
      }),
    };
  } catch {
    throw new Error("O índice da cópia está danificado ou foi alterado.");
  }

  const total = copia.capitulos.reduce(
    (soma, capitulo) => soma + capitulo.paginas.length,
    0
  );
  let feitas = 0;
  let imagens = 0;

  if (!total) throw new Error("Esta cópia não tem páginas.");

  for (const { paginas } of copia.capitulos) {
    for (const pagina of paginas) {
      aoAvancar(feitas, total);

      const { manifesto } = await pagina.abrir().catch(() => {
        throw new Error(
          `A página "${pagina.titulo}" está danificada ou foi alterada na cópia.`
        );
      });

      if (manifesto.pagina.titulo !== pagina.titulo) {
        throw new Error("O índice da cópia está danificado ou foi alterado.");
      }

      imagens += manifesto.imagens.length;
      feitas++;
    }
  }

  return { ...copia, paginas: total, imagens };
}

/** Gravações que a recuperação faz. Repetir qualquer uma é seguro. */
export type DestinoRecuperacao = Readonly<{
  criarCaderno: (dados: {
    titulo: string;
    descricao: string;
    imagens: number;
  }) => Promise<string>;
  criarCapitulo: (dados: {
    cadernoId: string;
    titulo: string;
    posicao: number;
    arquivado: boolean;
  }) => Promise<string>;
  criarPagina: (dados: {
    capituloId: string;
    titulo: string;
    posicao: number;
    arquivado: boolean;
  }) => Promise<{ id: string; versao: string }>;
  enviarImagem: (
    paginaId: string,
    imagem: { id: string; arquivo: Blob }
  ) => Promise<void>;
  salvarPagina: (dados: {
    cadernoId: string;
    capituloId: string;
    paginaId: string;
    titulo: string;
    conteudo: string;
    versao: string;
  }) => Promise<void>;
  concluir: (dados: {
    cadernoId: string;
    titulo: string;
    ordem: string[];
  }) => Promise<void>;
}>;

/**
 * Cria um caderno novo com o conteúdo da cópia, sem tocar nos existentes.
 * O que já foi gravado fica em `feito`: chamar de novo com o mesmo mapa
 * continua de onde parou.
 */
export async function recuperarCaderno(
  copia: CopiaCaderno,
  destino: DestinoRecuperacao,
  feito: Map<string, unknown>,
  aoAvancar: (feitas: number, total: number) => void = () => {}
): Promise<string> {
  async function passo<T>(chave: string, executar: () => Promise<T>) {
    if (!feito.has(chave)) feito.set(chave, await executar());
    return feito.get(chave) as T;
  }

  const { titulo, descricao, imagens } = copia;
  const cadernoId = await passo("caderno", () =>
    destino.criarCaderno({ titulo, descricao, imagens })
  );
  const ordem: string[] = [];
  let feitas = 0;

  for (const [i, capitulo] of copia.capitulos.entries()) {
    const capituloId = await passo(`capitulo ${i}`, () =>
      destino.criarCapitulo({
        cadernoId,
        titulo: capitulo.titulo,
        posicao: i,
        arquivado: capitulo.arquivado,
      })
    );

    ordem.push(capituloId);

    for (const [j, pagina] of capitulo.paginas.entries()) {
      aoAvancar(feitas, copia.paginas);

      await passo(`conteudo ${i} ${j}`, async () => {
        const { manifesto, imagens: arquivos } = await pagina.abrir();
        const { conteudo } = manifesto.pagina;
        const { id, versao } = await passo(`pagina ${i} ${j}`, () =>
          destino.criarPagina({
            capituloId,
            titulo: pagina.titulo,
            posicao: j,
            arquivado: pagina.arquivada,
          })
        );

        for (const { entrada, arquivo } of arquivos) {
          await passo(`imagem ${i} ${j} ${entrada.id}`, () =>
            destino.enviarImagem(id, { id: entrada.id, arquivo })
          );
        }

        if (conteudo) {
          await destino.salvarPagina({
            cadernoId,
            capituloId,
            paginaId: id,
            titulo: pagina.titulo,
            conteudo,
            versao,
          });
        }
      });

      feitas++;
    }
  }

  aoAvancar(feitas, copia.paginas);
  await passo("fim", () => destino.concluir({ cadernoId, titulo, ordem }));

  return cadernoId;
}
