import type { SupabaseClient } from "@supabase/supabase-js";
import { ordenarPelaLista } from "../../../lib/ordem-paginas";

export type ItemDaSequencia = {
  id: string;
  title: string;
  archived_at: string | null;
};

const LOTE = 1000;

const PAGINAS = {
  pai: "chapters",
  ordem: "page_order",
  itens: "pages",
  chave: "chapter_id",
} as const;

const CAPITULOS = {
  pai: "notebooks",
  ordem: "chapter_order",
  itens: "chapters",
  chave: "notebook_id",
} as const;

const CADERNOS = {
  pai: "grimoires",
  ordem: "notebook_order",
  itens: "notebooks",
  chave: "grimoire_id",
} as const;

async function carregar(
  supabase: SupabaseClient,
  userId: string,
  paiId: string,
  origem: typeof PAGINAS | typeof CAPITULOS | typeof CADERNOS,
  comArquivados: boolean
): Promise<ItemDaSequencia[] | null> {
  const { data: pai, error } = await supabase
    .from(origem.pai)
    .select(`ordem:${origem.ordem}`)
    .eq("id", paiId)
    .eq("user_id", userId)
    .maybeSingle<{ ordem: string[] }>();

  if (error || !pai) return null;

  const itens: ItemDaSequencia[] = [];

  // O Supabase devolve no máximo 1000 linhas por consulta.
  for (;;) {
    let consulta = supabase
      .from(origem.itens)
      .select("id, title, archived_at")
      .eq(origem.chave, paiId)
      .eq("user_id", userId);

    if (!comArquivados) consulta = consulta.is("archived_at", null);

    const { data, error: erroItens } = await consulta
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(itens.length, itens.length + LOTE - 1);

    if (erroItens || !data) return null;

    itens.push(...data);

    if (data.length < LOTE) break;
  }

  // Sem ordem manual, o grimório mostra os cadernos mais novos primeiro.
  if (origem === CADERNOS && !pai.ordem.length) itens.reverse();

  return ordenarPelaLista(itens, pai.ordem);
}

/**
 * Páginas não arquivadas do capítulo na ordem escolhida pela pessoa. Sem ordem manual,
 * vale a ordem de criação. comArquivados inclui também os arquivados. Retorna null quando a consulta falha.
 */
export function carregarSequencia(
  supabase: SupabaseClient,
  userId: string,
  capituloId: string,
  comArquivados = false
) {
  return carregar(supabase, userId, capituloId, PAGINAS, comArquivados);
}

/** O mesmo que carregarSequencia, para os capítulos não arquivados de um caderno. */
export function carregarSequenciaCapitulos(
  supabase: SupabaseClient,
  userId: string,
  cadernoId: string,
  comArquivados = false
) {
  return carregar(supabase, userId, cadernoId, CAPITULOS, comArquivados);
}

/** O mesmo que carregarSequencia, para os cadernos não arquivados de um grimório. */
export function carregarSequenciaCadernos(
  supabase: SupabaseClient,
  userId: string,
  grimorioId: string,
  comArquivados = false
) {
  return carregar(supabase, userId, grimorioId, CADERNOS, comArquivados);
}
