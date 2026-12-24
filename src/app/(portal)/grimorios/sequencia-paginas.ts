import type { SupabaseClient } from "@supabase/supabase-js";
import { ordenarPelaLista } from "../../../lib/ordem-paginas";

export type PaginaDaSequencia = { id: string; title: string };

const LOTE = 1000;

/**
 * Páginas do capítulo na ordem escolhida pela pessoa. Sem ordem manual,
 * vale a ordem de criação. Retorna null quando a consulta falha.
 */
export async function carregarSequencia(
  supabase: SupabaseClient,
  userId: string,
  capituloId: string
): Promise<PaginaDaSequencia[] | null> {
  const { data: capitulo, error } = await supabase
    .from("chapters")
    .select("page_order")
    .eq("id", capituloId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !capitulo) return null;

  const paginas: PaginaDaSequencia[] = [];

  // O Supabase devolve no máximo 1000 linhas por consulta.
  for (;;) {
    const { data, error: erroPaginas } = await supabase
      .from("pages")
      .select("id, title")
      .eq("chapter_id", capituloId)
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(paginas.length, paginas.length + LOTE - 1);

    if (erroPaginas || !data) return null;

    paginas.push(...data);

    if (data.length < LOTE) break;
  }

  return ordenarPelaLista(paginas, capitulo.page_order as string[]);
}
