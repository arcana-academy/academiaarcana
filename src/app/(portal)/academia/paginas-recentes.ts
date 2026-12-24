import type { createClient } from "../../../lib/supabase/server";
import {
  localizarPaginas,
  type LocalPagina,
} from "../grimorios/localizar-paginas";

type Cliente = Awaited<ReturnType<typeof createClient>>;

export type PaginaRecente = LocalPagina & {
  id: string;
  titulo: string;
};

const LIMITE = 6;

/** Últimas páginas alteradas da conta, fora de arquivo; null quando a consulta falha. */
export async function listarPaginasRecentes(
  supabase: Cliente,
  userId: string
): Promise<PaginaRecente[] | null> {
  const { data, error } = await supabase
    .from("pages")
    .select("id, title, chapter_id, chapters!inner(notebooks!inner(grimoires!inner()))")
    .eq("user_id", userId)
    .is("archived_at", null)
    .is("chapters.archived_at", null)
    .is("chapters.notebooks.archived_at", null)
    .is("chapters.notebooks.grimoires.archived_at", null)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE);

  if (error) return null;

  const locais = await localizarPaginas(supabase, userId, data);
  if (!locais) return null;

  return data.flatMap((pagina) => {
    const local = locais.get(pagina.id);
    return local ? [{ id: pagina.id, titulo: pagina.title, ...local }] : [];
  });
}
