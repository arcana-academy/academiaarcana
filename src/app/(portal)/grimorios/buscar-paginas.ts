import type { createClient } from "../../../lib/supabase/server";
import {
  extrairTexto,
  extrairTrecho,
  partesDaBusca,
  type TrechoBusca,
} from "./busca-conteudo";

type Cliente = Awaited<ReturnType<typeof createClient>>;

export type ResultadoBusca = {
  id: string;
  title: string;
  chapter_id: string;
  trecho: TrechoBusca | null;
};

const LIMITE_TITULO = 100;
const LIMITE_CONTEUDO = 30;
const LOTE_CONTEUDO = 50;
const MAXIMO_LOTES = 4;

export function lerBusca(valor: string | string[] | undefined): string {
  return typeof valor === "string" ? valor.trim().slice(0, 80) : "";
}

/** Páginas da conta, fora de arquivo, pelo título ou texto visível, em todos os cadernos ou só no informado (mesmo que ele esteja arquivado). */
export async function buscarPaginas(
  supabase: Cliente,
  userId: string,
  busca: string,
  cadernoId?: string
): Promise<{
  resultados: ResultadoBusca[];
  limitada: boolean;
  erro: boolean;
}> {
  const termoSeguro = busca.replace(/[\\%_]/g, "\\$&");
  let porTitulo = supabase
    .from("pages")
    .select("id, title, chapter_id, chapters!inner(notebooks!inner(grimoires!inner()))")
    .eq("user_id", userId)
    .is("archived_at", null)
    .is("chapters.archived_at", null)
    .ilike("title", `%${termoSeguro}%`);

  porTitulo = cadernoId
    ? porTitulo.eq("chapters.notebook_id", cadernoId)
    : porTitulo
        .is("chapters.notebooks.archived_at", null)
        .is("chapters.notebooks.grimoires.archived_at", null);

  const titulos = await porTitulo
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE_TITULO);

  if (titulos.error) return { resultados: [], limitada: false, erro: true };

  let limitada = titulos.data.length === LIMITE_TITULO;
  const encontrados = new Map<string, ResultadoBusca>();

  for (const pagina of titulos.data) {
    encontrados.set(pagina.id, { ...pagina, trecho: null });
  }

  // O banco indica as páginas candidatas; a confirmação usa só o texto visível,
  // porque o Documento V2 também guarda nomes de formatação no conteúdo.
  const partes = partesDaBusca(busca);
  let confirmadas = 0;

  for (let lote = 0; partes.length; lote++) {
    if (lote === MAXIMO_LOTES || confirmadas >= LIMITE_CONTEUDO) {
      limitada = true;
      break;
    }

    let consulta = supabase
      .from("pages")
      .select("id, title, chapter_id, content, chapters!inner(notebooks!inner(grimoires!inner()))")
      .eq("user_id", userId)
      .is("archived_at", null)
      .is("chapters.archived_at", null);

    consulta = cadernoId
      ? consulta.eq("chapters.notebook_id", cadernoId)
      : consulta
          .is("chapters.notebooks.archived_at", null)
          .is("chapters.notebooks.grimoires.archived_at", null);

    for (const parte of partes) {
      const parteSegura = parte.replace(/[%_]/g, "\\$&");
      consulta = consulta.ilike("content", `%${parteSegura}%`);
    }

    const { data, error } = await consulta
      .order("updated_at", { ascending: false })
      .order("id", { ascending: false })
      .range(lote * LOTE_CONTEUDO, (lote + 1) * LOTE_CONTEUDO - 1);

    if (error) return { resultados: [], limitada: false, erro: true };

    for (const { content, ...pagina } of data) {
      const trecho = extrairTrecho(extrairTexto(content), busca);
      if (!trecho) continue;

      confirmadas++;
      encontrados.set(pagina.id, { ...pagina, trecho });
    }

    if (data.length < LOTE_CONTEUDO) break;
  }

  return { resultados: [...encontrados.values()], limitada, erro: false };
}
